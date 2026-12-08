import { realAtsEngine } from './realAtsEngine';

export const atsService = {
  async calculateATSScore(resumeContent: string, jobDescription?: string) {
    return realAtsEngine.calculateRealScore(resumeContent, jobDescription);
  },

  checkCompatibility(resumeContent: string) {
    return realAtsEngine.checkCompatibility(resumeContent);
  },

  checkIssues(resumeContent: string) {
    return realAtsEngine.checkIssues(resumeContent);
  },

  matchJob(resumeContent: string, jobDescription: string) {
    return realAtsEngine.matchJob(resumeContent, jobDescription);
  },
};
