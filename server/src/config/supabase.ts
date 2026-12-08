import { createClient } from '@supabase/supabase-js';
import { mockDbService } from '../services/mockDb';
import { logger } from '../utils/logger';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Use mock DB by default, real Supabase if credentials provided
const USE_MOCK_DB = !supabaseUrl || !supabaseKey;

let supabase: any = null;

if (!USE_MOCK_DB) {
  supabase = createClient(supabaseUrl!, supabaseKey!);
}

export const initializeDatabase = async (retries = 3, delayMs = 2000) => {
  if (USE_MOCK_DB) {
    logger.info('🔄 Using Mock Database (in-memory storage)');
    logger.warn('💡 Tip: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to use real database');
    return true;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id', { count: 'exact', head: true });

      if (error) throw error;

      logger.info('✅ Database connection successful');
      return true;
    } catch (error: any) {
      logger.error(`❌ DB attempt ${attempt}/${retries} failed: ${error.message}`);

      if (attempt === retries) {
        logger.error('❌ Database initialization failed after all retries');
        throw error;
      }

      const waitTime = delayMs * attempt;
      logger.info(`⏳ Retrying in ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
};

// Smart DB wrapper - uses Mock DB or Real Supabase
export const db = USE_MOCK_DB
  ? mockDbService
  : {
      // Real Supabase implementation
      async createUser(email: string, name: string, passwordHash: string) {
        return supabase.from('users').insert({
          email,
          name,
          password_hash: passwordHash,
          email_verified: false,
        }).select('*').single();
      },

      async getUserByEmail(email: string) {
        return supabase.from('users').select('*').eq('email', email).maybeSingle();
      },

      async getUserById(id: string) {
        return supabase.from('users').select('*').eq('id', id).single();
      },

      async updateUser(id: string, updates: any) {
        return supabase.from('users').update(updates).eq('id', id).select('*').single();
      },

      async deleteUser(id: string) {
        return supabase.from('users').delete().eq('id', id).select('id').single();
      },

      async createResume(
        userId: string,
        fileName: string,
        content: string,
        fileType: string,
        fileSize: number
      ) {
        return supabase.from('resumes').insert({
          user_id: userId,
          file_name: fileName,
          content,
          file_type: fileType,
          file_size: fileSize,
        }).select('*').single();
      },

      async getResumeById(id: string, userId?: string) {
        let query = supabase.from('resumes').select('*').eq('id', id);
        if (userId) query = query.eq('user_id', userId);
        return query.single();
      },

      async getUserResumes(userId: string) {
        return supabase
          .from('resumes')
          .select('*')
          .eq('user_id', userId)
          .order('uploaded_at', { ascending: false });
      },

      async deleteResume(id: string, userId: string) {
        return supabase.from('resumes').delete().eq('id', id).eq('user_id', userId);
      },

      async createAnalysis(resumeId: string, userId: string, analysisData: any) {
        return supabase.from('resume_analyses').insert({
          resume_id: resumeId,
          user_id: userId,
          overall_score: analysisData.overallScore,
          strengths: analysisData.strengths,
          weaknesses: analysisData.weaknesses,
          suggestions: analysisData.suggestions,
          keywords: analysisData.keywords,
          ats_score: analysisData.atsScore,
          ats_compatibility: analysisData.atsCompatibility,
          ats_issues: analysisData.atsIssues,
          categories: analysisData.categories || [],
          section_reviews: analysisData.sectionReviews || [],
          parsed_resume: analysisData.parsedResume || null,
          checks: analysisData.checks || null,
          score_disclosure: analysisData.scoreDisclosure || null,
        }).select('*').single();
      },

      async getAnalysisByResumeId(resumeId: string, userId: string) {
        return supabase
          .from('resume_analyses')
          .select('*')
          .eq('resume_id', resumeId)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
      },

      async getUserAnalyses(userId: string) {
        return supabase
          .from('resume_analyses')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
      },

      async saveInterviewQuestions(resumeId: string, userId: string, questions: any) {
        return supabase.from('interview_questions').insert({
          resume_id: resumeId,
          user_id: userId,
          questions,
          difficulty: questions[0]?.difficulty || 'medium',
        }).select('*').single();
      },

      async getInterviewQuestions(resumeId: string, userId: string) {
        return supabase
          .from('interview_questions')
          .select('*')
          .eq('resume_id', resumeId)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
      },

      async getResumeTemplates() {
        return supabase.from('resume_templates').select('*');
      },

      async getTemplateById(id: string) {
        return supabase.from('resume_templates').select('*').eq('id', id).single();
      },
    };
