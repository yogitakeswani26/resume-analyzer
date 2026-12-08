import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Download, FileText, Loader2, MessageSquare, Sparkles, Target } from 'lucide-react';
import { apiClient } from '../services/api';
import type { Analysis, Resume } from '../types';
import { Button, EmptyState, Notice, PageHeader, Panel } from '../components/PageUI';

type MatchResult = { matchPercentage: number; matchedSkills: string[]; missingSkills: string[]; recommendations: string[]; disclosure: string };
type TailoredResult = { tailoredResume: string; truthNote: string; changes: string[] };

export function Analyze() {
  const { resumeId = '' } = useParams();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [tailored, setTailored] = useState<TailoredResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    if (!resumeId) return;
    const requestId = ++requestRef.current;
    setLoading(true); setError('');
    try {
      const [metadata, result] = await Promise.all([apiClient.getResume(resumeId), apiClient.getAnalysis(resumeId).catch(() => apiClient.analyzeResume(resumeId))]);
      if (requestId !== requestRef.current) return;
      setResume(metadata); setAnalysis(result);
    } catch (reason: any) { if (requestId === requestRef.current) setError(reason?.response?.data?.error || 'Could not load this resume analysis.'); }
    finally { if (requestId === requestRef.current) setLoading(false); }
  }, [resumeId]);
  useEffect(() => { void load(); return () => { requestRef.current += 1; }; }, [load]);

  const refreshAnalysis = async () => {
    const requestId = ++requestRef.current;
    setRefreshing(true); setBusy(false); setRefreshMessage(''); setError('');
    setMatch(null); setTailored(null);
    try {
      const updated = await apiClient.analyzeResume(resumeId, jobDescription.trim() || undefined);
      if (requestId !== requestRef.current) return;
      setAnalysis(updated);
      setRefreshMessage('Analysis rerun from the stored resume text using the current scoring rules.');
    } catch (reason: any) {
      if (requestId === requestRef.current) {
        setError(reason?.response?.data?.error || 'Could not rerun this resume analysis.');
        setRefreshMessage('');
      }
    } finally { if (requestId === requestRef.current) setRefreshing(false); }
  };

  const compare = async (withTailoring: boolean) => {
    if (!jobDescription.trim()) return;
    const requestId = ++requestRef.current;
    setBusy(true); setRefreshing(false); setRefreshMessage(''); setError('');
    try {
      const result = await apiClient.compareWithJob(resumeId, jobDescription, targetRole) as MatchResult;
      if (requestId !== requestRef.current) return;
      setMatch(result);
      if (withTailoring) {
        const draft = await apiClient.tailorResume(resumeId, jobDescription, targetRole) as TailoredResult;
        if (requestId === requestRef.current) setTailored(draft);
      }
    } catch (reason: any) { if (requestId === requestRef.current) setError(reason?.response?.data?.error || 'Could not compare this resume with the job description.'); }
    finally { if (requestId === requestRef.current) setBusy(false); }
  };

  if (loading) return <div className="loading-state"><span className="spinner" /> Loading your analysis…</div>;
  if (!analysis) return <EmptyState icon={AlertCircle} title="Analysis unavailable" description={error || 'Could not load this resume analysis.'} action={<Link className="btn btn-primary btn-sm" to="/resumes">Back to resumes</Link>} />;

  return <>
    <PageHeader eyebrow={resume?.fileName || 'Resume analysis'} title="Resume Analysis" subtitle="Review what was detected, where to improve, and how the score is calculated." actions={<><Button variant="secondary" disabled={refreshing || busy} onClick={() => void refreshAnalysis()}>{refreshing ? <Loader2 className="spin" size={15} /> : <Sparkles size={15} />} Re-run analysis</Button><Button variant="secondary" onClick={() => window.print()}><Download size={15} /> Print report</Button><Link className="btn btn-primary" to="/builder"><FileText size={15} /> Open builder</Link></>} />
    {refreshMessage && <Notice tone="success">{refreshMessage}</Notice>}
    <div className="analysis-summary-grid"><Panel className="analysis-score-card"><div className="analysis-score-number">{analysis.overallScore}<span>/100</span></div><div><strong>Resume readiness estimate</strong><p className="panel-caption">{analysis.scoreDisclosure || 'Text-based estimate, not a score from an employer ATS.'}</p></div></Panel><Panel className="analysis-score-card"><div className="analysis-score-number secondary-score">{analysis.atsScore}<span>/100</span></div><div><strong>ATS text-readiness estimate</strong><p className="panel-caption">This checks extracted text and common formatting signals only.</p></div></Panel></div>
    <div className="analysis-layout"><div className="analysis-main-column">
      <Panel title="Score breakdown" caption="Each category has a fixed maximum; totals add to 100 points.">{analysis.categories?.length ? <div className="score-breakdown-grid">{analysis.categories.map((item) => <article className="score-breakdown-card" key={item.key}><div className="score-breakdown-top"><span>{item.label}</span><strong>{item.score}<small>/{item.maxScore}</small></strong></div><div className="progress-track"><span style={{ width: `${item.maxScore ? item.score / item.maxScore * 100 : 0}%` }} /></div><p>{item.feedback}</p>{item.tips.map((tip) => <div className="tip-row" key={tip}><Sparkles size={13} />{tip}</div>)}</article>)}</div> : <EmptyState title="No category detail" description="This saved analysis predates the current score breakdown. Select Re-run analysis above to generate current section scores." />}</Panel>
      {!!analysis.sectionReviews?.length && <Panel title="Section-by-section review" caption="The analyzer only reports what it could recognize in the extracted text."><div className="review-list">{analysis.sectionReviews.map((item) => <article className="review-item" key={item.key}><div><strong>{item.label}</strong><span className={`status-pill ${item.status}`}>{item.status === 'strong' ? 'Detected' : item.status === 'missing' ? 'Missing' : 'Review'}</span></div><p>{item.feedback}</p>{item.tips.map((tip) => <small key={tip}>{tip}</small>)}</article>)}</div></Panel>}
      <Panel title="Match to a specific job" caption="Paste the actual job description to see overlaps and gaps. Missing qualifications are never inserted into a resume draft."><div className="form-grid"><div className="field"><label htmlFor="target-role">Target role (optional)</label><input id="target-role" className="input" value={targetRole} onChange={(event) => { requestRef.current += 1; setBusy(false); setRefreshing(false); setTargetRole(event.target.value); setMatch(null); setTailored(null); }} placeholder="e.g. Backend Developer" /></div><div className="field full"><label htmlFor="job-description">Job description</label><textarea id="job-description" className="textarea" value={jobDescription} onChange={(event) => { requestRef.current += 1; setBusy(false); setRefreshing(false); setJobDescription(event.target.value); setMatch(null); setTailored(null); }} placeholder="Paste the job description here…" /></div></div><div className="page-actions form-actions"><Button disabled={busy || refreshing || !jobDescription.trim()} onClick={() => void compare(false)}>{busy ? <Loader2 className="spin" size={15} /> : <Target size={15} />} Compare resume</Button><Button variant="secondary" disabled={busy || refreshing || !jobDescription.trim()} onClick={() => void compare(true)}>Create tailored draft</Button></div>{error && <Notice tone="error">{error}</Notice>}{match && <div className="job-match-result"><div className="match-score"><strong>{match.matchPercentage}%</strong><span>keyword overlap estimate</span></div><div><strong>Found in resume</strong><div className="chip-row">{match.matchedSkills.length ? match.matchedSkills.map((skill) => <span className="chip green" key={skill}>{skill}</span>) : <span className="panel-caption">No recognized matching skills detected.</span>}</div><strong className="block-gap">Not detected</strong><div className="chip-row">{match.missingSkills.length ? match.missingSkills.map((skill) => <span className="chip red" key={skill}>{skill}</span>) : <span className="panel-caption">No job skills were identified as missing.</span>}</div><ul className="plain-list">{match.recommendations.map((tip) => <li key={tip}>{tip}</li>)}</ul><p className="panel-caption">{match.disclosure}</p></div></div>}{tailored && <div className="tailored-result"><div className="panel-title-row"><strong>Tailored text draft</strong><Button variant="quiet" className="btn-sm" onClick={() => { void navigator.clipboard.writeText(tailored.tailoredResume); }}>Copy draft</Button></div><textarea className="textarea large tailored-text" readOnly value={tailored.tailoredResume} /><Notice tone="warning">{tailored.truthNote} This version only reorganizes information extracted from your uploaded resume.</Notice>{tailored.changes.map((change) => <p className="panel-caption" key={change}>• {change}</p>)}</div>}</Panel>
    </div><aside className="analysis-side-column"><Panel title="Key skills detected" caption="Keyword presence is not evidence of proficiency."><div className="chip-row">{analysis.parsedResume?.skills?.length ? analysis.parsedResume.skills.map((skill) => <span className="chip" key={skill}>{skill}</span>) : <span className="panel-caption">No recognized skills detected in the extracted text.</span>}</div></Panel><Panel title="Extracted text checks"><div className="check-list"><CheckRow label="Recognized contact email" passed={Boolean(analysis.parsedResume?.email)} /><CheckRow label="Experience section found" passed={Boolean(analysis.parsedResume?.sections?.experience)} /><CheckRow label="Education section found" passed={Boolean(analysis.parsedResume?.sections?.education)} /><CheckRow label="Project section found" passed={Boolean(analysis.parsedResume?.sections?.projects)} /><CheckRow label="No long paragraph signal" passed={!analysis.parsedResume?.longParagraphs?.length} /><CheckRow label="No reversed year range detected" passed={!analysis.parsedResume?.dateInconsistencies?.length} /></div>{(analysis.parsedResume?.possibleSpellingIssues?.length || analysis.parsedResume?.grammarSignals?.length) ? <div className="analysis-mechanics"><strong>Potential writing checks</strong>{analysis.parsedResume?.possibleSpellingIssues?.length ? <p>Possible typos from a small common-word list: {analysis.parsedResume.possibleSpellingIssues.join(', ')}.</p> : null}{analysis.parsedResume?.grammarSignals?.length ? <p>{analysis.parsedResume.grammarSignals.join(' ')}</p> : null}<small>These heuristics are not a full grammar or spelling checker. Review the original wording.</small></div> : <p className="panel-caption">No common typo or basic mechanics signals were found. This is not a full grammar check.</p>}<p className="panel-caption">Layout, columns, and image-embedded text cannot be verified by this text-only scan.</p></Panel><Panel title="Next steps"><div className="next-steps-list"><Link to="/improver"><Sparkles size={16} /> Improve a bullet <ArrowRight size={14} /></Link><Link to="/truth-check"><Target size={16} /> Review claim evidence <ArrowRight size={14} /></Link><Link to="/interviews"><MessageSquare size={16} /> Practice interview questions <ArrowRight size={14} /></Link><Link to="/builder"><FileText size={16} /> Open resume builder <ArrowRight size={14} /></Link></div></Panel></aside></div>
  </>;
}

function CheckRow({ label, passed }: { label: string; passed: boolean }) { return <div className="check-row"><span className={passed ? 'check-good' : 'check-missing'}>{passed ? <Check size={13} /> : <AlertCircle size={13} />}</span>{label}</div>; }
