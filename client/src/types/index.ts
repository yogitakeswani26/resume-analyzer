export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Resume {
  id: string;
  fileName: string;
  uploadedAt: string;
  fileSize: number;
  fileType: string;
}

export interface Analysis {
  id: string;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  keywords: string[];
  atsScore: number;
  atsCompatibility: string[];
  atsIssues: string[];
  categories?: ScoreCategory[];
  sectionReviews?: ScoreCategory[];
  parsedResume?: ParsedResume;
  checks?: Record<string, unknown>;
  scoreDisclosure?: string;
  jobMatch?: JobMatch | null;
  createdAt: string;
}

export interface ScoreCategory {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  status: 'strong' | 'improve' | 'missing';
  feedback: string;
  tips: string[];
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  skills: string[];
  sections: Record<string, boolean>;
  sectionText: Record<string, string>;
  experience: Array<{ title: string; description: string }>;
  projects: string[];
  education: string[];
  certifications: string[];
  achievements: string[];
  longParagraphs: string[];
  dateInconsistencies: string[];
  possibleSpellingIssues?: string[];
  grammarSignals?: string[];
}

export interface JobMatch {
  targetRole: string;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  partiallyMatchedSkills: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  keywordCoverage: number;
  yearsRequired: number | null;
  educationRequirements: string[];
  educationEvidence: string[];
  experienceRequirementNote: string;
  relevantProjects: string[];
  recommendations: string[];
  disclosure: string;
}

export interface KeywordAnalysis {
  keyword: string;
  category: string;
  frequency: number;
  relevance: 'high' | 'medium' | 'low';
}

export interface InterviewQuestion {
  question: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category?: string;
  type?: string;
  tips: string[];
  exampleAnswer: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isInitializing: boolean;
  error: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
}
