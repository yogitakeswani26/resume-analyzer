import { errors } from '../utils/errors';
import { realResumeParser } from './realResumeParser';

function cleanList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 20);
  if (typeof value === 'string') return value.split(/[\n,;]/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
  return [];
}

export const projectAnalysisService = {
  analyze(input: Record<string, unknown>) {
    const name = typeof input.name === 'string' ? input.name.trim().slice(0, 120) : '';
    const description = typeof input.description === 'string' ? input.description.trim().slice(0, 5000) : '';
    const contribution = typeof input.contribution === 'string' ? input.contribution.trim().slice(0, 2000) : '';
    const technologies = cleanList(input.technologies);
    const features = cleanList(input.features);
    const githubUrl = typeof input.githubUrl === 'string' ? input.githubUrl.trim() : '';
    const demoUrl = typeof input.demoUrl === 'string' ? input.demoUrl.trim() : '';
    if (!name || !description) throw errors.badRequest('Project name and description are required', 'PROJECT_REQUIRED');

    const mentionedSkills = realResumeParser.extractSkills(`${description}\n${technologies.join(' ')}`);
    const listedSkills = realResumeParser.extractSkills(technologies.join(' '));
    const inconsistentTechnologies = listedSkills.filter((skill) => !description.toLowerCase().includes(skill.toLowerCase()));
    const score = Math.min(100,
      (description.length >= 100 ? 25 : 12)
      + (technologies.length ? 20 : 0)
      + (features.length ? 15 : 0)
      + (contribution.length >= 30 ? 25 : contribution.length ? 12 : 0)
      + (githubUrl || demoUrl ? 10 : 0)
      + (mentionedSkills.length ? 5 : 0)
    );
    const missing = [
      ...(!contribution ? ['Describe exactly which parts you implemented.'] : []),
      ...(!features.length ? ['List the features that are actually complete.'] : []),
      ...(!technologies.length ? ['List technologies you personally used and can explain.'] : []),
      ...(!githubUrl ? ['Add a GitHub URL if the repository is public and ready to share.'] : []),
      ...(!demoUrl ? ['Add a live demo URL if one exists.'] : []),
    ];
    const suppliedFeatures = features.length ? features.join('; ') : '[add the features you completed]';
    const suppliedTechnologies = technologies.length ? technologies.join(', ') : '[add verified technologies]';
    const suppliedContribution = contribution || '[describe your own contribution]';
    const explanation30Seconds = `${name} is a project that ${description.replace(/[.!?]+$/, '')}. It uses ${suppliedTechnologies}. I contributed ${suppliedContribution}. Its main features include ${suppliedFeatures}.`;
    const questions = [
      `Explain the main user problem ${name} addresses, using only what you implemented.`,
      ...technologies.slice(0, 4).map((technology) => `Where did you use ${technology}, and what alternatives did you consider?`),
      'Describe one bug or trade-off you personally handled and how you verified the result.',
      'What would you improve next, and what evidence would tell you the change worked?',
    ];
    const claimsToVerify = [];
    if (/expert|architected|scaled|production[- ]ready|millions|enterprise/i.test(`${description} ${contribution}`)) {
      claimsToVerify.push('Some wording implies advanced scale or ownership. Be ready to support each claim with concrete evidence.');
    }
    if (!contribution) claimsToVerify.push('Your individual contribution is missing, so the project alone does not show what you personally built.');

    return {
      projectName: name,
      score,
      mentionedSkills,
      inconsistencies: inconsistentTechnologies.map((skill) => `${skill} is listed in the stack but was not found in the project description; verify where it is used.`),
      documentationSuggestions: ['README overview', 'Setup instructions', 'Environment variable example without secrets', 'Feature list', 'Screenshots or demo', 'Known limitations'],
      improvements: missing,
      explanation30Seconds,
      explanation2Minutes: `${explanation30Seconds}\n\nBe ready to explain the architecture, one decision, one challenge, and what you would change next. Add those details only when they reflect your real work.`,
      questions,
      claimsToVerify,
      urlsChecked: false,
      disclosure: 'Analysis uses only the details entered here. GitHub and demo URLs were not fetched or inspected.',
    };
  },
};
