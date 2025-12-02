import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ResumeAnalysis } from '../types';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Schemas ---

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    jobTitle: { type: Type.STRING, description: "The job title extracted from the job description" },
    companyName: { type: Type.STRING, description: "The company name extracted from the job description, or 'Unknown'" },
    overallScore: { type: Type.NUMBER, description: "A score from 0 to 100 based on fit" },
    hiringProbability: { type: Type.NUMBER, description: "Estimated percentage probability (0-100) of getting an interview/job offer." },
    skillsFound: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of relevant skills found in the resume"
    },
    missingSkills: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of critical skills from JD missing in resume"
    },
    pros: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of strong points"
    },
    cons: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of weak points or gaps"
    },
    summary: { type: Type.STRING, description: "A detailed Markdown summary of the analysis." },
    recommendations: {
      type: Type.OBJECT,
      properties: {
        certifications: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Specific relevant certifications to acquire." },
        projects: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Suggested projects to build to demonstrate missing skills." },
        experienceImprovements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Actionable advice on how to improve or frame existing experience." }
      }
    }
  },
  required: ["jobTitle", "companyName", "overallScore", "hiringProbability", "skillsFound", "missingSkills", "pros", "cons", "summary", "recommendations"]
};

// --- Agent Functions ---

/**
 * Agent 1: The Analyst
 * Grades the resume against the JD.
 */
async function runAnalystAgent(base64Pdf: string, jobDescription: string) {
  const model = "gemini-2.5-flash";
  
  const systemInstruction = `
    You are an expert Senior Technical Recruiter and Resume Analyst. 
    Your goal is to objectively grade a candidate's resume against a specific job description.
    Be strict but constructive. Identify keyword gaps (ATS optimization) and experience gaps.
    Also provide concrete career growth advice regarding certifications and projects.
    Estimate the probability of hiring based on the match.
  `;

  const prompt = `
    Analyze the attached resume against the following Job Description:
    
    --- JOB DESCRIPTION START ---
    ${jobDescription}
    --- JOB DESCRIPTION END ---

    Provide a JSON response with a score (0-100), hiring probability (0-100), lists of pros/cons, matched skills, missing skills, detailed summary, and specific recommendations for certifications and experience.
  `;

  return await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { inlineData: { mimeType: 'application/pdf', data: base64Pdf } },
        { text: prompt }
      ]
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: analysisSchema
    }
  });
}

/**
 * Agent 2: The Researcher
 * Uses Google Search to find salary info and interview questions.
 */
async function runResearcherAgent(jobTitle: string) {
  if (!jobTitle || jobTitle === 'Unknown') return null;

  const model = "gemini-2.5-flash";
  
  const prompt = `Find the current average salary range for a "${jobTitle}" in the US tech market (or general if not tech), and list 3 common behavioral or technical interview questions for this role.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    return response;
  } catch (error) {
    console.warn("Market research agent failed or timed out", error);
    return null;
  }
}

/**
 * Agent 3: The Writer
 * Rewrites the resume content to better match the JD.
 */
export async function runWriterAgent(base64Pdf: string, jobDescription: string) {
  const model = "gemini-2.5-flash";
  
  const systemInstruction = `
    You are a Professional Resume Writer. Your task is to rewrite the candidate's resume content to perfectly align with the target Job Description.
    - Optimize the Professional Summary to highlight relevance.
    - Rephrase bullet points to use strong action verbs and match JD keywords.
    - Do not invent experience, but frame existing experience to fit the role better.
    - Structure the output in clean, professional Markdown format.
  `;

  const prompt = `
    Rewrite this resume to target the following job description. 
    Output the full rewritten resume in Markdown.
    
    --- JOB DESCRIPTION ---
    ${jobDescription}
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType: 'application/pdf', data: base64Pdf } },
          { text: prompt }
        ]
      },
      config: {
        systemInstruction
      }
    });
    return response.text;
  } catch (error) {
    console.error("Writer agent failed", error);
    throw error;
  }
}

// --- Orchestrator ---

export async function processApplication(
  file: File, 
  jobDescription: string,
  onStatusUpdate: (status: string) => void
): Promise<ResumeAnalysis> {
  
  // 1. Pre-processing
  onStatusUpdate("Reading document...");
  const base64Pdf = await fileToBase64(file);

  // 2. Parallel Execution: Start Analyst immediately
  onStatusUpdate("Analyst Agent: Grading resume & identifying gaps...");
  
  const analystResponse = await runAnalystAgent(base64Pdf, jobDescription);
  const analysisData = JSON.parse(analystResponse.text || "{}");
  
  // 3. Conditional / Sequential: Now run Researcher
  let salaryInsights = { range: "Not available", source: "N/A" };
  let interviewQuestions: string[] = [];

  if (analysisData.jobTitle) {
    onStatusUpdate(`Researcher Agent: Searching market data for ${analysisData.jobTitle}...`);
    
    try {
      const researchResponse = await runResearcherAgent(analysisData.jobTitle);
      
      if (researchResponse && researchResponse.text) {
        // Extraction Agent (Simulated via lightweight generation)
        const extractPrompt = `
          Extract the salary range and 3 interview questions from this text. Return JSON.
          Text: "${researchResponse.text}"
        `;
        
        const extractionResponse = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: extractPrompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
               type: Type.OBJECT,
               properties: {
                 range: { type: Type.STRING },
                 questions: { type: Type.ARRAY, items: { type: Type.STRING } }
               }
            }
          }
        });
        
        const extracted = JSON.parse(extractionResponse.text || "{}");
        if (extracted.range) salaryInsights.range = extracted.range;
        if (extracted.questions) interviewQuestions = extracted.questions;
        
        const chunks = researchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (chunks && chunks.length > 0) {
            const firstWeb = chunks.find((c: any) => c.web);
            if (firstWeb) salaryInsights.source = firstWeb.web?.title || "Google Search";
        }
      }
    } catch (e) {
      console.warn("Research step failed", e);
    }
  }

  onStatusUpdate("Synthesizing final report...");

  const result: ResumeAnalysis = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    ...analysisData,
    salaryInsights,
    interviewQuestions
  };

  return result;
}

// Helper
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
}