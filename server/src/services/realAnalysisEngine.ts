import { ParsedResume, realResumeParser } from './realResumeParser';

export interface ScoreCategory {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  status: 'strong' | 'improve' | 'missing';
  feedback: string;
  tips: string[];
}

const actionVerbPattern = /\b(built|created|designed|developed|implemented|improved|increased|reduced|automated|led|launched|delivered|optimized|tested|analyzed|integrated|maintained|migrated|deployed|collaborated)\b/i;
const impactPattern = /\b(increased|reduced|improved|saved|grew|cut|boosted|raised|lowered|accelerated|streamlined)\b/i;

function category(
  key: string,
  label: string,
  score: number,
  maxScore: number,
  good: string,
  tip: string
): ScoreCategory {
  const status = score >= maxScore * 0.75 ? 'strong' : score > 0 ? 'improve' : 'missing';
  return {
    key,
    label,
    score: Math.round(score),
    maxScore,
    status,
    feedback: status === 'strong' ? good : tip,
    tips: status === 'strong' ? [] : [tip],
  };
}

function buildCategories(parsed: ParsedResume, content: string): ScoreCategory[] {
  const allSectionCount = [
    parsed.sections.summary,
    parsed.sections.experience,
    parsed.sections.projects,
    parsed.sections.skills,
    parsed.sections.education,
    parsed.sections.certifications,
  ].filter(Boolean).length;
  const structure = Math.min(15,
    (parsed.email ? 2 : 0) + (parsed.phone ? 2 : 0) + (parsed.name !== 'Name not detected' ? 1 : 0)
    + (parsed.sections.summary ? 4 : 0) + Math.min(6, Math.max(0, allSectionCount - 1))
  );

  const skills = Math.min(20,
    Math.min(14, parsed.skills.length * 1.4) + (parsed.sections.skills ? 4 : 0)
      + (parsed.skills.length >= 5 ? 2 : 0)
  );

  const projectDescriptions = parsed.projects.filter((project) => project.length >= 45);
  const projects = Math.min(20,
    (parsed.sections.projects ? 5 : 0) + Math.min(8, parsed.projects.length * 4)
      + Math.min(4, projectDescriptions.length * 2)
      + (parsed.projects.some((project) => /\b\d+%|\b\d+\+?\s*(users|records|requests)\b/i.test(project)) ? 3 : 0)
  );

  const experienceBullets = parsed.experience.map((item) => item.description).join('\n');
  const experience = Math.min(15,
    (parsed.sections.experience ? 5 : 0) + Math.min(6, parsed.experience.length * 2)
      + (actionVerbPattern.test(experienceBullets) ? 2 : 0)
      + (parsed.experience.some((item) => /\b(19|20)\d{2}\b/.test(item.title)) ? 2 : 0)
  );

  const education = Math.min(10,
    (parsed.sections.education ? 4 : 0) + Math.min(6, parsed.education.length * 3)
  );

  const contentQuality = Math.min(10,
    (parsed.hasMetrics ? 3 : 0) + (actionVerbPattern.test(content) ? 2 : 0)
      + (impactPattern.test(content) ? 2 : 0)
      + (parsed.wordCount >= 180 ? 2 : parsed.wordCount >= 90 ? 1 : 0)
      + (parsed.repeatedWords.length === 0 ? 1 : 0)
  );

  const symbols = (content.match(/[^a-zA-Z0-9\s.,;:()@+/#%&'"-]/g) || []).length;
  const symbolRatio = content.length ? symbols / content.length : 1;
  const atsReadability = Math.min(10,
    (parsed.extractedTextQuality === 'good' ? 3 : 1)
      + (allSectionCount >= 4 ? 2 : allSectionCount >= 2 ? 1 : 0)
      + (parsed.averageLineLength <= 115 ? 2 : 0)
      + (symbolRatio < 0.08 ? 2 : 0)
      + (parsed.lineCount >= 8 ? 1 : 0)
  );

  return [
    category('structure', 'Resume Structure', structure, 15,
      'Clear sections and contact details make the resume easier to scan.',
      'Add clear headings for Summary, Skills, Projects, Experience, and Education. Keep email and phone in selectable text.'),
    category('skills', 'Skills', skills, 20,
      `${parsed.skills.length} recognizable skills appear in the resume text.`,
      'Add a dedicated skills section. Include only tools and technologies you can explain with a real example.'),
    category('projects', 'Projects', projects, 20,
      `${parsed.projects.length} project entr${parsed.projects.length === 1 ? 'y is' : 'ies are'} present for reviewers to assess.`,
      'Add project entries with the problem, your contribution, technologies used, and a result you can verify.'),
    category('experience', 'Experience', experience, 15,
      'Experience entries include useful context and action-oriented detail.',
      'Describe your contribution with action verbs, role dates, and outcomes. Coursework or personal projects can provide evidence if you are a fresher.'),
    category('education', 'Education', education, 10,
      'Education is easy to locate in the extracted text.',
      'Add an Education heading and list your degree or program, institution, and dates.'),
    category('content', 'Content Quality', contentQuality, 10,
      'The text includes specific, readable content and evidence of impact.',
      'Replace vague task descriptions with clear actions and outcomes. Add numbers only when you can verify them.'),
    category('readability', 'ATS Readability', atsReadability, 10,
      'The extracted text has a readable structure and conventional section labels.',
      'Use a single-column, text-based layout with standard headings. This check sees extracted text only; it cannot certify the original PDF layout.'),
  ];
}

function collectSectionReviews(parsed: ParsedResume): ScoreCategory[] {
  const reviews: ScoreCategory[] = [];
  const required: Array<[keyof ParsedResume['sections'], string, string]> = [
    ['summary', 'Professional Summary', 'Add a short, truthful summary focused on your current role target.'],
    ['skills', 'Technical Skills', 'Create a dedicated skills section using technologies you can discuss confidently.'],
    ['projects', 'Projects', 'Add relevant projects and explain your own contribution.'],
    ['experience', 'Experience / Internships', 'Add work, internship, volunteering, or relevant project experience.'],
    ['education', 'Education', 'Add your degree or current program, institution, and dates.'],
  ];
  for (const [key, label, tip] of required) {
    if (!parsed.sections[key]) {
      reviews.push({
        key: `section-${key}`,
        label,
        score: 0,
        maxScore: 0,
        status: 'missing',
        feedback: `${label} section was not recognized in the extracted text.`,
        tips: [tip],
      });
    }
  }
  if (!parsed.email) reviews.push({ key: 'contact-email', label: 'Email', score: 0, maxScore: 0, status: 'missing', feedback: 'No email address was detected.', tips: ['Add a professional email as selectable text.'] });
  if (!parsed.phone) reviews.push({ key: 'contact-phone', label: 'Phone', score: 0, maxScore: 0, status: 'missing', feedback: 'No phone number was detected.', tips: ['Add a phone number with country code if you are applying internationally.'] });
  if (!parsed.hasMetrics) reviews.push({ key: 'impact', label: 'Measurable Impact', score: 0, maxScore: 0, status: 'improve', feedback: 'No common measurable outcome pattern was detected.', tips: ['Where accurate, add scale, time saved, performance change, or users served. Do not estimate or invent numbers.'] });
  if (parsed.repeatedWords.length) reviews.push({ key: 'repetition', label: 'Repeated Wording', score: 0, maxScore: 0, status: 'improve', feedback: `Frequently repeated terms: ${parsed.repeatedWords.join(', ')}.`, tips: ['Review repeated wording and vary verbs where the meaning stays accurate.'] });
  if (parsed.longParagraphs.length) reviews.push({ key: 'long-paragraphs', label: 'Long Paragraphs', score: 0, maxScore: 0, status: 'improve', feedback: `${parsed.longParagraphs.length} paragraph(s) exceed 80 extracted words.`, tips: ['Consider breaking dense text into short, scannable bullets while preserving the original meaning.'] });
  if (parsed.dateInconsistencies.length) reviews.push({ key: 'date-ranges', label: 'Date Range Check', score: 0, maxScore: 0, status: 'improve', feedback: `Review date range(s): ${parsed.dateInconsistencies.join(', ')}.`, tips: ['Check that each start and end date is in the intended order.'] });
  if (parsed.possibleSpellingIssues.length) reviews.push({ key: 'spelling-signals', label: 'Possible Spelling Typos', score: 0, maxScore: 0, status: 'improve', feedback: `Possible typo(s) from a small common-word list: ${parsed.possibleSpellingIssues.join(', ')}.`, tips: ['Check these words manually. This limited text heuristic is not a full spell checker.'] });
  if (parsed.grammarSignals.length) reviews.push({ key: 'grammar-signals', label: 'Writing Mechanics Signals', score: 0, maxScore: 0, status: 'improve', feedback: parsed.grammarSignals.join(' '), tips: ['Review the original sentence for grammar and punctuation. CareerLens checks only a few mechanical patterns.'] });
  return reviews;
}

export const realAnalysisEngine = {
  analyzeResume(resumeContent: string) {
    const parsed = realResumeParser.parseResume(resumeContent);
    const categories = buildCategories(parsed, resumeContent);
    const overallScore = Math.round(categories.reduce((total, item) => total + item.score, 0));
    const sectionReviews = collectSectionReviews(parsed);
    const strengths = categories
      .filter((item) => item.status === 'strong')
      .map((item) => item.feedback);
    const weaknesses = sectionReviews.map((item) => item.feedback);
    const suggestions = [
      ...categories.filter((item) => item.status !== 'strong').flatMap((item) => item.tips),
      ...sectionReviews.flatMap((item) => item.tips),
    ].filter((tip, index, all) => all.indexOf(tip) === index).slice(0, 10);

    return {
      overallScore,
      strengths,
      weaknesses,
      suggestions,
      keywords: parsed.skills,
      categories,
      sectionReviews,
      parsedResume: {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone,
        location: parsed.location,
        linkedin: parsed.linkedin,
        github: parsed.github,
        portfolio: parsed.portfolio,
        skills: parsed.skills,
        sections: parsed.sections,
        sectionText: parsed.sectionText,
        experience: parsed.experience,
        projects: parsed.projects,
        education: parsed.education,
        certifications: parsed.certifications,
        achievements: parsed.achievements,
        longParagraphs: parsed.longParagraphs,
        dateInconsistencies: parsed.dateInconsistencies,
        possibleSpellingIssues: parsed.possibleSpellingIssues,
        grammarSignals: parsed.grammarSignals,
      },
      checks: {
        wordCount: parsed.wordCount,
        repeatedWords: parsed.repeatedWords,
        longParagraphs: parsed.longParagraphs.length,
        dateInconsistencies: parsed.dateInconsistencies,
        extractedTextQuality: parsed.extractedTextQuality,
        layoutInspection: 'Text-only analysis; original columns, fonts, and image-embedded text cannot be confirmed.',
      },
      scoreDisclosure: 'CareerLens estimate based on transparent text rules. It is not an employer or proprietary ATS score.',
    };
  },
};
