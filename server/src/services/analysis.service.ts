import { db } from '../config/supabase';
import { errors } from '../utils/errors';
import { realAnalysisEngine } from './realAnalysisEngine';
import { realAtsEngine } from './realAtsEngine';
import { analyzeJobMatch, buildTailoredResume } from './jobMatch';

export const analysisService = {
  async analyzeResume(resumeContent: string, jobDescription?: string) {
    const analysis = realAnalysisEngine.analyzeResume(resumeContent);
    const atsAnalysis = realAtsEngine.calculateRealScore(resumeContent, jobDescription);
    return {
      ...analysis,
      atsScore: atsAnalysis.score,
      atsCompatibility: atsAnalysis.compatibility,
      atsIssues: atsAnalysis.issues,
      atsBreakdown: atsAnalysis.breakdown,
      jobMatch: jobDescription?.trim()
        ? analyzeJobMatch(resumeContent, jobDescription)
        : null,
    };
  },

  async generateImprovements(resumeContent: string) {
    return realAnalysisEngine.analyzeResume(resumeContent).suggestions;
  },

  async compareWithJobDescription(resumeContent: string, jobDescription: string, targetRole = '') {
    if (!jobDescription?.trim()) throw errors.badRequest('Job description is required', 'JOB_DESCRIPTION_REQUIRED');
    return analyzeJobMatch(resumeContent, jobDescription, targetRole);
  },

  async tailorResume(resumeContent: string, jobDescription: string, targetRole = '') {
    if (!jobDescription?.trim()) throw errors.badRequest('Job description is required', 'JOB_DESCRIPTION_REQUIRED');
    return buildTailoredResume(resumeContent, jobDescription, targetRole);
  },

  compareResumeVersions(previousText: string, currentText: string, jobDescription = '') {
    if (!previousText?.trim() || !currentText?.trim()) {
      throw errors.badRequest('Both resume versions are required', 'VERSIONS_REQUIRED');
    }
    if (previousText.length > 100000 || currentText.length > 100000) {
      throw errors.badRequest('Each resume version must be at most 100K characters', 'VERSION_TOO_LONG');
    }
    const previous = realAnalysisEngine.analyzeResume(previousText);
    const current = realAnalysisEngine.analyzeResume(currentText);
    const previousSkills = previous.parsedResume.skills;
    const currentSkills = current.parsedResume.skills;
    const previousMatch = jobDescription.trim() ? analyzeJobMatch(previousText, jobDescription) : null;
    const currentMatch = jobDescription.trim() ? analyzeJobMatch(currentText, jobDescription) : null;
    return {
      previous: {
        overallScore: previous.overallScore,
        skills: previousSkills,
        projectCount: previous.parsedResume.projects.length,
        summaryWordCount: previous.parsedResume.sectionText.summary.trim().split(/\s+/).filter(Boolean).length,
        keywordCoverage: previousMatch?.keywordCoverage ?? null,
      },
      current: {
        overallScore: current.overallScore,
        skills: currentSkills,
        projectCount: current.parsedResume.projects.length,
        summaryWordCount: current.parsedResume.sectionText.summary.trim().split(/\s+/).filter(Boolean).length,
        keywordCoverage: currentMatch?.keywordCoverage ?? null,
      },
      changes: {
        addedSkills: currentSkills.filter((skill) => !previousSkills.includes(skill)),
        removedSkills: previousSkills.filter((skill) => !currentSkills.includes(skill)),
        projectCountDelta: current.parsedResume.projects.length - previous.parsedResume.projects.length,
        summaryWordCountDelta: current.parsedResume.sectionText.summary.trim().split(/\s+/).filter(Boolean).length
          - previous.parsedResume.sectionText.summary.trim().split(/\s+/).filter(Boolean).length,
        scoreDelta: current.overallScore - previous.overallScore,
        keywordCoverageDelta: previousMatch && currentMatch
          ? currentMatch.keywordCoverage - previousMatch.keywordCoverage
          : null,
      },
      disclosure: 'Both versions are rescored with the same transparent text rules. This comparison does not measure employer preference or verify the truth of resume claims.',
    };
  },

  improveBullet(original: string, actionVerb: string) {
    const text = original?.trim();
    const verb = actionVerb?.trim();
    const allowedVerbs = new Set(['Built', 'Created', 'Designed', 'Developed', 'Implemented', 'Improved', 'Integrated', 'Maintained', 'Migrated', 'Optimized', 'Tested', 'Analyzed', 'Automated', 'Led', 'Delivered']);
    if (!text || text.length > 1200) throw errors.badRequest('Enter a bullet between 1 and 1,200 characters', 'INVALID_BULLET');
    if (!allowedVerbs.has(verb)) throw errors.badRequest('Choose an action verb from the provided list', 'INVALID_ACTION_VERB');
    const withoutWeakStart = text.replace(/^(?:worked on|helped with|responsible for|was involved in|participated in)\s+/i, '');
    const startsWithVerb = /^(built|created|designed|developed|implemented|improved|integrated|maintained|migrated|optimized|tested|analyzed|automated|led|delivered)\b/i.test(text);
    const improvedText = startsWithVerb ? text : `${verb} ${withoutWeakStart.charAt(0).toLowerCase()}${withoutWeakStart.slice(1)}`;
    return {
      original: text,
      improvedText,
      why: startsWithVerb
        ? 'Your bullet already starts with a clear action verb; keep the wording and review the evidence.'
        : 'This suggestion makes the action clearer while preserving the information you supplied.',
      verify: 'Confirm that the selected verb accurately describes your own contribution. No metrics or new responsibilities were added.',
      addedFacts: false,
    };
  },

  async saveAnalysis(resumeId: string, userId: string, analysisData: any) {
    const { data, error } = await db.createAnalysis(resumeId, userId, analysisData);
    if (error || !data) throw errors.internalError('Could not save analysis', 'SAVE_FAILED');
    return { id: data.id, score: data.overall_score };
  },

  async getAnalysis(resumeId: string, userId: string) {
    const { data, error } = await db.getAnalysisByResumeId(resumeId, userId);
    if (error || !data) throw errors.notFound('Analysis not found', 'ANALYSIS_NOT_FOUND');
    return {
      id: data.id,
      overallScore: data.overall_score,
      strengths: data.strengths || [],
      weaknesses: data.weaknesses || [],
      suggestions: data.suggestions || [],
      keywords: data.keywords || [],
      atsScore: data.ats_score,
      atsCompatibility: data.ats_compatibility || [],
      atsIssues: data.ats_issues || [],
      categories: data.categories || [],
      sectionReviews: data.section_reviews || [],
      parsedResume: data.parsed_resume || null,
      checks: data.checks || null,
      scoreDisclosure: data.score_disclosure || 'CareerLens estimate based on text rules; not a proprietary ATS score.',
      createdAt: data.created_at,
    };
  },
};
