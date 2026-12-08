/**
 * Creates resume- and job-linked practice prompts plus general interview prompts.
 */

import { realResumeParser } from './realResumeParser';

export const realQuestionGenerator = {
  generateForFresher(
    resumeContent: string,
    jobDescription?: string
  ): {
    general: any[];
    jobSpecific: any[];
  } {
    const parsed = realResumeParser.parseResume(resumeContent);
    const general = this.generateGeneralQuestions(parsed, resumeContent);
    const jobSpecific = this.generateJobSpecificQuestions(
      parsed,
      resumeContent,
      jobDescription || ''
    );

    return { general, jobSpecific };
  },

  generateGeneralQuestions(parsed: any, resumeContent: string) {
    const questions: any[] = [];
    const add = (question: string, category: string, difficulty: string, tip: string) => {
      questions.push({ id: questions.length + 1, question, difficulty, type: 'general', category, tip, exampleAnswer: '' });
    };
    const skills: string[] = parsed.skills || [];
    const project = parsed.projects?.[0];
    const internship = (parsed.experience || []).find((item: any) => /intern/i.test(`${item.title} ${item.description}`));
    const language = skills.find((skill) => /^(Java|Python|JavaScript|TypeScript|C\+\+|C#|Go|PHP|Ruby)$/i.test(skill));
    const database = skills.find((skill) => /SQL|MongoDB|PostgreSQL|MySQL|Redis|DynamoDB|Firestore|Oracle/i.test(skill));
    const framework = skills.find((skill) => /React|Angular|Vue|Next\.js|Node\.js|Express|Spring|Django|Flask|FastAPI|Laravel|.NET/i.test(skill));

    add('Tell me about yourself and the kind of role you are preparing for.', 'HR', 'easy', 'Give a short introduction grounded in your actual education, projects, and interests.');
    add('Why are you interested in this role, and what would you like to learn?', 'HR', 'medium', 'Connect your real interests to the role; do not claim experience you do not have.');
    add('Describe a time you received feedback or worked through a disagreement.', 'Behavioral', 'medium', 'Use a real example and explain what you did and learned.');
    add('Tell me about a difficult problem you worked through and how you approached it.', 'Behavioral', 'hard', 'Structure the answer with situation, task, action, and a verifiable outcome or lesson.');
    if (project) add(`Walk me through this project from your resume: “${project.slice(0, 140)}”. What did you personally build?`, 'Project', 'medium', 'Explain the problem, your specific contribution, one technical choice, and a limitation.');
    if (internship) add(`What was your responsibility during “${internship.title.slice(0, 100)}”, and how did you work with others?`, 'Internship', 'medium', 'Separate your work from the team’s work and use a concrete example.');
    else if ((parsed.experience || []).length) add('Describe one responsibility from your experience and how you handled it.', 'Internship', 'easy', 'Use an internship, job, volunteering, or coursework example that is true for you.');
    if (language) add(`Explain a programming concept in ${language} that you used in a real task. What trade-off did you consider?`, 'Programming Language', 'medium', 'Use a real example and explain the reasoning in your own words.');
    if (database) add(`How did you use ${database} in a project? Explain the data shape and one query or design decision.`, 'Database', 'medium', 'Only describe database work you personally did and can explain.');
    if (framework) add(`Describe a feature you built with ${framework}. How did data or state move through it?`, 'Framework', 'medium', 'Start with a feature from your resume and explain its flow step by step.');
    if (parsed.education?.length) add(`What is one concept from your education that you have applied in a project or practical task?`, 'Education', 'easy', 'Connect the concept to a real example; coursework is valid evidence when described accurately.');
    add('How do you learn an unfamiliar tool or investigate an error?', 'Problem-solving', 'easy', 'Explain the steps you actually take, such as reading documentation, isolating a case, or testing a small change.');
    if (!project && !language && !database && !framework) add('What is one project or practical exercise you would like to build next, and why?', 'Project', 'easy', 'This is a planning prompt; do not present a future project as completed work.');
    return questions;
  },

  generateJobSpecificQuestions(
    parsed: any,
    resumeContent: string,
    jobDescription: string
  ) {
    const questions: any[] = [];

    if (!jobDescription.trim()) {
      return questions;
    }

    const jobLower = jobDescription.toLowerCase();
    const resumeLower = resumeContent.toLowerCase();

    // Extract key technologies from job description
    const techKeywords = [
      'javascript',
      'react',
      'node',
      'python',
      'java',
      'typescript',
      'aws',
      'docker',
      'kubernetes',
      'sql',
      'mongodb',
      'git',
    ];

    const jobTechs = techKeywords.filter((tech) => jobLower.includes(tech));
    const resumeSkills = new Set((parsed.skills || []).map((skill: string) => skill.toLowerCase()));
    const hasExperience = jobTechs.filter((tech) =>
      resumeSkills.has(tech) || new RegExp(`\\b${tech}\\b`, 'i').test(resumeLower)
    );
    const missingTechs = jobTechs.filter((tech) => !hasExperience.includes(tech));

    let questionId = 1;

    // Q1: Matched technology deep dive
    if (hasExperience.length > 0) {
      const tech = hasExperience[0];
      questions.push({
        id: questionId++,
        question: `The job description mentions ${tech}. Tell us about a real project where you used it, if you have one.`,
        difficulty: 'medium',
        type: 'job-specific',
        category: 'Required Skills',
        tip: 'Share a real example from your resume. Explain what you built, the challenges, and your role.',
      });
    }

    // Q2: Learning approach for missing tech
    if (missingTechs.length > 0) {
      const tech = missingTechs[0];
      questions.push({
        id: questionId++,
        question: `The job description mentions ${tech}, which was not detected in the resume text. How would you approach learning it if needed?`,
        difficulty: 'medium',
        type: 'job-specific',
        category: 'Learning',
        tip: 'Show enthusiasm. Mention your learning strategy: tutorials, documentation, building projects.',
      });
    }

    // Q3: Why this role
    questions.push({
      id: questionId++,
      question: `Why are you interested in this particular role and company?`,
      difficulty: 'medium',
      type: 'job-specific',
      category: 'Motivation',
      tip: 'Show you understand the role. Mention specific aspects that excite you. Research the company.',
    });

    // Q4: Problem-solving for this domain
    if (jobLower.includes('backend') || jobLower.includes('api')) {
      questions.push({
        id: questionId++,
        question: `How would you design an API endpoint for a real-time notification system?`,
        difficulty: 'hard',
        type: 'job-specific',
        category: 'Architecture',
        tip: 'Discuss scalability, error handling, authentication. Show systems thinking.',
      });
    } else if (jobLower.includes('frontend') || jobLower.includes('react')) {
      questions.push({
        id: questionId++,
        question: `How would you optimize a React component that re-renders too often?`,
        difficulty: 'hard',
        type: 'job-specific',
        category: 'Performance',
        tip: 'Mention memo, useCallback, useMemo. Discuss when and why to use them.',
      });
    } else {
      questions.push({
        id: questionId++,
        question: `Describe how you would approach a complex problem in this role.`,
        difficulty: 'hard',
        type: 'job-specific',
        category: 'Problem-solving',
        tip: 'Show systematic thinking. Break down the problem, discuss trade-offs.',
      });
    }

    // Q5: Expectations and growth
    questions.push({
      id: questionId++,
      question: `Where do you see yourself in 2 years? How will this role help you grow?`,
      difficulty: 'medium',
      type: 'job-specific',
      category: 'Career Growth',
      tip: 'Show ambition but realistically. Align with company goals. Mention skills you want to develop.',
    });

    // Q6: Handling challenges
    questions.push({
      id: questionId++,
      question: `What's the biggest challenge you anticipate in this role, and how will you tackle it?`,
      difficulty: 'hard',
      type: 'job-specific',
      category: 'Challenge',
      tip: 'Show self-awareness and proactive thinking. Mention resources, support you might need.',
    });

    return questions;
  },
};
