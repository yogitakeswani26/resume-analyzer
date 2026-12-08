import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const API_PREFIX = '/api/v1';
const isSessionAuthRequest = (url: unknown) =>
  /\/auth\/(?:login|register|refresh)(?:[?#]|$)/i.test(String(url || ''));

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}${API_PREFIX}`,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add token to requests
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('accessToken');
      if (token && !isSessionAuthRequest(config.url)) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        if (
          error.response?.status === 401 &&
          originalRequest &&
          !originalRequest._retry &&
          !isSessionAuthRequest(originalRequest.url)
        ) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (refreshToken) {
              const response = await this.client.post('/auth/refresh', {
                refreshToken,
              });

              const { accessToken, refreshToken: newRefreshToken } =
                response.data.data;

              localStorage.setItem('accessToken', accessToken);
              localStorage.setItem('refreshToken', newRefreshToken);

              originalRequest.headers = originalRequest.headers || {};
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            window.location.href = '/login';
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(email: string, name: string, password: string) {
    const response = await this.client.post('/auth/register', {
      email: email.trim().toLowerCase(),
      name: name.trim(),
      password,
    });
    return response.data.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    return response.data.data;
  }

  async getProfile() {
    const response = await this.client.get('/auth/profile');
    return response.data.data;
  }

  // Resume endpoints
  async uploadResume(file: File, jobDescription?: string, targetRole?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (jobDescription?.trim()) formData.append('jobDescription', jobDescription.trim());
    if (targetRole?.trim()) formData.append('targetRole', targetRole.trim());

    const response = await this.client.post('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async getResumes(page: number = 1, limit: number = 10) {
    const response = await this.client.get(
      `/resumes?page=${page}&limit=${limit}`
    );
    return response.data.data;
  }

  async getResume(resumeId: string) {
    const response = await this.client.get(`/resumes/${resumeId}`);
    return response.data.data;
  }

  async deleteResume(resumeId: string) {
    const response = await this.client.delete(`/resumes/${resumeId}`);
    return response.data.data;
  }

  // Analysis endpoints
  async analyzeResume(resumeId: string, jobDescription?: string) {
    const response = await this.client.post('/analysis/analyze', {
      resumeId,
      jobDescription,
    });
    return response.data.data;
  }

  async getAnalysis(resumeId: string) {
    const response = await this.client.get(`/analysis/${resumeId}`);
    return response.data.data;
  }

  async getImprovements(resumeId: string) {
    const response = await this.client.post(`/analysis/improvements/${resumeId}`);
    return response.data.data;
  }

  async compareWithJob(resumeId: string, jobDescription: string, targetRole?: string) {
    const response = await this.client.post(`/analysis/compare/${resumeId}`, {
      jobDescription,
      targetRole,
    });
    return response.data.data;
  }

  async tailorResume(resumeId: string, jobDescription: string, targetRole?: string) {
    const response = await this.client.post(`/analysis/tailor/${resumeId}`, {
      jobDescription,
      targetRole,
    });
    return response.data.data;
  }

  async compareResumeVersions(previousText: string, currentText: string, jobDescription = '') {
    const response = await this.client.post('/analysis/compare-versions', { previousText, currentText, jobDescription });
    return response.data.data;
  }

  async improveBullet(original: string, actionVerb: string) {
    const response = await this.client.post('/analysis/improve-bullet', { original, actionVerb });
    return response.data.data;
  }

  // Interview endpoints
  async generateInterviewQuestions(resumeId: string, targetRole?: string, jobDescription?: string) {
    const response = await this.client.post(
      `/interview/questions/${resumeId}`,
      { targetRole, jobDescription }
    );
    return response.data.data;
  }

  async getInterviewQuestions(resumeId: string) {
    const response = await this.client.get(`/interview/questions/${resumeId}`);
    return response.data.data;
  }

  async generateTechnicalQuestions(resumeId: string, skills: string) {
    const response = await this.client.post(
      `/interview/technical/${resumeId}`,
      { skills }
    );
    return response.data.data;
  }

  async evaluateMockAnswer(question: string, answer: string) {
    const response = await this.client.post('/interview/evaluate', {
      question,
      answer,
    });
    return response.data.data;
  }

  async analyzeProject(project: Record<string, unknown>) {
    const response = await this.client.post('/projects/analyze', project);
    return response.data.data;
  }

  async updateProfile(name: string) {
    const response = await this.client.put('/auth/profile', { name });
    return response.data.data;
  }

  async exportAccountData() {
    const response = await this.client.get('/auth/export');
    return response.data.data;
  }

  async deleteAccount() {
    const response = await this.client.delete('/auth/account');
    return response.data.data;
  }

  // ATS endpoints
  async getATSScore(resumeId: string, jobDescription?: string) {
    const response = await this.client.post(`/ats/score/${resumeId}`, {
      jobDescription,
    });
    return response.data.data;
  }

  async checkATSCompatibility(resumeId: string) {
    const response = await this.client.post(`/ats/check/${resumeId}`);
    return response.data.data;
  }

  async matchWithJob(resumeId: string, jobDescription: string) {
    const response = await this.client.post(`/ats/match/${resumeId}`, {
      jobDescription,
    });
    return response.data.data;
  }
}

export const apiClient = new ApiClient();
