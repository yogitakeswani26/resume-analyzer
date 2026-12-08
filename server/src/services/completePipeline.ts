import { resumeService } from './resume.service';
import { logger } from '../utils/logger';
import { realAnalysisEngine } from './realAnalysisEngine';
import { realAtsEngine } from './realAtsEngine';
import { realQuestionGenerator } from './realQuestionGenerator';
import { analysisService } from './analysis.service';
import { interviewService } from './interview.service';
import { analyzeJobMatch, buildTailoredResume } from './jobMatch';

export const completePipelineService = {
  /**
   * Complete REAL resume analysis pipeline
   * 1. Store resume
   * 2. Analyze with REAL logic (not mock)
   * 3. Calculate REAL ATS score based on actual content
   * 4. Generate interview questions from REAL data
   * 5. Return comprehensive results
   */
  async processResumeComplete(
    userId: string,
    fileName: string,
    fileBuffer: Buffer,
    fileType: string,
    fileSize: number,
    jobDescription?: string,
    targetRole = ''
  ) {
    try {
      logger.info('Starting resume upload analysis pipeline');

      // Step 1: Upload resume
      logger.info('Step 1/5: Uploading resume...');
      const uploadResult = await resumeService.uploadResume(
        userId,
        fileName,
        fileBuffer,
        fileType,
        fileSize
      );
      const resumeId = uploadResult.id;
      logger.info(`✅ Resume uploaded: ${resumeId}`);

      // Step 2: Get resume content
      const resumeContent = await resumeService.getResumeContent(resumeId, userId);

      // Step 3: Deterministic, text-based analysis.
      logger.info('Step 2/5: Running text analysis...');
      const analysis = realAnalysisEngine.analyzeResume(resumeContent);
      logger.info('Text analysis complete');

      // Step 4: Heuristic ATS-readiness estimate from extracted text.
      logger.info('Step 3/5: Calculating ATS text-readiness estimate...');
      const atsAnalysis = realAtsEngine.calculateRealScore(resumeContent, jobDescription);
      logger.info(`ATS text-readiness estimate: ${atsAnalysis.score}/100`);

      // Step 5: Rule-based prompts from extracted resume and role text.
      logger.info('Step 4/5: Preparing resume-linked practice prompts...');
      const questionsData = realQuestionGenerator.generateForFresher(
        resumeContent,
        jobDescription
      );
      const interviewQuestions = questionsData.general;
      const jobSpecificQuestions = questionsData.jobSpecific;
      logger.info(
        `Prepared ${interviewQuestions.length} general + ${jobSpecificQuestions.length} job-specific prompts`
      );

      // Step 6: Calculate a deterministic priority signal from the text findings.
      const improvementScore = calculateImprovementScore(analysis, atsAnalysis);

      // Step 7: Save complete analysis to database
      logger.info('Step 5/5: Saving analysis...');
      const fullAnalysis = {
        ...analysis,
        atsScore: atsAnalysis.score,
        atsCompatibility: atsAnalysis.compatibility,
        atsIssues: atsAnalysis.issues,
        atsBreakdown: atsAnalysis.breakdown,
        scoreDisclosure: 'CareerLens estimate based on transparent text rules; not a proprietary ATS score.',
        jobMatch: jobDescription?.trim() ? analyzeJobMatch(resumeContent, jobDescription, targetRole) : null,
      };
      await analysisService.saveAnalysis(resumeId, userId, fullAnalysis);
      await interviewService.saveInterviewQuestions(
        resumeId,
        userId,
        [...interviewQuestions, ...jobSpecificQuestions]
      );

      // Return the saved analysis and text-based signals to the upload flow.
      const completeResult = {
        success: true,
        resumeId,
        fileName,
        uploadedAt: uploadResult.uploadedAt,

        // Core score estimates derived from the extracted text.
        scores: {
          overallScore: analysis.overallScore,
          atsScore: atsAnalysis.score,
          improvementScore: improvementScore.score,
          improvementPercentage: improvementScore.percentage,
        },

        // Analysis Details (Real strengths/weaknesses from actual content)
        analysis: {
          strengths: analysis.strengths,
          weaknesses: analysis.weaknesses,
          suggestions: analysis.suggestions,
          keywords: analysis.keywords,
        },

        // ATS Details (Real ATS score)
        ats: {
          score: atsAnalysis.score,
          compatibility: atsAnalysis.compatibility,
          issues: atsAnalysis.issues,
          recommendations: generateATSRecommendations(atsAnalysis.issues),
        },
        jobMatch: jobDescription?.trim() ? fullAnalysis.jobMatch : null,
        tailoredResume: jobDescription?.trim()
          ? buildTailoredResume(resumeContent, jobDescription, targetRole)
          : null,

        // Improvements (Real action items based on weaknesses)
        improvements: {
          critical: analysis.weaknesses.slice(0, 2),
          important: analysis.weaknesses.slice(2),
          actionItems: analysis.suggestions,
          estimatedTimeToFix: estimateTimeToFix(analysis.weaknesses.length),
        },

        // Interview Questions (Real questions based on resume + job description)
        interviewQuestions: {
          general: interviewQuestions,
          jobSpecific: jobSpecificQuestions,
          totalQuestions: interviewQuestions.length + jobSpecificQuestions.length,
        },

        // Overall Status
        status: getResumeStatus(analysis.overallScore, atsAnalysis.score),
        message: getResumeMessage(analysis.overallScore, atsAnalysis.score),
      };

      logger.info('Upload analysis pipeline finished successfully');
      logger.info(`Text signals: readiness=${analysis.overallScore}, ATS estimate=${atsAnalysis.score}, prompts=${interviewQuestions.length + jobSpecificQuestions.length}`);
      return completeResult;
    } catch (error: any) {
      logger.error(`Pipeline error: ${error.message}`);
      throw error;
    }
  },
};

// Helper Functions

/**
 * Calculate improvement score based on REAL weaknesses and issues
 * Shows how much the resume can improve
 */
function calculateImprovementScore(analysis: any, atsAnalysis: any) {
  const weaknessCount = analysis.weaknesses?.length || 0;
  const issueCount = atsAnalysis.issues?.length || 0;

  // Base score: each weakness = -5 points, each issue = -10 points
  // This shows the potential for improvement
  const improvementPotential = Math.max(0, 100 - (weaknessCount * 5) - (issueCount * 10));

  return {
    score: Math.round(improvementPotential),
    percentage: Math.round(improvementPotential),
    weaknessCount,
    issueCount,
  };
}

function generateATSRecommendations(issues: string[]) {
  const recommendations: { [key: string]: string } = {
    'Missing section': 'Add a summary or objective section at the top',
    'Poor formatting': 'Use simple fonts (Arial, Calibri) and consistent formatting',
    'Too long': 'Keep to 1-2 pages for entry level, 2-3 for experienced',
    'Poor keywords': 'Mirror job description keywords naturally throughout resume',
    'Unclear bullets': 'Use action verbs and quantifiable metrics',
    'Graphics/tables': 'Remove visual elements, use simple text formatting',
  };

  return issues
    .map((issue) => {
      for (const [key, value] of Object.entries(recommendations)) {
        if (issue.toLowerCase().includes(key.toLowerCase())) {
          return value;
        }
      }
      return `Improve: ${issue}`;
    })
    .slice(0, 5);
}

function estimateTimeToFix(weaknessCount: number) {
  if (weaknessCount === 0) return '0 mins';
  if (weaknessCount <= 2) return '15-30 mins';
  if (weaknessCount <= 5) return '30-60 mins';
  if (weaknessCount <= 8) return '1-2 hours';
  return '2+ hours';
}

function getResumeStatus(overallScore: number, atsScore: number) {
  const avgScore = (overallScore + atsScore) / 2;

  if (avgScore >= 85) return 'excellent';
  if (avgScore >= 70) return 'good';
  if (avgScore >= 50) return 'fair';
  return 'needs-improvement';
}

function getResumeMessage(overallScore: number, atsScore: number) {
  const avgScore = (overallScore + atsScore) / 2;

  if (avgScore >= 85)
    return 'Strong text signals found. Review every claim and the job requirements before applying.';
  if (avgScore >= 70)
    return 'Good text signals found. Review the suggestions and verify your resume details.';
  if (avgScore >= 50)
    return 'Some text signals need attention. Start with the highest-priority review items.';
  return 'Several text signals need attention. Use the section feedback to plan revisions.';
}
