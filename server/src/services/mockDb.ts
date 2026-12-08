import { v4 as uuidv4 } from 'uuid';
import bcryptjs from 'bcryptjs';

// Mock Data Storage
export const mockData = {
  users: [
    {
      id: 'user-1',
      email: 'demo@example.com',
      name: 'Demo User',
      password_hash: bcryptjs.hashSync('Demo@123!', 10),
      created_at: new Date().toISOString(),
    },
  ],
  resumes: [] as any[],
  analyses: [] as any[],
  interviewQuestions: [] as any[],
};

// Mock Database Service
export const mockDbService = {
  // USER OPERATIONS
  async createUser(email: string, name: string, passwordHash: string) {
    const existingUser = mockData.users.find((u) => u.email === email);
    if (existingUser) {
      throw { status: 409, message: 'Email already exists' };
    }

    const newUser = {
      id: uuidv4(),
      email,
      name,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    };

    mockData.users.push(newUser);
    return { data: newUser, error: null };
  },

  async getUserByEmail(email: string) {
    const user = mockData.users.find((u) => u.email === email);
    return { data: user || null, error: null };
  },

  async getUserById(userId: string) {
    const user = mockData.users.find((u) => u.id === userId);
    return { data: user || null, error: null };
  },

  async updateUser(userId: string, updates: any) {
    const user = mockData.users.find((u) => u.id === userId);
    if (!user) {
      return { data: null, error: 'User not found' };
    }

    Object.assign(user, updates);
    return { data: user, error: null };
  },

  async deleteUser(userId: string) {
    const index = mockData.users.findIndex((user) => user.id === userId);
    if (index < 0) return { data: null, error: 'User not found' };
    mockData.users.splice(index, 1);
    const resumeIds = mockData.resumes.filter((resume) => resume.user_id === userId).map((resume) => resume.id);
    mockData.resumes = mockData.resumes.filter((resume) => resume.user_id !== userId);
    mockData.analyses = mockData.analyses.filter((analysis) => analysis.user_id !== userId && !resumeIds.includes(analysis.resume_id));
    mockData.interviewQuestions = mockData.interviewQuestions.filter((record) => record.user_id !== userId && !resumeIds.includes(record.resume_id));
    return { data: { id: userId }, error: null };
  },

  // RESUME OPERATIONS
  async createResume(
    userId: string,
    fileName: string,
    content: string,
    fileType: string,
    fileSize: number
  ) {
    const newResume = {
      id: uuidv4(),
      user_id: userId,
      file_name: fileName,
      content,
      file_type: fileType,
      file_size: fileSize,
      uploaded_at: new Date().toISOString(),
    };

    mockData.resumes.push(newResume);
    return { data: newResume, error: null };
  },

  async getUserResumes(userId: string) {
    const resumes = mockData.resumes.filter((r) => r.user_id === userId);
    return { data: resumes, error: null };
  },

  async getResumeById(resumeId: string, userId?: string) {
    const resume = mockData.resumes.find((r) => r.id === resumeId && (!userId || r.user_id === userId));
    return { data: resume || null, error: null };
  },

  async deleteResume(resumeId: string, userId: string) {
    const index = mockData.resumes.findIndex((r) => r.id === resumeId && r.user_id === userId);
    if (index > -1) {
      mockData.resumes.splice(index, 1);
      mockData.analyses = mockData.analyses.filter((analysis) => analysis.resume_id !== resumeId);
      mockData.interviewQuestions = mockData.interviewQuestions.filter((record) => record.resume_id !== resumeId);
    }
    return { error: null };
  },

  // ANALYSIS OPERATIONS
  async createAnalysis(resumeId: string, userId: string, analysisData: any) {
    const newAnalysis = {
      id: uuidv4(),
      resume_id: resumeId,
      user_id: userId,
      overall_score: analysisData.overallScore ?? 75,
      strengths: analysisData.strengths || [],
      weaknesses: analysisData.weaknesses || [],
      suggestions: analysisData.suggestions || [],
      keywords: analysisData.keywords || [],
      ats_score: analysisData.atsScore ?? 80,
      ats_compatibility: analysisData.atsCompatibility || [],
      ats_issues: analysisData.atsIssues || [],
      categories: analysisData.categories || [],
      section_reviews: analysisData.sectionReviews || [],
      parsed_resume: analysisData.parsedResume || null,
      checks: analysisData.checks || null,
      score_disclosure: analysisData.scoreDisclosure || null,
      created_at: new Date().toISOString(),
    };

    mockData.analyses.push(newAnalysis);
    return { data: newAnalysis, error: null };
  },

  async getAnalysisByResumeId(resumeId: string, userId?: string) {
    const analysis = mockData.analyses
      .filter((a) => a.resume_id === resumeId && (!userId || a.user_id === userId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return { data: analysis || null, error: null };
  },

  // INTERVIEW QUESTIONS OPERATIONS
  async saveInterviewQuestions(resumeId: string, userId: string, questions: any) {
    const newRecord = {
      id: uuidv4(),
      resume_id: resumeId,
      user_id: userId,
      questions,
      difficulty: 'mixed',
      created_at: new Date().toISOString(),
    };

    mockData.interviewQuestions.push(newRecord);
    return { data: newRecord, error: null };
  },

  async getInterviewQuestions(resumeId: string, userId?: string) {
    const record = mockData.interviewQuestions
      .filter((q) => q.resume_id === resumeId && (!userId || q.user_id === userId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return { data: record || null, error: null };
  },

  // ADMIN OPERATIONS
  async getAllUsers() {
    return { data: mockData.users, error: null };
  },

  async getAllResumes() {
    return { data: mockData.resumes, error: null };
  },

  async clearAllData() {
    mockData.resumes = [];
    mockData.analyses = [];
    mockData.interviewQuestions = [];
    return { error: null };
  },

  async resetToDefault() {
    mockData.users = [
      {
        id: 'user-1',
        email: 'demo@example.com',
        name: 'Demo User',
        password_hash: bcryptjs.hashSync('Demo@123!', 10),
        created_at: new Date().toISOString(),
      },
    ];
    mockData.resumes = [];
    mockData.analyses = [];
    mockData.interviewQuestions = [];
    return { error: null };
  },
};
