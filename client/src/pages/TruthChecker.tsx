import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { Analysis, Resume } from '../types';
import { EmptyState, Field, Notice, PageHeader, Panel, readUserStorage, userStorageKey, writeUserStorage } from '../components/PageUI';

type Claim = { id: string; label: string; claim: string; prompt: string; kind: 'skill' | 'wording' | 'metric' | 'date' | 'contribution' };
type ReviewState = Record<string, { verified: boolean; evidence: string }>;

function containsSkillTerm(text: string, skill: string) {
  const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(^|[^a-z0-9+#])${escaped}(?=$|[^a-z0-9+#])`, 'i').test(text);
}

function buildClaims(analysis: Analysis | null): Claim[] {
  const parsed = analysis?.parsedResume;
  if (!parsed) return [];
  const evidenceText = [parsed.sectionText.experience, parsed.sectionText.projects].join('\n').toLowerCase();
  const fullText = Object.values(parsed.sectionText).join('\n');
  const claims: Claim[] = [];

  for (const skill of parsed.skills) {
    const hasExample = containsSkillTerm(evidenceText, skill);
    claims.push({
      id: `skill-${skill.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      label: hasExample ? 'Skill with a resume example' : 'Skill needs a supporting example',
      claim: skill,
      prompt: hasExample
        ? 'Can you explain a specific project or task where you used it, including what you personally did?'
        : 'Can you name a real project or task that demonstrates this skill, or should you remove/rephrase it?',
      kind: 'skill',
    });
  }

  const strongWords = [...new Set((fullText.match(/\b(?:expert|expertise|proficient|advanced|extensive|mastery|architected|owned|spearheaded|led)\b/gi) || []).map((word) => word.toLowerCase()))];
  for (const word of strongWords) claims.push({
    id: `word-${word}`,
    label: 'Strong or broad wording',
    claim: `The resume uses “${word}”.`,
    prompt: 'Can you describe the exact scope and a concrete example that supports this wording? Would a more specific description be clearer?',
    kind: 'wording',
  });

  const metrics = fullText.match(/\b\d+(?:\.\d+)?\s?(?:%|users?|customers?|requests?|records?|hours?|days?|weeks?|months?|years?|x)\b|\$\s?\d[\d,.]*/gi) || [];
  [...new Set(metrics)].slice(0, 8).forEach((metric, index) => claims.push({
    id: `metric-${index}-${metric.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    label: 'Measurable result',
    claim: metric,
    prompt: 'Can you explain where this number came from, how it was measured, and what your contribution was?',
    kind: 'metric',
  }));

  parsed.dateInconsistencies?.forEach((range, index) => claims.push({
    id: `date-${index}`,
    label: 'Date range to review',
    claim: range,
    prompt: 'Are the start and end dates correct? Check the source record and correct the resume if needed.',
    kind: 'date',
  }));

  parsed.projects.filter((project) => !/\b(i|my contribution|my role|built|created|designed|developed|implemented|maintained|tested|led|contributed)\b/i.test(project))
    .slice(0, 6).forEach((project, index) => claims.push({
      id: `project-${index}`,
      label: 'Project contribution unclear',
      claim: project.slice(0, 240),
      prompt: 'Can you state which features or decisions you personally owned, and distinguish team work from your work?',
      kind: 'contribution',
    }));

  return claims.slice(0, 40);
}

export function TruthChecker() {
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumeId, setResumeId] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [review, setReview] = useState<ReviewState>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.getResumes(1, 50).then((data) => {
      const list = data.resumes || [];
      setResumes(list);
      if (list[0]) setResumeId(list[0].id);
    }).catch(() => setError('Could not load your resumes. Check your connection and try again.')).finally(() => setResumesLoading(false));
  }, []);

  useEffect(() => {
    if (!resumeId) { setAnalysis(null); setReview({}); return; }
    let active = true;
    setLoading(true); setError('');
    setReview(readUserStorage<ReviewState>(user?.id, `truth-review-${resumeId}`, {}));
    apiClient.getAnalysis(resumeId).then((result) => { if (active) setAnalysis(result); })
      .catch(async () => { const refreshed = await apiClient.analyzeResume(resumeId); if (active) setAnalysis(refreshed); })
      .catch((reason: any) => { if (active) { setAnalysis(null); setError(reason?.response?.data?.error || 'Could not load the resume analysis.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [resumeId, user?.id]);

  const claims = useMemo(() => buildClaims(analysis), [analysis]);
  const verifiedCount = claims.filter((claim) => review[claim.id]?.verified).length;
  const updateReview = (id: string, patch: Partial<ReviewState[string]>) => {
    setReview((current) => {
      const existing = current[id] || { verified: false, evidence: '' };
      const next = { ...current, [id]: { ...existing, ...patch } };
      writeUserStorage(user?.id, `truth-review-${resumeId}`, next);
      return next;
    });
  };

  return <>
    <PageHeader eyebrow="Your evidence, your decision" title="Resume Truth Checker" subtitle="Review claims that deserve a second look, then record the evidence you can personally explain. CareerLens cannot determine whether a resume claim is true." />
    {resumesLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading your resumes…</div></Panel> : !resumes.length && error ? <Panel><Notice tone="error">{error}</Notice></Panel> : !resumes.length ? <Panel><EmptyState icon={FileText} title="Upload a resume to review claims" description="The checklist is built from skill, project, date, wording, and outcome signals in extracted text." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} /></Panel> : <>
      <Panel title="Choose a resume"><Field label="Resume"><select className="select" value={resumeId} onChange={(event) => setResumeId(event.target.value)}>{resumes.map((resume) => <option value={resume.id} key={resume.id}>{resume.fileName}</option>)}</select></Field></Panel>
      {loading && <div className="loading-state"><span className="spinner" /> Checking extracted resume details…</div>}
      {error && <Notice tone="error">{error}</Notice>}
      {!loading && analysis && <>
        <div className="analysis-summary-grid"><Panel className="analysis-score-card"><div className="analysis-score-number">{claims.length ? <>{Math.round(verifiedCount / claims.length * 100)}<span>%</span></> : '—'}</div><div><strong>Self-checklist completion</strong><p className="panel-caption">{verifiedCount} of {claims.length} review prompts marked as personally supported.</p></div></Panel><Panel className="analysis-score-card"><ShieldCheck size={27} className="truth-shield" /><div><strong>Review the evidence</strong><p className="panel-caption">A checked item means you say you can support it. It is not independently verified by CareerLens.</p></div></Panel></div>
        <Notice tone="warning">This is a manual credibility checklist, not a lie detector. A skill missing from project text may still be real; add a specific example, revise the wording, or leave it unchecked.</Notice>
        <Panel title="Claims and evidence prompts" caption="Write a short reminder of the example or source you would use to explain each claim. These notes stay in this browser.">
          {claims.length ? <div className="truth-claim-list">{claims.map((claim) => <article className="truth-claim-card" key={claim.id}><div className="truth-claim-head"><span className={`truth-kind ${claim.kind}`}>{claim.label}</span><strong>{claim.claim}</strong></div><p>{claim.prompt}</p><Field label="Evidence you can explain"><textarea className="textarea" rows={2} value={review[claim.id]?.evidence || ''} onChange={(event) => updateReview(claim.id, { evidence: event.target.value })} placeholder="Project, task, measurement source, or correction…" /></Field><label className="truth-verify"><input type="checkbox" checked={Boolean(review[claim.id]?.verified)} onChange={(event) => updateReview(claim.id, { verified: event.target.checked })} /><Check size={14} /> I can explain this accurately</label></article>)}</div> : <EmptyState icon={Check} title="No review prompts detected" description="The text scan found no skills, strong wording, measurable outcomes, date warnings, or unclear project contributions to flag. Read through the resume manually before using it." />}
        </Panel>
        <Panel title="How this works"><div className="feature-mini-grid"><article className="feature-mini"><AlertTriangle size={19} /><strong>Signals, not verdicts</strong><p>Checks for wording, numbers, skill evidence references, project contributions, and parsed date warnings.</p></article><article className="feature-mini"><ShieldCheck size={19} /><strong>You verify every claim</strong><p>Only you can confirm your responsibilities, proficiency, dates, and results.</p></article><article className="feature-mini"><FileText size={19} /><strong>Local checklist notes</strong><p>Evidence notes and checked states stay in this browser under your signed-in profile.</p></article></div></Panel>
      </>}
    </>}
  </>;
}
