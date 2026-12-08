import { realResumeParser } from './realResumeParser';
import { analyzeJobMatch } from './jobMatch';

export const realAtsEngine = {
  calculateRealScore(resumeContent: string, jobDescription?: string) {
    const parsed = realResumeParser.parseResume(resumeContent);
    const structureChecks = [
      { label: 'Contact details', passed: Boolean(parsed.email && parsed.phone) },
      { label: 'Summary section', passed: parsed.sections.summary },
      { label: 'Skills section', passed: parsed.sections.skills },
      { label: 'Experience or internships', passed: parsed.sections.experience },
      { label: 'Education section', passed: parsed.sections.education },
      { label: 'Projects section', passed: parsed.sections.projects },
    ];
    const structureScore = Math.round(
      structureChecks.filter((item) => item.passed).length / structureChecks.length * 100
    );
    const skillsScore = Math.round(Math.min(100, parsed.skills.length / 8 * 100));
    const textQualityScore = parsed.extractedTextQuality === 'good' ? 85 : 40;
    const symbolCount = (resumeContent.match(/[^a-zA-Z0-9\s.,;:()@+/#%&'"-]/g) || []).length;
    const symbolRatio = resumeContent.length ? symbolCount / resumeContent.length : 1;
    const formattingSignals = [
      parsed.averageLineLength <= 115,
      symbolRatio < 0.08,
      !/\t{2,}/.test(resumeContent),
      parsed.lineCount >= 8,
    ];
    const formattingScore = Math.round(formattingSignals.filter(Boolean).length / formattingSignals.length * 100);
    const jobMatch = jobDescription?.trim()
      ? analyzeJobMatch(resumeContent, jobDescription)
      : null;
    const score = jobMatch
      ? Math.round(structureScore * 0.2 + skillsScore * 0.25 + textQualityScore * 0.25 + formattingScore * 0.1 + jobMatch.matchPercentage * 0.2)
      : Math.round(structureScore * 0.25 + skillsScore * 0.3 + textQualityScore * 0.3 + formattingScore * 0.15);

    const compatibility = structureChecks.filter((item) => item.passed).map((item) => `${item.label} detected`);
    if (parsed.extractedTextQuality === 'good') compatibility.push('Readable text was extracted');
    if (parsed.skills.length) compatibility.push(`${parsed.skills.length} recognizable skills detected`);
    if (jobMatch) compatibility.push(`${jobMatch.matchPercentage}% keyword match estimate for this description`);

    const issues = structureChecks.filter((item) => !item.passed).map((item) => `Missing or unclear: ${item.label.toLowerCase()}`);
    if (parsed.extractedTextQuality === 'limited') issues.push('Limited text extracted; check the source file and reading order');
    if (parsed.repeatedWords.length) issues.push(`Repeated wording to review: ${parsed.repeatedWords.join(', ')}`);
    if (symbolRatio >= 0.08) issues.push('Many unusual symbols appear in extracted text');
    if (jobMatch?.missingSkills.length) issues.push(`Job description mentions skills not found in resume: ${jobMatch.missingSkills.slice(0, 5).join(', ')}`);

    return {
      score: Math.max(0, Math.min(100, score)),
      compatibility,
      issues,
      keywords: parsed.skills,
      breakdown: {
        structure: structureScore,
        skills: skillsScore,
        extractedText: textQualityScore,
        formattingSignals: formattingScore,
        jobMatch: jobMatch?.matchPercentage ?? null,
      },
      checks: structureChecks,
      disclosure: 'CareerLens text-readiness estimate only. It cannot reproduce a company ATS or inspect visual layout from extracted text.',
    };
  },

  checkCompatibility(content: string) {
    return this.calculateRealScore(content).compatibility;
  },

  checkIssues(content: string) {
    return this.calculateRealScore(content).issues;
  },

  matchJob(resumeContent: string, jobDescription: string) {
    return analyzeJobMatch(resumeContent, jobDescription).matchPercentage;
  },
};
