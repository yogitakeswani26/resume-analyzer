import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Briefcase, Check, FileText, Sparkles, Target, Trash2, History, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { Resume } from '../types';
import { Button, EmptyState, Field, Notice, PageHeader, Panel, readUserStorage, userStorageKey, writeUserStorage } from '../components/PageUI';

type Match = { targetRole: string; matchPercentage: number; matchedSkills: string[]; missingSkills: string[]; partiallyMatchedSkills: string[]; requiredSkills: string[]; preferredSkills: string[]; matchedKeywords: string[]; missingKeywords: string[]; keywordCoverage: number; yearsRequired: number | null; educationRequirements: string[]; educationEvidence: string[]; experienceRequirementNote: string; relevantProjects: string[]; recommendations: string[]; disclosure: string };
type Tailored = { tailoredResume: string; changes: string[]; truthNote: string; needsManualReview: boolean };
type SavedMatch = { id: string; title: string; resumeId: string; targetRole: string; jobDescription: string; match: Match; createdAt: string };

export function JobMatcher() {
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumeId, setResumeId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [match, setMatch] = useState<Match | null>(null);
  const [tailored, setTailored] = useState<Tailored | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestRef = useRef(0);
  const [savedMatches, setSavedMatches] = useState<SavedMatch[]>(() => readUserStorage<SavedMatch[]>(user?.id, 'saved-job-matches', []));
  useEffect(() => { apiClient.getResumes(1, 50).then((data) => { const list = data.resumes || []; setResumes(list); if (list[0]) setResumeId(list[0].id); }).catch(() => setError('Could not load your resumes. Check your connection and try again.')).finally(() => setResumesLoading(false)); }, []);

  useEffect(() => {
    setSavedMatches(readUserStorage<SavedMatch[]>(user?.id, 'saved-job-matches', []));
  }, [user?.id]);

  const persistMatches = (next: SavedMatch[]) => {
    setSavedMatches(next);
    writeUserStorage(user?.id, 'saved-job-matches', next);
  };

  const saveMatch = () => {
    if (!match || !jobDescription.trim()) return;
    const title = targetRole.trim() || jobDescription.trim().split(/\n/)[0].slice(0, 70) || 'Saved job';
    const item: SavedMatch = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
      title,
      resumeId,
      targetRole,
      jobDescription,
      match,
      createdAt: new Date().toISOString(),
    };
    persistMatches([item, ...savedMatches].slice(0, 20));
  };

  const loadMatch = (item: SavedMatch) => {
    requestRef.current += 1;
    setLoading(false); setError('');
    setResumeId(item.resumeId);
    setTargetRole(item.targetRole);
    setJobDescription(item.jobDescription);
    setMatch(item.match);
    setTailored(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const run = async (tailor: boolean) => {
    if (!resumeId || !jobDescription.trim()) return;
    const requestId = ++requestRef.current;
    setLoading(true); setError(''); setMatch(null); setTailored(null);
    try {
      const result = await apiClient.compareWithJob(resumeId, jobDescription, targetRole) as Match;
      if (requestId !== requestRef.current) return;
      setMatch(result);
      if (tailor) {
        const draft = await apiClient.tailorResume(resumeId, jobDescription, targetRole) as Tailored;
        if (requestId !== requestRef.current) return;
        setTailored(draft);
        try { localStorage.setItem(userStorageKey(user?.id, 'latest-tailored-resume'), JSON.stringify({ ...draft, resumeId, targetRole, createdAt: new Date().toISOString() })); }
        catch { setError('Draft generated, but this browser could not save a local copy. Copy or download the text now.'); }
      }
    } catch (reason: any) { if (requestId === requestRef.current) setError(reason?.response?.data?.error || 'Could not analyze this job description.'); }
    finally { if (requestId === requestRef.current) setLoading(false); }
  };

  return <>
    <PageHeader eyebrow="Role alignment" title="Job Description Matcher" subtitle="Compare recognized resume evidence with the exact role description, then build a reviewable text-first draft." />
    {error && <Notice tone="error">{error}</Notice>}
    {resumesLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading your resumes…</div></Panel> : !resumes.length && error ? null : !resumes.length ? <Panel><EmptyState icon={FileText} title="Upload a resume first" description="Job matching uses text extracted from one of your saved resumes." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload a resume</Link>} /></Panel> : <>
      <Panel title="Compare your resume with a role" caption="The match is a keyword overlap estimate, not a hiring probability.">
        <div className="form-grid"><Field label="Resume"><select className="select" value={resumeId} onChange={(event) => { requestRef.current += 1; setLoading(false); setError(''); setResumeId(event.target.value); setMatch(null); setTailored(null); }}><option value="">Choose a resume</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}</select></Field><Field label="Target role (optional)"><input className="input" value={targetRole} onChange={(event) => { requestRef.current += 1; setLoading(false); setError(''); setTargetRole(event.target.value); setMatch(null); setTailored(null); }} placeholder="e.g. Backend Engineer" /></Field><Field label="Full job description" className="full" hint="Paste the description from the employer. Do not include confidential recruiter messages."><textarea className="textarea large" maxLength={30000} value={jobDescription} onChange={(event) => { requestRef.current += 1; setLoading(false); setError(''); setJobDescription(event.target.value); setMatch(null); setTailored(null); }} placeholder="Responsibilities, required qualifications, and preferred skills…" /></Field></div>
        <div className="page-actions form-actions"><Button disabled={loading || !jobDescription.trim()} onClick={() => void run(false)}><Target size={15} />{loading ? 'Analyzing…' : 'Analyze match'}</Button><Button variant="secondary" disabled={loading || !jobDescription.trim()} onClick={() => void run(true)}><Sparkles size={15} />Create tailored draft</Button></div>
      </Panel>
      {match && <div className="panel-grid matcher-grid"><Panel title="Match estimate" caption="Skills and keywords found in the supplied text."><div className="matcher-score"><strong>{match.matchPercentage}%</strong><span>text overlap</span></div><div className="match-columns"><div><strong><Check size={14} /> Found in resume</strong><div className="chip-row">{match.matchedSkills.length ? match.matchedSkills.map((term) => <span className="chip green" key={term}>{term}</span>) : <small>Nothing recognized yet.</small>}</div></div><div><strong><Target size={14} /> Not detected</strong><div className="chip-row">{match.missingSkills.length ? match.missingSkills.map((term) => <span className="chip red" key={term}>{term}</span>) : <small>No missing recognized skills.</small>}</div></div></div>{match.partiallyMatchedSkills.length > 0 && <div className="skill-group"><strong>Partial wording match (review manually)</strong><div className="chip-row">{match.partiallyMatchedSkills.map((term) => <span className="chip orange" key={term}>{term}</span>)}</div></div>}<div className="match-columns"><div><strong>Required skills</strong><div className="chip-row">{match.requiredSkills.length ? match.requiredSkills.map((term) => <span className="chip" key={term}>{term}</span>) : <small>No explicit required section detected.</small>}</div></div><div><strong>Preferred skills</strong><div className="chip-row">{match.preferredSkills.length ? match.preferredSkills.map((term) => <span className="chip" key={term}>{term}</span>) : <small>No preferred skills detected.</small>}</div></div></div><p className="panel-caption">Recognized keywords: {match.keywordCoverage}% · {match.yearsRequired ? `${match.yearsRequired}+ years mentioned in the job description` : 'No numeric years requirement detected'}</p>{match.educationRequirements.length > 0 && <div className="skill-group"><strong>Education terms in job description</strong><div className="chip-row">{match.educationRequirements.map((term) => <span className="chip" key={term}>{term}</span>)}</div><small>Your resume education text: {match.educationEvidence.join(' · ') || 'No education entry detected'}</small></div>}<p className="panel-caption">{match.experienceRequirementNote}</p>{match.relevantProjects.length > 0 && <div className="skill-group"><strong>Projects containing matched skills</strong><ul className="plain-list">{match.relevantProjects.map((project, index) => <li key={`${index}-${project}`}>{project}</li>)}</ul></div>}<ul className="plain-list">{match.recommendations.map((tip) => <li key={tip}>{tip}</li>)}</ul><Notice>{match.disclosure}</Notice><Button variant="secondary" onClick={saveMatch}><Save size={14} /> Save this comparison</Button></Panel><Panel title="Missing does not mean unqualified" caption="Only add a skill if you have personally used it and can describe that work."><p className="panel-copy">The comparison cannot assess depth, context, seniority, or whether an employer considers a requirement essential. Use missing terms as prompts to review your real experience.</p><Link className="btn btn-secondary btn-sm" to="/skills">Review skill gaps <ArrowRight size={13} /></Link></Panel></div>}
      {tailored && <Panel title="Tailored resume draft" caption="Only existing resume text is reordered. Review all wording before using it."><div className="builder-preview"><pre>{tailored.tailoredResume}</pre></div><Notice tone="warning">{tailored.truthNote} No missing skill, metric, company, or responsibility was added.</Notice><ul className="plain-list">{tailored.changes.map((change) => <li key={change}>{change}</li>)}</ul><div className="page-actions"><Button variant="secondary" onClick={() => void navigator.clipboard.writeText(tailored.tailoredResume)}>Copy text</Button><Button onClick={() => window.print()}>Print / save as PDF</Button></div></Panel>}
    </>}
    <Panel title="Saved job comparisons" caption="Saved in this browser for this signed-in profile. The full job description and score can be reopened later on this device.">
      {savedMatches.length ? <div className="saved-match-list">{savedMatches.map((item) => <article className="saved-match-row" key={item.id}><span className="saved-match-icon"><History size={16} /></span><button className="saved-match-open" onClick={() => loadMatch(item)}><strong>{item.title}</strong><small>{item.match.matchPercentage}% overlap · {new Date(item.createdAt).toLocaleDateString()} · {resumes.find((resume) => resume.id === item.resumeId)?.fileName || 'Saved resume'}</small></button><button className="icon-button" aria-label={`Delete ${item.title} comparison`} onClick={() => persistMatches(savedMatches.filter((entry) => entry.id !== item.id))}><Trash2 size={14} /></button></article>)}</div> : <p className="panel-caption">After analyzing a job description, save it to keep its match result here.</p>}
      <Notice>Saved comparisons remain in browser storage and are not synced to another device.</Notice>
    </Panel>
    <Panel title="What this matcher checks"><div className="feature-mini-grid"><Mini icon={Briefcase} title="Required and preferred terms" body="Separates explicit required and preferred skills when the description headings are recognizable." /><Mini icon={Target} title="Evidence overlap" body="Counts terms detected in the resume text and shows what was not found." /><Mini icon={FileText} title="Truth-preserving tailoring" body="Reorders existing sections and detected matching skills without adding claims." /></div></Panel>
  </>;
}

function Mini({ icon: Icon, title, body }: { icon: typeof Briefcase; title: string; body: string }) { return <article className="feature-mini"><Icon size={19} /><strong>{title}</strong><p>{body}</p></article>; }
