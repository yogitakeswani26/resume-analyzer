import { useEffect, useMemo, useState } from 'react';
import { Copy, FileText, Loader2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import type { Analysis, Resume } from '../types';
import { Button, EmptyState, Field, Notice, PageHeader, Panel } from '../components/PageUI';

export function CareerWriting() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumeId, setResumeId] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [name, setName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [company, setCompany] = useState('');
  const [reason, setReason] = useState('');
  const [example, setExample] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  const [letter, setLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const skills = analysis?.parsedResume?.skills || [];
  const evidenceOptions = useMemo(() => [
    ...(analysis?.parsedResume?.projects || []),
    ...(analysis?.parsedResume?.experience || []).map((item) => `${item.title}: ${item.description}`),
    ...(analysis?.parsedResume?.sectionText?.summary ? [analysis.parsedResume.sectionText.summary.trim()] : []),
  ].filter(Boolean), [analysis]);

  useEffect(() => {
    apiClient.getResumes(1, 50).then((data) => {
      const list = data.resumes || [];
      setResumes(list);
      if (list[0]) setResumeId(list[0].id);
    }).catch(() => setError('Could not load resumes. Check your connection and try again.')).finally(() => setResumesLoading(false));
  }, []);

  useEffect(() => {
    if (!resumeId) { setAnalysis(null); return; }
    let active = true;
    setLoading(true); setAnalysis(null); setName(''); setSelectedSkills([]); setExample(''); setSummary(''); setLetter(''); setError('');
    apiClient.getAnalysis(resumeId).then((result: Analysis) => {
      if (!active) return;
      setAnalysis(result);
      setName(result.parsedResume?.name === 'Name not detected' ? '' : result.parsedResume?.name || '');
      setSelectedSkills(result.parsedResume?.skills?.slice(0, 4) || []);
      const evidence = result.parsedResume?.projects?.[0]
        || result.parsedResume?.experience?.[0]?.description
        || result.parsedResume?.sectionText?.summary
        || '';
      setExample(evidence);
    }).catch(() => { if (active) { setAnalysis(null); setName(''); setSelectedSkills([]); setExample(''); setSummary(''); setLetter(''); setError('Could not load the selected resume analysis. You can still write a draft, but resume-derived details are unavailable.'); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [resumeId]);

  const toggleSkill = (skill: string) => setSelectedSkills((current) =>
    current.includes(skill) ? current.filter((item) => item !== skill) : [...current, skill].slice(0, 8)
  );

  const createSummary = () => {
    const detail = example.trim();
    const skillText = selectedSkills.length ? selectedSkills.join(', ') : 'skills you can support with examples';
    const roleText = targetRole.trim() ? `pursuing ${targetRole.trim()} opportunities` : 'pursuing early-career opportunities';
    setSummary(`${roleText.charAt(0).toUpperCase()}${roleText.slice(1)}, with resume-listed skills in ${skillText}.${detail ? ` Demonstrated through ${detail.replace(/[.!?]+$/, '')}.` : ''}`);
  };

  const createLetter = () => {
    const salutationName = name.trim() || '[Your name]';
    const roleText = targetRole.trim() || '[Job title]';
    const companyText = company.trim() || '[Company name]';
    const interest = reason.trim() || '[Add a specific, truthful reason you are interested in this role or company]';
    const proof = example.trim() || '[Add a project or experience example you can explain]';
    const skillLine = selectedSkills.length ? ` Skills from my resume that I can discuss include ${selectedSkills.join(', ')}.` : '';
    setLetter(`Dear Hiring Team,\n\nI am applying for the ${roleText} position at ${companyText}. I am interested in this opportunity because ${interest.replace(/[.!?]+$/, '')}.\n\nOne relevant example from my background is ${proof.replace(/[.!?]+$/, '')}.${skillLine} I would be glad to explain my contribution and what I learned from that work.\n\nThank you for considering my application. I would welcome the opportunity to discuss how my experience and interests relate to this role.\n\nSincerely,\n${salutationName}`);
  };

  const copyText = async (text: string) => {
    try { await navigator.clipboard.writeText(text); }
    catch { setError('Clipboard access was denied. Select and copy the text manually.'); }
  };

  return <>
    <PageHeader eyebrow="Evidence-first writing" title="Cover Letter & Summary" subtitle="Create a first draft from your resume text and details you supply. These are templates, not AI-generated claims; edit and verify every sentence." />
    {resumesLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading your resumes…</div></Panel> : !resumes.length && error ? <Panel><Notice tone="error">{error}</Notice></Panel> : !resumes.length ? <Panel><EmptyState icon={FileText} title="Upload a resume first" description="Your detected skills and projects can help you prepare a role-specific summary and cover letter." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} /></Panel> : <>
      <Panel title="Choose the role and evidence"><div className="form-grid"><Field label="Resume"><select className="select" value={resumeId} onChange={(event) => setResumeId(event.target.value)}>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}</select></Field><Field label="Target job title"><input className="input" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} placeholder="e.g. Backend Developer" /></Field><Field label="Your name"><input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name as it should appear" /></Field><Field label="Company"><input className="input" value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company name" /></Field><Field className="full" label="Why are you interested?" hint="Use a reason you can explain. Avoid generic claims about the company."><textarea className="textarea" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={800} placeholder="What about the role, team, product, or work interests you?" /></Field><Field className="full" label="One relevant example from your experience" hint="You can edit the detected text. Include your own contribution, and keep details verifiable."><textarea className="textarea" value={example} onChange={(event) => setExample(event.target.value)} maxLength={2500} placeholder="Paste a project, internship, work example, or a result you can support…" /></Field></div>
        {loading && <div className="loading-state"><Loader2 className="spin" size={16} /> Loading resume details…</div>}
        {skills.length > 0 && <div className="skill-group"><strong>Resume-detected skills · select only those you can explain</strong><div className="writing-skill-options">{skills.map((skill) => <label key={skill}><input type="checkbox" checked={selectedSkills.includes(skill)} onChange={() => toggleSkill(skill)} />{skill}</label>)}</div></div>}
        {evidenceOptions.length > 0 && <Field label="Start from an extracted example"><select className="select" value="" onChange={(event) => { if (event.target.value) setExample(event.target.value); }}><option value="">Choose to replace the example above</option>{evidenceOptions.map((item, index) => <option key={`${index}-${item}`} value={item}>{item.slice(0, 120)}</option>)}</select></Field>}
        {error && <Notice tone="error">{error}</Notice>}
      </Panel>
      <div className="panel-grid two-column-grid"><Panel title="Professional summary draft" caption="Uses your selected skills and example. Check that the wording matches your actual experience."><div className="page-actions"><Button disabled={loading} onClick={createSummary}><Sparkles size={14} /> Create summary</Button>{summary && <Button variant="secondary" onClick={() => void copyText(summary)}><Copy size={14} /> Copy</Button>}</div><Field label="Edit your summary"><textarea className="textarea large writing-output" value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Your summary draft will appear here…" /></Field></Panel><Panel title="Cover letter draft" caption="Role and company names, interest reason, example, and selected skills come from your inputs."><div className="page-actions"><Button disabled={loading} onClick={createLetter}><Sparkles size={14} /> Create cover letter</Button>{letter && <Button variant="secondary" onClick={() => void copyText(letter)}><Copy size={14} /> Copy</Button>}</div><Field label="Edit the letter"><textarea className="textarea large writing-output" value={letter} onChange={(event) => setLetter(event.target.value)} placeholder="Your cover letter draft will appear here…" /></Field></Panel></div>
      <Notice tone="warning">CareerLens does not verify the reason you provide or your ownership of the example. Remove any sentence you cannot support.</Notice>
    </>}
  </>;
}
