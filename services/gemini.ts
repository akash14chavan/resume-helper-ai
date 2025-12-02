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

const styleSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    readabilityScore: { type: Type.NUMBER, description: "Score 0-100 based on clarity and impact. 100 is perfect." },
    tone: { type: Type.STRING, description: "A short descriptor of the writing tone (e.g. 'Passive', 'Action-Oriented', 'Academic')." },
    improvements: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING }, 
      description: "3-5 specific bullet points on how to improve wording, remove clutter, or use active voice." 
    }
  },
  required: ["readabilityScore", "tone", "improvements"]
};

const critiqueSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER, description: "The match score (0-100) against the JD." },
    feedback: { type: Type.STRING, description: "Specific instructions on what to change to increase the score." }
  },
  required: ["score", "feedback"]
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
 * Agent 1.5: The Style Editor (Parallel Agent)
 * Analyzes writing style, voice, and brevity.
 */
async function runStyleEditorAgent(base64Pdf: string) {
  const model = "gemini-2.5-flash";
  
  const systemInstruction = `
    You are a meticulous Executive Editor. Your job is to audit the writing style of resumes.
    Focus on:
    1. Active vs Passive voice (Active is better).
    2. Conciseness (Eliminating fluff).
    3. Impact (Using strong action verbs).
    4. Readability (Avoid dense blocks of text).
  `;

  const prompt = `
    Audit the writing style of this resume. 
    Provide a readability score (0-100), identify the overall tone, and list 3-5 specific, actionable improvements to make the writing punchier and more professional.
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
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: styleSchema
      }
    });
    return response;
  } catch (error) {
    console.warn("Style Editor Agent failed", error);
    return null;
  }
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
 * Agent 3: The Writer (Initial Draft)
 */
async function runWriterAgent(base64Pdf: string, jobDescription: string) {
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

/**
 * Agent 3b: The Critic (Loop Validator)
 * Evaluates the text draft against the JD.
 */
async function runWriterCritic(currentResumeText: string, jobDescription: string) {
  const model = "gemini-2.5-flash";

  const prompt = `
    Act as a strict Hiring Manager.
    Compare this generated resume text against the Job Description below.
    Give it a score (0-100) based on how perfectly it matches the requirements and keywords.
    Provide concise feedback on what is still missing or weak.

    --- JOB DESCRIPTION ---
    ${jobDescription}

    --- RESUME DRAFT ---
    ${currentResumeText}
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: critiqueSchema
    }
  });

  return JSON.parse(response.text || "{\"score\": 0, \"feedback\": \"Failed\"}");
}

/**
 * Agent 3c: The Refiner (Loop Corrector)
 * Fixes the draft based on feedback.
 */
async function runRefinerAgent(currentResumeText: string, jobDescription: string, feedback: string) {
  const model = "gemini-2.5-flash";

  const systemInstruction = `
    You are an expert Resume Editor. You will receive a draft resume, a target job description, and specific critique feedback.
    Rewrite the resume to address the feedback and increase the match score.
    Maintain Markdown format.
  `;

  const prompt = `
    --- JOB DESCRIPTION ---
    ${jobDescription}

    --- CURRENT DRAFT ---
    ${currentResumeText}

    --- CRITICAL FEEDBACK ---
    ${feedback}

    Task: Rewrite the draft to address the feedback. Optimize keywords.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { systemInstruction }
  });

  return response.text;
}

/**
 * Agent 3 Loop Controller
 * Orchestrates the Writer -> Critic -> Refiner loop.
 * Guarantees a return of { content, score }.
 */
export async function runIterativeWriterLoop(
  base64Pdf: string, 
  jobDescription: string, 
  onStatusUpdate: (msg: string) => void
): Promise<{ content: string; score: number }> {
  const TARGET_SCORE = 80;
  
  // Pass 1: Initial Draft
  onStatusUpdate("Agent: Writer (Drafting V1)...");
  let currentDraft = await runWriterAgent(base64Pdf, jobDescription);
  let currentScore = 0;

  if (!currentDraft) throw new Error("Failed to generate initial draft");

  // We allow up to 3 evaluations (V1, V2, V3)
  const MAX_EVALUATIONS = 3; 

  for (let i = 0; i < MAX_EVALUATIONS; i++) {
    // Evaluation Step
    onStatusUpdate(`Agent: Critic (Evaluating Draft ${i + 1})...`);
    const critique = await runWriterCritic(currentDraft, jobDescription);
    currentScore = critique.score;
    
    console.log(`Evaluation ${i + 1}: Score ${currentScore}`);

    // Check success condition
    if (currentScore >= TARGET_SCORE) {
      onStatusUpdate(`Success! Reached ${currentScore}% match.`);
      return { content: currentDraft, score: currentScore };
    }

    // If we haven't reached the max evaluations yet, Refine it.
    // If i == MAX_EVALUATIONS - 1, we just finished our last check, so we stop.
    if (i < MAX_EVALUATIONS - 1) {
       onStatusUpdate(`Agent: Refiner (Improving score from ${currentScore}%)...`);
       const refinedDraft = await runRefinerAgent(currentDraft, jobDescription, critique.feedback);
       if (refinedDraft) {
         currentDraft = refinedDraft;
       } else {
         throw new Error("Refiner failed to produce text");
       }
    } else {
       // Loop finished without reaching target
       onStatusUpdate(`Optimization complete. Final Score: ${currentScore}%`);
    }
  }

  return { content: currentDraft, score: currentScore };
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

  // 2. Parallel Execution: Start Analyst and Style Editor
  onStatusUpdate("Deploying parallel agents: Analyst (Grading) & Editor (Style Audit)...");
  
  const [analystResponse, styleResponse] = await Promise.all([
    runAnalystAgent(base64Pdf, jobDescription),
    runStyleEditorAgent(base64Pdf)
  ]);
  
  const analysisData = JSON.parse(analystResponse.text || "{}");
  const styleData = styleResponse ? JSON.parse(styleResponse.text || "{}") : undefined;
  
  // 3. Conditional / Sequential: Now run Researcher based on Analyst output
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
    styleAnalysis: styleData, // Add style data to final result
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