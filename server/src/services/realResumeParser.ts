export type ResumeSectionName =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'other';

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  sections: Record<ResumeSectionName, boolean>;
  sectionText: Record<ResumeSectionName, string>;
  skills: string[];
  experience: Array<{ title: string; description: string }>;
  projects: string[];
  education: string[];
  certifications: string[];
  achievements: string[];
  longParagraphs: string[];
  dateInconsistencies: string[];
  possibleSpellingIssues: string[];
  grammarSignals: string[];
  wordCount: number;
  contentLength: number;
  lineCount: number;
  averageLineLength: number;
  hasMetrics: boolean;
  repeatedWords: string[];
  extractedTextQuality: 'good' | 'limited';
}

const skillNames = [
  'JavaScript', 'TypeScript', 'React', 'React Native', 'Next.js', 'Vue', 'Angular',
  'Node.js', 'Express.js', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby',
  'PHP', 'Swift', 'Kotlin', 'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
  'Jenkins', 'GitHub Actions', 'GitLab', 'Git', 'SQL', 'MongoDB', 'PostgreSQL',
  'MySQL', 'Redis', 'Kafka', 'RabbitMQ', 'REST API', 'GraphQL', 'gRPC', 'HTML',
  'CSS', 'Sass', 'Tailwind CSS', 'Webpack', 'Vite', 'Django', 'Flask', 'FastAPI',
  'Spring Boot', 'ASP.NET', 'Linux', 'Terraform', 'CI/CD', 'Microservices',
  'Agile', 'Scrum', 'Jira', 'Figma', 'Tableau', 'Power BI', 'Pandas', 'NumPy',
  'TensorFlow', 'PyTorch', 'Machine Learning', 'Deep Learning', 'Generative AI',
  'Natural Language Processing', 'Neural Networks', 'OpenAI APIs', 'OpenAI API',
  'OpenAI', 'LLMs', 'LLM', 'LangChain', 'NLP', 'OOPS', 'OOP', '.NET',
  'Data Analysis', 'Unit Testing',
  'Jest', 'Playwright', 'Cypress', 'Firebase', 'Supabase', 'Prisma', 'MongoDB',
  'Accessibility', 'Design Systems', 'User Research', 'Usability Testing',
  'Prototyping', 'Excel', 'Microsoft Excel', 'Statistics',
  'Data Structures', 'Algorithms', 'System Design', 'Hibernate', 'Maven', 'JUnit', 'Pytest', 'Scikit-learn',
  'Data Visualization', 'Monitoring', 'Networking', 'Test Planning',
  'Manual Testing', 'Automation Testing', 'Selenium', 'API Testing',
  'Bug Reporting', 'Wireframing',
];

const sectionAliases: Array<[ResumeSectionName, RegExp]> = [
  ['summary', /^(professional\s+)?(summary|profile|objective|about\s+me)$/i],
  ['experience', /^(work\s+|professional\s+)?(experience|employment|internships?)$/i],
  ['projects', /^(academic\s+|personal\s+|selected\s+)?projects?$/i],
  ['skills', /^(technical\s+)?(skills?|technologies|tech\s+stack|tools|proficiencies)$/i],
  ['education', /^(education|academic\s+background|qualifications?)$/i],
  ['certifications', /^(certifications?\s*(and|&)\s*achievements?|achievements?\s*(and|&)\s*certifications?)$/i],
  ['certifications', /^(certifications?|licenses?|courses|training)$/i],
  ['achievements', /^(achievements?|awards|honors|leadership|extracurriculars?)$/i],
];

function sectionForHeading(line: string): ResumeSectionName | null {
  const normalized = line.replace(/[|:：•▪]/g, '').trim();
  if (!normalized || normalized.length > 45) return null;
  return sectionAliases.find(([, pattern]) => pattern.test(normalized))?.[0] || null;
}

function splitEntries(sectionText: string, section: 'experience' | 'projects' | 'education') {
  const lines = sectionText.split('\n').map((line) => line.trim()).filter(Boolean);
  const chunks = sectionText
    .split(/\n\s*\n/)
    .map((entry) => entry.split('\n').map((line) => line.trim()).filter(Boolean).join('\n'))
    .filter((entry) => entry.length > 8);

  // PDF extraction often preserves physical line breaks but not blank lines
  // between entries. Split common resume entry headings without breaking the
  // supporting bullets into separate records.
  let starts: number[] = [];
  if (section === 'experience') {
    const rolePattern = /\b(intern(?:ship)?|developer|engineer|analyst|designer|manager|consultant|specialist|associate|architect|scientist|researcher|assistant|officer|executive|volunteer)\b/i;
    starts = lines.flatMap((line, index) =>
      !/^[•▪●*-]/.test(line) && rolePattern.test(line) ? [index] : []
    );
  } else if (section === 'projects') {
    const projectLinkPattern = /\b(live\s*demo|demo|github|repository)\b/i;
    starts = lines.flatMap((line, index) =>
      index < lines.length - 1 && !/^[•▪●*-]/.test(line) && projectLinkPattern.test(lines[index + 1])
        ? [index]
        : []
    );
  } else {
    const educationPattern = /\b(bachelor|master|doctorate|ph\.?d|b\.?\s?tech|m\.?\s?tech|b\.?sc|m\.?sc|bca|mca|diploma|senior\s+secondary|high\s+school|class\s+(?:x|xi|xii|10|12))\b/i;
    starts = lines.flatMap((line, index) =>
      !/^[•▪●*-]/.test(line) && educationPattern.test(line) ? [index] : []
    );
  }

  if (starts.length > 1) {
    const entries: string[] = [];
    starts.forEach((start, index) => {
      const end = starts[index + 1] ?? lines.length;
      const entry = lines.slice(start, end).join('\n');
      if (entry.length > 8) entries.push(entry);
    });
    return entries;
  }

  return chunks;
}

function findSkills(content: string) {
  let remaining = content.toLowerCase();
  const found = new Set<string>();
  const longestFirst = [...new Set(skillNames)].sort((left, right) => right.length - left.length);
  for (const skill of longestFirst) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const pattern = new RegExp(`(^|[^a-z0-9+#])(${escaped})(?=$|[^a-z0-9+#])`, 'gi');
    const hits = [...remaining.matchAll(pattern)];
    if (!hits.length) continue;
    found.add(skill);
    for (const hit of hits.reverse()) {
      const start = (hit.index || 0) + hit[1].length;
      const end = start + hit[2].length;
      remaining = `${remaining.slice(0, start)}${' '.repeat(hit[2].length)}${remaining.slice(end)}`;
    }
  }
  return skillNames.filter((skill) => found.has(skill));
}

function findRepeatedWords(content: string) {
  const ignored = new Set([
    'that', 'with', 'from', 'this', 'have', 'were', 'your', 'their', 'which',
    'using', 'used', 'into', 'across', 'about', 'through', 'will', 'work', 'worked',
  ]);
  const counts = new Map<string, number>();
  for (const token of content.toLowerCase().match(/[a-z]{4,}/g) || []) {
    if (!ignored.has(token)) counts.set(token, (counts.get(token) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);
}

function findTextMechanics(content: string) {
  const commonTypos = ['accomodate', 'acheive', 'arguement', 'begining', 'calender', 'definately', 'enviroment', 'experiance', 'goverment', 'occured', 'recieve', 'recieved', 'seperate', 'sucessful', 'teh', 'wich'];
  const lower = content.toLowerCase();
  const possibleSpellingIssues = commonTypos.filter((word) => new RegExp(`\\b${word}\\b`, 'i').test(content));
  const grammarSignals: string[] = [];
  const repeated = content.match(/\b([a-z]{2,})\s+\1\b/gi) || [];
  if (repeated.length) grammarSignals.push(`Repeated adjacent word(s): ${[...new Set(repeated.map((item) => item.toLowerCase()))].join(', ')}.`);
  if (/\s+[,.!?;:]/.test(content)) grammarSignals.push('Whitespace before punctuation was found.');
  if (/\bi\s+[a-z]/.test(lower)) grammarSignals.push('A lowercase first-person “i” may need capitalization.');
  return { possibleSpellingIssues, grammarSignals };
}

export const realResumeParser = {
  parseResume(content: string): ParsedResume {
    const normalized = content.replace(/\r\n?/g, '\n').trim();
    const lines = normalized.split('\n');
    const sectionText: ParsedResume['sectionText'] = {
      summary: '', experience: '', projects: '', skills: '', education: '',
      certifications: '', achievements: '', other: '',
    };
    let current: ResumeSectionName = 'other';
    for (const line of lines) {
      const heading = sectionForHeading(line);
      if (heading) {
        current = heading;
        continue;
      }
      if (line.trim()) sectionText[current] += `${line.trim()}\n`;
    }

    const firstLines = lines.map((line) => line.trim()).filter(Boolean).slice(0, 8);
    const email = normalized.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] || '';
    const phone = (normalized.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || [])
      .find((candidate) => {
        const digits = candidate.replace(/\D/g, '').length;
        return digits >= 10 && digits <= 15;
      })?.trim() || '';
    const linkedin = normalized.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[\w/-]+/i)?.[0] || '';
    const github = normalized.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i)?.[0] || '';
    const portfolio = normalized.match(/https?:\/\/[^\s]+/i)?.[0] || '';
    const name = firstLines.find((line) =>
      line.length > 1 && line.length < 60 && !sectionForHeading(line)
        && !/@|https?:|\d{4,}/i.test(line)
    ) || 'Name not detected';
    const location = firstLines.find((line) =>
      /\b(india|jaipur|delhi|mumbai|bangalore|bengaluru|hyderabad|pune|chennai|remote)\b/i.test(line)
    ) || '';

    const sections = Object.fromEntries(
      Object.entries(sectionText).map(([key, value]) => [key, Boolean(value.trim())])
    ) as ParsedResume['sections'];
    const experience = splitEntries(sectionText.experience, 'experience').map((entry) => {
      const [title, ...rest] = entry.split('\n');
      return { title, description: rest.join(' ') || title };
    });
    const projects = splitEntries(sectionText.projects, 'projects');
    const education = splitEntries(sectionText.education, 'education');
    const certifications = sectionText.certifications.split(/\n\s*\n/).map((entry) => entry.trim()).filter((entry) => entry.length > 8);
    const achievements = sectionText.achievements.split(/\n\s*\n/).map((entry) => entry.trim()).filter((entry) => entry.length > 8);
    const longParagraphs = normalized.split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter((paragraph) => (paragraph.match(/[A-Za-z0-9+#.-]+/g) || []).length > 80);
    const dateInconsistencies: string[] = [];
    for (const match of normalized.matchAll(/\b((?:19|20)\d{2})\s*(?:-|–|to)\s*((?:19|20)\d{2})\b/gi)) {
      if (Number(match[2]) < Number(match[1])) dateInconsistencies.push(match[0]);
    }
    const nonEmptyLines = lines.map((line) => line.trim()).filter(Boolean);
    const averageLineLength = nonEmptyLines.length
      ? nonEmptyLines.reduce((sum, line) => sum + line.length, 0) / nonEmptyLines.length
      : 0;
    const words = normalized.match(/[A-Za-z0-9+#.-]+/g) || [];
    const textMechanics = findTextMechanics(normalized);

    return {
      name,
      email,
      phone,
      location,
      linkedin,
      github,
      portfolio: portfolio && portfolio !== linkedin && portfolio !== github ? portfolio : '',
      sections,
      sectionText,
      skills: findSkills(`${sectionText.skills}\n${normalized}`),
      experience,
      projects,
      education,
      certifications,
      achievements,
      longParagraphs,
      dateInconsistencies,
      ...textMechanics,
      wordCount: words.length,
      contentLength: normalized.length,
      lineCount: nonEmptyLines.length,
      averageLineLength,
      hasMetrics: /\b\d+(?:\.\d+)?\s*(?:%|users|customers|requests|hours|days|weeks|months|years|x)\b/i.test(normalized)
        || /\$\s?\d[\d,.]*/.test(normalized),
      repeatedWords: findRepeatedWords(normalized),
      extractedTextQuality: normalized.length >= 250 && nonEmptyLines.length >= 5 ? 'good' : 'limited',
    };
  },

  extractSkills(content: string) {
    return findSkills(content);
  },

  extractSections(content: string) {
    return this.parseResume(content).sections;
  },

  extractExperience(content: string) {
    return this.parseResume(content).experience;
  },

  extractEducation(content: string) {
    return this.parseResume(content).education;
  },
};
