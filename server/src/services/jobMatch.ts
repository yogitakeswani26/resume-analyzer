import { realResumeParser } from './realResumeParser';

const ignoredWords = new Set([
  'about', 'across', 'after', 'also', 'and', 'are', 'based', 'been', 'build',
  'building', 'candidate', 'company', 'create', 'developer', 'development',
  'experience', 'from', 'have', 'into', 'including', 'job', 'join', 'looking',
  'must', 'other', 'preferred', 'provide', 'role', 'skills', 'strong', 'team',
  'that', 'their', 'this', 'through', 'using', 'user', 'users', 'we', 'with',
  'work', 'working', 'years', 'your', 'required', 'responsibilities', 'qualifications',
]);

function findTerms(text: string) {
  const parsedSkills = realResumeParser.extractSkills(text);
  const tokens = (text.match(/[a-z][a-z+#.-]{3,}/gi) || [])
    .map((item) => item.toLowerCase().replace(/[.-]+$/g, ''))
    .filter((item) => !ignoredWords.has(item) && !/^\d+$/.test(item));
  const frequentTerms = [...new Set(tokens)].filter((token) =>
    (text.toLowerCase().match(new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')) || []).length > 0
  );
  return [...new Set([...parsedSkills, ...frequentTerms])].slice(0, 60);
}

function containsTerm(text: string, term: string) {
  const escaped = term.trim().toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  return new RegExp(`(^|[^a-z0-9+#])${escaped}(?=$|[^a-z0-9+#])`, 'i').test(text);
}

function preferredBlock(text: string) {
  const heading = /^[ \t]*(?:[-*•]\s*)?(?:\*{1,2}|_{1,2})?(?:preferred(?:\s+(?:(?:technical|core|job-related)\s+)?(?:skills|qualifications))?|nice to have|bonus|desired)(?:\*{1,2}|_{1,2})?[ \t]*:?/im.exec(text);
  if (!heading) return '';
  const remainder = text.slice(heading.index + heading[0].length);
  const nextSection = /^[ \t]*(?:[-*•]\s*)?(?:\*{1,2}|_{1,2})?(?:requirements?|required(?:\s+(?:(?:technical|core|job-related)\s+)?(?:skills|qualifications))?|must have|key\s+responsibilities|responsibilities|eligibility|what you(?:'|’)ll do|what you will learn|ideal candidate|job overview|experience|education|benefits|about us)(?:\*{1,2}|_{1,2})?[ \t]*:?/im.exec(remainder);
  return remainder.slice(0, Math.min(nextSection?.index ?? 1200, 1200));
}

function requiredBlock(text: string) {
  const heading = /^[ \t]*(?:[-*•]\s*)?(?:\*{1,2}|_{1,2})?(?:requirements?|required(?:\s+(?:(?:technical|core|job-related)\s+)?(?:skills|qualifications))?|must have|minimum qualifications?|technical\s+skills\s+required)(?:\*{1,2}|_{1,2})?[ \t]*:?/im.exec(text);
  if (!heading) return text;
  const remainder = text.slice(heading.index + heading[0].length);
  const nextSection = /^[ \t]*(?:[-*•]\s*)?(?:\*{1,2}|_{1,2})?(?:preferred(?:\s+(?:(?:technical|core|job-related)\s+)?(?:skills|qualifications))?|nice to have|bonus|desired|key\s+responsibilities|responsibilities|eligibility|what you(?:'|’)ll do|what you will learn|ideal candidate|job overview|experience|education|benefits|about us)(?:\*{1,2}|_{1,2})?[ \t]*:?/im.exec(remainder);
  return remainder.slice(0, Math.min(nextSection?.index ?? 1800, 1800));
}

const partialAliases: Record<string, string[]> = {
  'Node.js': ['node'],
  JavaScript: ['javascript (js)', ' js '],
  TypeScript: ['typescript (ts)', ' ts '],
  'REST API': ['restful', 'api development', 'api design'],
  PostgreSQL: ['postgres'],
  MongoDB: ['mongo db'],
  'CI/CD': ['continuous integration', 'continuous delivery'],
  'Unit Testing': ['unit tests', 'test driven'],
  LLMs: ['llm'],
  'Machine Learning': ['machine-learning', 'ml models'],
};

export function analyzeJobMatch(resumeContent: string, jobDescription: string, targetRole = '') {
  const resume = realResumeParser.parseResume(resumeContent);
  const jobSkills = realResumeParser.extractSkills(jobDescription);
  const resumeSkillSet = new Set(resume.skills.map((skill) => skill.toLowerCase()));
  const jobLower = jobDescription.toLowerCase();
  const requiredText = requiredBlock(jobDescription).toLowerCase();
  const preferredText = preferredBlock(jobDescription).toLowerCase();
  const optionalStatements = jobDescription
    .split(/\n|(?<=[.!?])\s+/)
    .filter((statement) => /\b(?:preferred|preferably|nice to have|added advantage|an? advantage|a plus|bonus|desirable|optional)\b/i.test(statement));
  const preferredSkills = jobSkills.filter((skill) =>
    containsTerm(preferredText, skill) || optionalStatements.some((statement) => containsTerm(statement, skill))
  );
  const requiredSkills = jobSkills.filter((skill) =>
    !preferredSkills.includes(skill) && containsTerm(requiredText, skill)
  );
  const unclassifiedSkills = jobSkills.filter((skill) =>
    !requiredSkills.includes(skill) && !preferredSkills.includes(skill)
  );
  const effectiveRequired = [...requiredSkills, ...unclassifiedSkills];
  const resumeLower = resumeContent.toLowerCase();
  const matchedSkills = jobSkills.filter((skill) => resumeSkillSet.has(skill.toLowerCase()));
  const partiallyMatchedSkills = jobSkills.filter((skill) => {
    if (resumeSkillSet.has(skill.toLowerCase())) return false;
    const aliases = partialAliases[skill] || [];
    return aliases.some((alias) => containsTerm(resumeLower, alias));
  });
  const missingSkills = jobSkills.filter((skill) => !resumeSkillSet.has(skill.toLowerCase()) && !partiallyMatchedSkills.includes(skill));
  const jobTerms = findTerms(jobDescription);
  const matchedTerms = jobTerms.filter((term) => containsTerm(resumeLower, term));
  const missingTerms = jobTerms.filter((term) => !containsTerm(resumeLower, term));

  const hasSkillEvidence = (skill: string) => resumeSkillSet.has(skill.toLowerCase()) ? 1 : partiallyMatchedSkills.includes(skill) ? 0.5 : 0;
  const requiredCoverage = effectiveRequired.length
    ? effectiveRequired.reduce((sum, skill) => sum + hasSkillEvidence(skill), 0) / effectiveRequired.length
    : 0;
  const preferredCoverage = preferredSkills.length
    ? preferredSkills.reduce((sum, skill) => sum + hasSkillEvidence(skill), 0) / preferredSkills.length
    : requiredCoverage;
  const keywordCoverage = jobSkills.length
    ? (matchedSkills.length + partiallyMatchedSkills.length * 0.5) / jobSkills.length
    : (matchedTerms.length / Math.max(findTerms(jobDescription).length, 1));
  const matchPercentage = Math.round(Math.max(0, Math.min(100,
    (requiredCoverage * 0.55 + preferredCoverage * 0.15 + keywordCoverage * 0.3) * 100
  )));

  const yearsRequired = jobDescription.match(/(\d+)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/i)?.[1];
  const degreeTerms = ['bachelor', 'master', 'phd', 'degree', 'diploma'];
  const educationRequirements = [
    ...degreeTerms.filter((term) => jobLower.includes(term)),
    ...([
      ['B.Tech', /\b(?:b\.?\s?tech|bachelor of technology)\b/i],
      ['Computer Science', /\bcomputer science\b/i],
      ['Information Technology', /\binformation technology\b/i],
      ['Final-year student', /\bfinal[- ]year\b/i],
    ] as const).filter(([, pattern]) => pattern.test(jobDescription)).map(([label]) => label),
  ];
  const projectEntries = resume.projects.filter((project) =>
    matchedSkills.some((skill) => containsTerm(project.toLowerCase(), skill))
  );
  const recommendations = [
    ...missingSkills.slice(0, 4).map((skill) => `If you have used ${skill}, add the real example to the most relevant section. Otherwise, treat it as a learning gap.`),
    ...(matchedSkills.length ? ['Move the strongest existing projects or experience that demonstrate the matched skills closer to the top.'] : []),
    ...(resume.sections.summary ? ['Review your summary for role-relevant evidence; keep claims tied to your existing experience.'] : ['Add a short target-role summary only after confirming every claim is accurate.']),
    ...(jobSkills.length === 0 ? ['No supported technical keywords were recognized in this description. Review the description manually before relying on this match estimate.'] : []),
  ];

  return {
    targetRole: targetRole.trim(),
    matchPercentage,
    matchedSkills,
    missingSkills,
    partiallyMatchedSkills,
    requiredSkills,
    preferredSkills,
    matchedKeywords: matchedTerms.slice(0, 30),
    missingKeywords: missingTerms.slice(0, 30),
    keywordCoverage: Math.round(keywordCoverage * 100),
    yearsRequired: yearsRequired ? Number(yearsRequired) : null,
    educationRequirements,
    educationEvidence: resume.education,
    experienceRequirementNote: yearsRequired
      ? `The job description mentions ${yearsRequired}+ years. CareerLens does not calculate candidate experience years from resume dates.`
      : 'No explicit numeric experience requirement was recognized.',
    relevantProjects: projectEntries,
    recommendations: recommendations.slice(0, 6),
    disclosure: 'Keyword overlap estimate only. It is not a hiring recommendation or a score from an employer ATS.',
  };
}

export function buildTailoredResume(resumeContent: string, jobDescription: string, targetRole = '') {
  const parsed = realResumeParser.parseResume(resumeContent);
  const match = analyzeJobMatch(resumeContent, jobDescription, targetRole);
  const prioritizedSkills = [
    ...match.matchedSkills,
    ...parsed.skills.filter((skill) => !match.matchedSkills.includes(skill)),
  ];
  const role = targetRole.trim();
  const sections: Array<[string, string]> = [];

  const contact = [parsed.email, parsed.phone, parsed.location, parsed.linkedin, parsed.github, parsed.portfolio]
    .filter(Boolean).join(' | ');
  const name = parsed.name !== 'Name not detected' ? parsed.name : '';
  const sourceLines = [name, contact, role ? `Target role: ${role}` : ''].filter(Boolean);
  if (sourceLines.length) sections.push(['CONTACT', sourceLines.join('\n')]);

  if (parsed.sectionText.summary.trim()) sections.push(['SUMMARY', parsed.sectionText.summary.trim()]);
  if (prioritizedSkills.length) sections.push(['SKILLS', prioritizedSkills.join(' • ')]);
  if (parsed.sectionText.experience.trim()) sections.push(['EXPERIENCE', parsed.sectionText.experience.trim()]);
  if (parsed.sectionText.projects.trim()) sections.push(['PROJECTS', parsed.sectionText.projects.trim()]);
  if (parsed.sectionText.education.trim()) sections.push(['EDUCATION', parsed.sectionText.education.trim()]);
  if (parsed.sectionText.certifications.trim()) sections.push(['CERTIFICATIONS', parsed.sectionText.certifications.trim()]);
  if (parsed.sectionText.achievements.trim()) sections.push(['ACHIEVEMENTS', parsed.sectionText.achievements.trim()]);
  const otherLines = parsed.sectionText.other
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== name
      && (!parsed.email || !line.includes(parsed.email))
      && (!parsed.phone || !line.includes(parsed.phone))
      && !/https?:|linkedin\.com|github\.com/i.test(line));
  if (otherLines.length) sections.push(['ADDITIONAL INFORMATION', otherLines.join('\n')]);

  const usedSections = sections.length > 1;
  const tailoredResume = usedSections
    ? sections.map(([heading, body]) => `${heading}\n${body}`).join('\n\n')
    : resumeContent.trim();
  const changes = [
    'Reordered only information detected in the uploaded resume into a simple, text-first section order.',
    ...(role ? [`Added the user-provided target role label: ${role}.`] : []),
    ...(match.matchedSkills.length ? [`Placed already-present matching skills first: ${match.matchedSkills.join(', ')}.`] : []),
  ];

  return {
    targetRole: role,
    jobMatch: match,
    tailoredResume,
    changes,
    missingEvidence: match.missingSkills,
    needsManualReview: true,
    truthNote: 'No missing skill, metric, employer, or responsibility was inserted. Verify every line before using this draft.',
  };
}
