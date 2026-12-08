export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  emailVerified: boolean;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  content: string;
  fileType: 'pdf' | 'docx' | 'txt';
  fileSize: number;
  uploadedAt: Date;
  updatedAt: Date;
}

export interface Analysis {
  id: string;
  resumeId: string;
  userId: string;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  keywords: KeywordAnalysis[];
  atsScore: number;
  atsCompatibility: string[];
  atsIssues: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface KeywordAnalysis {
  keyword: string;
  category: string;
  frequency: number;
  relevance: 'high' | 'medium' | 'low';
}

export interface InterviewQuestion {
  id: string;
  resumeId: string;
  userId: string;
  questions: QuestionDetail[];
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: Date;
}

export interface QuestionDetail {
  question: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tips: string[];
  exampleAnswer: string;
}

export interface JobDescription {
  id: string;
  userId: string;
  title: string;
  content: string;
  requiredSkills: string[];
  createdAt: Date;
}

export interface ResumeComparison {
  id: string;
  resumeId: string;
  jobDescriptionId: string;
  userId: string;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendations: string[];
  createdAt: Date;
}

export interface ResumeTemplate {
  id: string;
  name: string;
  description: string;
  structure: TemplateSection[];
  industry: string;
  level: 'fresher' | 'junior' | 'senior';
}

export interface TemplateSection {
  name: string;
  fields: string[];
  tips: string[];
}

export interface AuthPayload {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  user: Omit<User, 'passwordHash'>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
  timestamp: Date;
}

export interface JwtPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

export interface FileUploadRequest {
  file: Express.Multer.File;
  userId: string;
}

export interface AnalysisRequest {
  resumeId: string;
  jobDescription?: string;
}
