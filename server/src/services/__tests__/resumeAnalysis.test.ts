import { realResumeParser } from '../realResumeParser';
import { realAnalysisEngine } from '../realAnalysisEngine';
import { analyzeJobMatch, buildTailoredResume } from '../jobMatch';
import { analysisService } from '../analysis.service';
import { realQuestionGenerator } from '../realQuestionGenerator';

const resumeText = `Jordan Example
jordan@example.com | +91 9876543210 | Jaipur, India

Professional Summary
Backend developer building web applications with JavaScript and Node.js.

Technical Skills
JavaScript, TypeScript, Node.js, Express.js, MongoDB, Docker, AWS, SQL

Experience
Software Intern | Example Studio | 2024-2025
Implemented API endpoints and tested request validation for a student portal.

Projects
Expense Tracker
Built a web application with React, Node.js, and MongoDB for recording expenses.

Education
Bachelor of Technology | Example Institute | 2022-2026`;

describe('CareerLens resume analysis', () => {
  test('parses conventional sections and avoids substring skill matches', () => {
    const parsed = realResumeParser.parseResume(resumeText);
    expect(parsed.name).toBe('Jordan Example');
    expect(parsed.email).toBe('jordan@example.com');
    expect(parsed.phone).toContain('9876543210');
    expect(parsed.sections.experience).toBe(true);
    expect(parsed.sections.projects).toBe(true);
    expect(parsed.skills).toContain('JavaScript');
    expect(parsed.skills).not.toContain('Java');
    expect(parsed.skills).toContain('Node.js');
  });

  test('recognizes the skills used by role checklists', () => {
    const parsed = realResumeParser.parseResume('Data Structures, Algorithms, System Design, Hibernate, Maven, JUnit, Pytest, Scikit-learn, Data Visualization, Monitoring, Networking, Test Planning, Manual Testing, Automation Testing, Selenium, API Testing, Bug Reporting, Wireframing');
    expect(parsed.skills).toEqual(expect.arrayContaining([
      'Data Structures', 'Algorithms', 'System Design', 'Hibernate', 'Maven', 'JUnit', 'Pytest', 'Scikit-learn',
      'Data Visualization', 'Monitoring', 'Networking', 'Test Planning', 'Manual Testing',
      'Automation Testing', 'Selenium', 'API Testing', 'Bug Reporting', 'Wireframing',
    ]));
  });

  test('splits multiple experience, project, and education entries and recognizes combined headings', () => {
    const text = `Taylor Example\nEmail: taylor@example.com\n\nCERTIFICATIONS AND ACHIEVEMENTS\nAWS Certified Cloud Practitioner\nHackathon finalist\n\nEXPERIENCE\nBackend Developer | Example Co | 2024-2025\nBuilt APIs.\nSoftware Engineer | Sample Labs | 2022-2024\nMaintained services.\n\nPROJECTS\nExpense Tracker\nGitHub: https://github.com/example/expense\nBuilt expense reports.\nStudy Planner\nLive Demo: https://example.com\nBuilt a study planner.\n\nEDUCATION\nBachelor of Technology | Example University | 2020-2024\nComputer Science\nMaster of Science | Sample University | 2024-2026\nSoftware Engineering`;
    const parsed = realResumeParser.parseResume(text);
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.projects).toHaveLength(2);
    expect(parsed.education).toHaveLength(2);
    expect(parsed.certifications.join(' ')).toContain('AWS Certified');
    expect(parsed.sections.certifications).toBe(true);
  });

  test('flags a small set of possible spelling and mechanics issues without claiming full proofreading', () => {
    const parsed = realResumeParser.parseResume(`${resumeText}\n\nI recieved teh offer. i worked on it .`);
    expect(parsed.possibleSpellingIssues).toEqual(expect.arrayContaining(['recieved', 'teh']));
    expect(parsed.grammarSignals.some((signal) => signal.includes('punctuation'))).toBe(true);
    expect(parsed.grammarSignals.some((signal) => signal.includes('lowercase'))).toBe(true);
  });

  test('returns the seven disclosed categories with a 100 point maximum', () => {
    const result = realAnalysisEngine.analyzeResume(resumeText);
    expect(result.categories).toHaveLength(7);
    expect(result.categories.reduce((sum, item) => sum + item.maxScore, 0)).toBe(100);
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.scoreDisclosure).toContain('not an employer');
  });

  test('adds text-only warnings for date ranges, dense paragraphs, and basic mechanics signals', () => {
    const longText = Array.from({ length: 90 }, (_, index) => `work${index}`).join(' ');
    const result = realAnalysisEngine.analyzeResume(`${resumeText}\n\n${longText}\n\nI recieved teh offer. i worked on it .\n2025-2022`);
    const reviewKeys = result.sectionReviews.map((item) => item.key);
    expect(reviewKeys).toContain('long-paragraphs');
    expect(reviewKeys).toContain('date-ranges');
    expect(reviewKeys).toContain('spelling-signals');
    expect(reviewKeys).toContain('grammar-signals');
  });

  test('job match distinguishes detected and missing resume terms', () => {
    const result = analyzeJobMatch(
      resumeText,
      'Backend engineer. Required skills: Node.js, PostgreSQL, Redis and Docker. Preferred skills: Kubernetes.',
      'Backend Engineer'
    );
    expect(result.targetRole).toBe('Backend Engineer');
    expect(result.matchedSkills).toContain('Node.js');
    expect(result.missingSkills).toContain('PostgreSQL');
    expect(result.disclosure).toContain('not a hiring recommendation');
  });

  test('job match does not count SQL inside PostgreSQL and respects preferred section boundaries', () => {
    const result = analyzeJobMatch(
      'Built a PostgreSQL database and used JavaScript for backend services.',
      'Required skills: SQL. Preferred skills: JavaScript.',
      'Backend Engineer'
    );
    expect(result.missingSkills).toContain('SQL');
    expect(result.matchedSkills).not.toContain('SQL');
    expect(result.requiredSkills).toContain('SQL');
    expect(result.preferredSkills).toContain('JavaScript');
    expect(result.matchedKeywords).not.toContain('SQL');
    expect(result.matchedKeywords).toContain('JavaScript');
  });

  test('only lists projects containing the complete matched keyword', () => {
    const result = analyzeJobMatch(
      'SQL\n\nPROJECTS\nPostgreSQL Reporting Dashboard\nGitHub: https://github.com/example/reporting\nBuilt a reporting dashboard.',
      'Required skills: SQL.'
    );
    expect(result.matchedSkills).toContain('SQL');
    expect(result.relevantProjects).toHaveLength(0);
  });

  test('reports an alias as partial and separates required from preferred terms', () => {
    const resumeWithoutDottedNode = resumeText.replace(/Node\.js/g, 'Node');
    const result = analyzeJobMatch(
      resumeWithoutDottedNode,
      'Requirements: Node.js, MongoDB, PostgreSQL, plus 2 years experience. Preferred skills: Redis and Kubernetes.',
      'Backend Engineer'
    );
    expect(result.partiallyMatchedSkills).toContain('Node.js');
    expect(result.missingSkills).toContain('PostgreSQL');
    expect(result.requiredSkills).toContain('Node.js');
    expect(result.preferredSkills).toContain('Redis');
    expect(result.yearsRequired).toBe(2);
    expect(result.experienceRequirementNote).toContain('does not calculate candidate experience years');
  });

  test('keeps a generic description usable when no catalog skill is recognized', () => {
    const result = analyzeJobMatch(resumeText, 'We value curiosity, clear communication, ownership, and thoughtful collaboration across teams.');
    expect(result.keywordCoverage).toBeGreaterThanOrEqual(0);
    expect(result.recommendations.some((tip) => tip.includes('No supported technical keywords'))).toBe(true);
  });

  test('tailoring preserves provided details and never inserts job-only skills', () => {
    const result = buildTailoredResume(
      resumeText,
      'Required skills: Node.js, PostgreSQL, Redis, Docker.',
      'Backend Engineer'
    );
    expect(result.tailoredResume).toContain('Expense Tracker');
    expect(result.tailoredResume).toContain('Node.js');
    expect(result.tailoredResume).not.toContain('PostgreSQL');
    expect(result.tailoredResume).not.toContain('Redis');
    expect(result.needsManualReview).toBe(true);
    expect(result.truthNote).toContain('No missing skill');
  });

  test('compares saved resume versions using the same score rules and optional job keywords', () => {
    const updated = resumeText.replace(
      'MongoDB, Docker, AWS, SQL',
      'MongoDB, Docker, AWS, SQL, Redis'
    );
    const result = analysisService.compareResumeVersions(
      resumeText,
      updated,
      'Backend role requires Node.js, MongoDB, Redis, AWS, SQL, and Docker experience.'
    );
    expect(result.current.skills).toContain('Redis');
    expect(result.changes.addedSkills).toContain('Redis');
    expect(result.current.keywordCoverage).not.toBeNull();
    expect(result.disclosure).toContain('does not measure employer preference');
  });

  test('generates interview prompts across supported resume-based categories', () => {
    const result = realQuestionGenerator.generateForFresher(resumeText, 'Backend role with Node.js and SQL experience.');
    const categories = new Set([...result.general, ...result.jobSpecific].map((question) => question.category));
    expect(categories).toContain('HR');
    expect(categories).toContain('Behavioral');
    expect(categories).toContain('Project');
    expect(categories).toContain('Programming Language');
    expect(categories).toContain('Database');
    expect(categories).toContain('Framework');
    expect(categories).toContain('Internship');
  });
});
