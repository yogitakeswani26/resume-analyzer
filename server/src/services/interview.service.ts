import { db } from '../config/supabase';
import { realQuestionGenerator } from './realQuestionGenerator';
import { realResumeParser } from './realResumeParser';
import { errors } from '../utils/errors';

export const interviewService = {
  generateInterviewQuestions(resumeContent: string, targetRole = '', jobDescription = '') {
    const generated = realQuestionGenerator.generateForFresher(
      resumeContent,
      [targetRole, jobDescription].filter(Boolean).join('\n')
    );
    return [...generated.general, ...generated.jobSpecific].map((item) => ({
      ...item,
      tips: item.tips || (item.tip ? [item.tip] : []),
      exampleAnswer: '',
      disclosure: 'Practice prompt generated from text patterns; review it against your actual experience.',
    }));
  },

  generateTechnicalQuestions(skillsString: string) {
    const skills = realResumeParser.extractSkills(skillsString);
    return skills.slice(0, 5).map((skill, index) => ({
      question: `Explain a real task or project where you used ${skill}. What did you build and what trade-off did you make?`,
      difficulty: index < 2 ? 'beginner' : 'intermediate',
      tips: ['Describe your own contribution.', 'Mention a design choice you can explain.'],
      exampleAnswer: '',
    }));
  },

  generateBehavioralQuestions(experienceString: string) {
    const parsed = realResumeParser.parseResume(experienceString);
    return [
      { question: 'Tell me about a time you had to learn something quickly to finish a task.', difficulty: 'beginner' },
      { question: 'Describe a disagreement or blocker in a team and how you handled it.', difficulty: 'intermediate' },
      { question: 'What is one result from your experience that you can verify, and what was your contribution?', difficulty: 'intermediate' },
    ].map((question) => ({ ...question, tips: ['Use Situation, Task, Action, Result; keep the result factual.'], evidenceAvailable: parsed.experience.length > 0 }));
  },

  async saveInterviewQuestions(resumeId: string, userId: string, questions: any[]) {
    const { data, error } = await db.saveInterviewQuestions(resumeId, userId, questions);
    if (error || !data) throw errors.internalError('Could not save interview questions', 'SAVE_FAILED');
    return { id: data.id, count: questions.length };
  },

  async getInterviewQuestions(resumeId: string, userId: string) {
    const { data, error } = await db.getInterviewQuestions(resumeId, userId);
    if (error || !data) throw errors.notFound('Questions not found', 'QUESTIONS_NOT_FOUND');
    return { id: data.id, questions: data.questions, difficulty: data.difficulty, createdAt: data.created_at };
  },

  evaluateMockAnswer(question: string, candidateAnswer: string) {
    if (!question?.trim() || !candidateAnswer?.trim()) {
      throw errors.badRequest('Question and answer are required', 'ANSWER_REQUIRED');
    }
    const words = candidateAnswer.trim().split(/\s+/).length;
    const hasContext = /\b(situation|context|when|while|during|project|task)\b/i.test(candidateAnswer);
    const hasAction = /\b(i|we)\s+(built|made|led|created|fixed|designed|implemented|tested|analyzed|decided|learned|worked|coordinated)/i.test(candidateAnswer);
    const hasOutcome = /\b(result|outcome|because|improved|reduced|increased|completed|delivered|learned|measured)\b/i.test(candidateAnswer)
      || /\d+\s?%/.test(candidateAnswer);
    const completeness = Math.min(35, Math.round(words / 4));
    const clarity = words >= 35 && words <= 220 ? 25 : words >= 18 ? 18 : 10;
    const evidence = (hasContext ? 12 : 0) + (hasAction ? 14 : 0) + (hasOutcome ? 14 : 0);
    const score = Math.min(100, completeness + clarity + evidence);
    const improvements = [
      ...(!hasContext ? ['Briefly set the situation and task.'] : []),
      ...(!hasAction ? ['State what you personally did, using first-person language.'] : []),
      ...(!hasOutcome ? ['Close with an outcome or lesson you can support with evidence.'] : []),
      ...(words < 35 ? ['Add enough detail for the interviewer to understand your reasoning.'] : []),
    ];
    return {
      score,
      criteria: {
        technicalAccuracy: null,
        clarity,
        completeness,
        practicalEvidence: evidence,
      },
      feedback: improvements.length ? 'This is a practice heuristic. Review the suggestions and verify the facts in your answer.' : 'Your answer has context, action, and an outcome. Check that every detail is accurate and easy to explain.',
      improvements,
      answerFramework: 'Situation: [context] | Task: [your responsibility] | Action: [what you did] | Result: [verified outcome or lesson]',
      questionReviewed: question,
      disclosure: 'Rule-based practice feedback, not an objective hiring decision or technical correctness check.',
    };
  },
};
