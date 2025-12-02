export interface ResumeAnalysis {
  id: string;
  timestamp: number;
  jobTitle: string;
  companyName: string; // Extracted or inferred
  overallScore: number;
  hiringProbability?: number; // Estimated percentage 0-100
  skillsFound: string[];
  missingSkills: string[];
  pros: string[];
  cons: string[];
  summary: string; // Markdown
  salaryInsights?: {
    range: string;
    source: string;
  };
  interviewQuestions?: string[];
  recommendations?: {
    certifications: string[];
    projects: string[];
    experienceImprovements: string[];
  };
  tailoredContent?: string; // Markdown of the rewritten resume
  tailoredScore?: number; // Score of the tailored resume
  styleAnalysis?: {
    readabilityScore: number;
    tone: string;
    improvements: string[];
  };
}

export interface AgentStatus {
  step: 'idle' | 'parsing' | 'analyzing' | 'market-research' | 'synthesizing' | 'writing' | 'complete' | 'error';
  message: string;
}

export enum AgentType {
  PARSER = 'Document Parser',
  ANALYST = 'Match Analyst',
  RESEARCHER = 'Market Researcher',
  WRITER = 'Resume Architect',
  MEMORY = 'Memory Bank',
  EDITOR = 'Style Editor'
}