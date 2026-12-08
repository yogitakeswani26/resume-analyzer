import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, FileText, History, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { Analysis, Resume } from '../types';
import { Button, EmptyState, Field, Notice, PageHeader, Panel, readUserStorage, userStorageKey, writeUserStorage } from '../components/PageUI';

const starter = 'YOUR NAME\nEmail | Phone | LinkedIn | Portfolio\n\nPROFESSIONAL SUMMARY\nWrite a concise summary using only accurate information from your experience.\n\nSKILLS\nAdd only skills you can explain with a real example.\n\nEXPERIENCE\nRole | Organization | Dates\n• Describe your contribution and a result you can verify.\n\nPROJECTS\nProject | Technologies\n• Explain the problem, your work, and a result you can support.\n\nEDUCATION\nDegree | Institution | Dates';
const templates = ['Modern Professional', 'Minimal ATS', 'Software Developer', 'Fresher Resume', 'Backend Developer', 'Full Stack Developer'];
const sections = ['PROFESSIONAL SUMMARY', 'TECHNICAL SKILLS', 'EXPERIENCE', 'INTERNSHIPS', 'PROJECTS', 'EDUCATION', 'CERTIFICATIONS', 'ACHIEVEMENTS', 'SOCIAL LINKS'];

type ResumeVersion = { id: string; name: string; text: string; template: string; resumeId: string; savedAt: string };
type VersionComparison = {
  previous: { overallScore: number; skills: string[]; projectCount: number; summaryWordCount: number; keywordCoverage: number | null };
  current: { overallScore: number; skills: string[]; projectCount: number; summaryWordCount: number; keywordCoverage: number | null };
  changes: { addedSkills: string[]; removedSkills: string[]; projectCountDelta: number; summaryWordCountDelta: number; scoreDelta: number; keywordCoverageDelta: number | null };
  disclosure: string;
};

function diffLines(before: string, after: string) {
  const oldLines = before.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const newLines = after.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const difference = (source: string[], other: string[]) => {
    const remaining = other.reduce((result, line) => result.set(line, (result.get(line) || 0) + 1), new Map<string, number>());
    return source.filter((line) => {
      const count = remaining.get(line) || 0;
      if (!count) return true;
      remaining.set(line, count - 1);
      return false;
    });
  };
  return {
    added: difference(newLines, oldLines),
    removed: difference(oldLines, newLines),
  };
}

function PreviewResume({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const name = lines.shift() || 'Your name';
  let contact = '';
  if (lines[0] && /@|https?:|linkedin|github|\+?\d[\d\s().-]{7,}\d/i.test(lines[0])) contact = lines.shift() || '';
  const groups: Array<{ title: string; lines: string[] }> = [];
  const headingPattern = /^(professional\s+)?(summary|profile|objective|about\s+me|technical\s+skills|skills|technologies|experience|work\s+experience|internships?|projects?|education|certifications?|achievements?|awards|social\s+links|additional\s+information)$/i;
  let current: { title: string; lines: string[] } | null = null;
  for (const line of lines) {
    const candidate = line.replace(/[:：]+$/, '').trim();
    const isHeading = headingPattern.test(candidate)
      || (candidate.length <= 42 && /[A-Z]/.test(candidate) && candidate === candidate.toUpperCase() && !/[.!?]/.test(candidate));
    if (isHeading) {
      current = { title: candidate, lines: [] };
      groups.push(current);
    } else {
      if (!current) { current = { title: 'Resume details', lines: [] }; groups.push(current); }
      current.lines.push(line);
    }
  }
  return <article className="resume-sheet"><header className="resume-sheet-header"><h1>{name}</h1>{contact && <p>{contact}</p>}</header>{groups.map((group, index) => <section className="resume-sheet-section" key={`${group.title}-${index}`}><h2>{group.title}</h2>{group.lines.map((line, lineIndex) => <p key={`${lineIndex}-${line}`}>{line}</p>)}</section>)}</article>;
}

export function ResumeBuilder() {
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [draft, setDraft] = useState(starter);
  const [template, setTemplate] = useState(templates[0]);
  const [onePage, setOnePage] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [versions, setVersions] = useState<ResumeVersion[]>(() => readUserStorage<ResumeVersion[]>(user?.id, 'resume-versions', []));
  const [versionName, setVersionName] = useState('Backend Developer');
  const [compareVersionId, setCompareVersionId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [comparison, setComparison] = useState<VersionComparison | null>(null);
  const [compareError, setCompareError] = useState('');
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    apiClient.getResumes(1, 50).then((data) => {
      const list = data.resumes || [];
      setResumes(list);
      const savedDraft = readUserStorage<{ text?: string; template?: string; onePage?: boolean; resumeId?: string } | null>(user?.id, 'resume-builder', null);
      if (savedDraft?.text) {
        setDraft(savedDraft.text);
        setTemplate(savedDraft.template || templates[0]);
        setOnePage(Boolean(savedDraft.onePage));
        setResumeId(savedDraft.resumeId || list[0]?.id || '');
      } else if (list[0]) setResumeId(list[0].id);
      setVersions(readUserStorage<ResumeVersion[]>(user?.id, 'resume-versions', []));
    }).catch(() => setMessage('Could not load saved resumes.'));
  }, [user?.id]);

  useEffect(() => {
    if (!resumeId) { setAnalysis(null); return; }
    let active = true;
    apiClient.getAnalysis(resumeId).then((result: Analysis) => {
      if (!active) return;
      setAnalysis(result);
      if (!readUserStorage<{ text?: string } | null>(user?.id, 'resume-builder', null)?.text) {
        const parsed = result.parsedResume;
        const sectionsText = parsed?.sectionText;
        if (sectionsText) {
          const name = parsed?.name && parsed.name !== 'Name not detected' ? parsed.name : 'YOUR NAME';
          const contact = [parsed?.email, parsed?.phone, parsed?.location, parsed?.linkedin, parsed?.github, parsed?.portfolio].filter(Boolean).join(' | ');
          const generated = [`${name}\n${contact}`, sectionsText.summary && `PROFESSIONAL SUMMARY\n${sectionsText.summary.trim()}`, sectionsText.skills && `SKILLS\n${sectionsText.skills.trim()}`, sectionsText.experience && `EXPERIENCE\n${sectionsText.experience.trim()}`, sectionsText.projects && `PROJECTS\n${sectionsText.projects.trim()}`, sectionsText.education && `EDUCATION\n${sectionsText.education.trim()}`, sectionsText.certifications && `CERTIFICATIONS\n${sectionsText.certifications.trim()}`, sectionsText.achievements && `ACHIEVEMENTS\n${sectionsText.achievements.trim()}`].filter(Boolean).join('\n\n');
          if (generated.trim()) setDraft(generated);
        }
      }
    }).catch(() => { if (active) { setAnalysis(null); setMessage('Could not load the selected resume analysis. You can still edit a draft manually.'); } });
    return () => { active = false; };
  }, [resumeId, user?.id]);

  const wordCount = useMemo(() => draft.trim().split(/\s+/).filter(Boolean).length, [draft]);
  const selectedVersion = versions.find((version) => version.id === compareVersionId);
  const textualDiff = selectedVersion ? diffLines(selectedVersion.text, draft) : null;
  const updateVersions = (next: ResumeVersion[]) => {
    setVersions(next);
    writeUserStorage(user?.id, 'resume-versions', next);
  };

  const saveDraft = () => {
    localStorage.setItem(userStorageKey(user?.id, 'resume-builder'), JSON.stringify({ text: draft, template, onePage, resumeId, savedAt: new Date().toISOString() }));
    setSaved(true); setMessage('Working draft saved in this browser.'); window.setTimeout(() => setSaved(false), 2200);
  };
  const saveVersion = () => {
    const name = versionName.trim();
    if (!name || !draft.trim()) { setMessage('Enter a version name and add resume text first.'); return; }
    const version: ResumeVersion = { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`, name: name.slice(0, 80), text: draft, template, resumeId, savedAt: new Date().toISOString() };
    updateVersions([version, ...versions].slice(0, 30));
    setCompareVersionId(version.id);
    setMessage(`Version “${version.name}” saved. You can compare the current editor with it.`);
  };
  const restoreVersion = (version: ResumeVersion) => {
    setDraft(version.text); setTemplate(version.template); setResumeId(version.resumeId); setComparison(null);
    setMessage(`Restored “${version.name}” into the editor. Save a new version to keep this change.`);
  };
  const compareVersions = async () => {
    if (!selectedVersion) return;
    if (jobDescription.trim() && jobDescription.trim().length < 50) { setCompareError('Paste at least 50 characters of a job description, or leave it blank.'); return; }
    setComparing(true); setCompareError('');
    try { setComparison(await apiClient.compareResumeVersions(selectedVersion.text, draft, jobDescription.trim()) as VersionComparison); }
    catch (reason: any) { setCompareError(reason?.response?.data?.error || 'Could not compare these versions.'); }
    finally { setComparing(false); }
  };
  const addSection = (section: string) => setDraft((current) => `${current.trim()}\n\n${section}\nAdd accurate details here.`);
  const downloadTxt = () => {
    const blob = new Blob([draft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'careerlens-resume-draft.txt'; anchor.click(); URL.revokeObjectURL(url);
  };

  return <>
    <PageHeader eyebrow="Build and format" title="Resume Builder" subtitle="Create a draft from scratch or edit extracted details. Save named versions, compare changes, then print a selectable-text PDF." actions={<><Button variant="secondary" onClick={saveDraft}><Save size={15} />{saved ? 'Saved' : 'Save draft'}</Button><Button onClick={() => window.print()}><ArrowDownToLine size={15} /> Print / PDF</Button></>} />
    <Notice tone="warning">A clean template does not guarantee ATS acceptance. Verify every section and claim; the builder does not add unverified facts.</Notice>
    <div className="builder-layout"><Panel title="Customize your draft" caption="Drafts and versions stay in this browser for this signed-in profile.">
      <div className="form-grid"><Field label="Start from a saved resume"><select className="select" value={resumeId} onChange={(event) => setResumeId(event.target.value)}><option value="">Blank template</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}</select></Field><Field label="Visual template"><select className="select" value={template} onChange={(event) => setTemplate(event.target.value)}>{templates.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field className="full" label="Add a section"><div className="section-add-row"><select id="add-resume-section" className="select" defaultValue={sections[0]}>{sections.map((item) => <option key={item}>{item}</option>)}</select><Button variant="secondary" onClick={() => { const select = document.getElementById('add-resume-section') as HTMLSelectElement | null; if (select) addSection(select.value); }}><Plus size={14} /> Add section</Button></div></Field>
        <Field className="full" label="Resume text" hint={`${wordCount} words · edit headings and order directly; use simple text and bullets`}><textarea className="textarea builder-editor" maxLength={100000} value={draft} spellCheck onChange={(event) => { setDraft(event.target.value); setComparison(null); }} /></Field>
      </div>
      <label className="toggle-row"><input type="checkbox" checked={onePage} onChange={(event) => setOnePage(event.target.checked)} /> Compact spacing (may still span multiple pages)</label>
      <div className="page-actions form-actions"><Button variant="secondary" onClick={downloadTxt}><FileText size={15} /> Download TXT</Button><Button onClick={saveDraft}><Save size={15} /> Save draft</Button></div>
      <div className="form-grid version-save-grid"><Field label="Version name"><input className="input" value={versionName} onChange={(event) => setVersionName(event.target.value)} maxLength={80} placeholder="e.g. Backend Developer" /></Field><div className="field"><label>&nbsp;</label><Button variant="secondary" onClick={saveVersion}><History size={15} /> Save as new version</Button></div></div>
      {message && <p className="panel-caption">{message}</p>}{analysis && <p className="panel-caption"><Sparkles size={13} /> Loaded detected contact and sections from {resumes.find((resume) => resume.id === resumeId)?.fileName}.</p>}
    </Panel>
    <Panel title="Live resume preview" caption="Section headings and text remain selectable in print and PDF output. Review page breaks after printing."><div className={`builder-preview template-${template.toLowerCase().replace(/\s+/g, '-')} ${onePage ? 'one-page' : ''}`}><PreviewResume text={draft} /></div><small className="field-hint">Template styles use a text-first reading order; content order follows your editor.</small></Panel></div>
    <div className="panel-grid two-column-grid">
      <Panel title="Resume version history" caption={`${versions.length} of 30 versions saved locally.`}>
        {versions.length ? <div className="saved-match-list">{versions.map((version) => <article className="saved-match-row" key={version.id}><span className="saved-match-icon"><History size={16} /></span><div className="saved-match-open"><strong>{version.name}</strong><small>{new Date(version.savedAt).toLocaleString()} · {version.template} · {version.text.trim().split(/\s+/).filter(Boolean).length} words</small><div className="saved-version-actions"><button className="text-link" onClick={() => restoreVersion(version)}>Restore</button><button className="text-link" onClick={() => { setCompareVersionId(version.id); setComparison(null); }}>Compare</button></div></div><button className="icon-button" aria-label={`Delete ${version.name}`} onClick={() => { updateVersions(versions.filter((item) => item.id !== version.id)); if (compareVersionId === version.id) { setCompareVersionId(''); setComparison(null); } }}><Trash2 size={14} /></button></article>)}</div> : <EmptyState icon={History} title="No saved versions" description="Save the current editor under a role-specific name to start a version history." />}
        <Notice>Version history is stored locally in this browser; it is not available across devices.</Notice>
      </Panel>
      <Panel title="Compare versions" caption="Compare a saved version with the text currently in the editor. Optional job keywords give a role-specific coverage comparison.">
        {versions.length ? <><Field label="Saved version to compare"><select className="select" value={compareVersionId} onChange={(event) => { setCompareVersionId(event.target.value); setComparison(null); }}><option value="">Choose a version</option>{versions.map((version) => <option value={version.id} key={version.id}>{version.name} · {new Date(version.savedAt).toLocaleDateString()}</option>)}</select></Field><Field label="Optional job description" hint="Leave blank to compare general text signals. If supplied, use at least 50 characters."><textarea className="textarea" value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="Paste the role description to compare keyword coverage…" /></Field><Button disabled={!selectedVersion || comparing} onClick={() => void compareVersions()}>{comparing ? 'Comparing…' : 'Compare saved version'}</Button>{compareError && <Notice tone="error">{compareError}</Notice>}{textualDiff && comparison && <>
          <div className="metric-grid version-metrics"><div className="panel application-count"><strong>{comparison.previous.overallScore}</strong><span>Saved score</span></div><div className="panel application-count"><strong>{comparison.current.overallScore}</strong><span>Current score ({comparison.changes.scoreDelta >= 0 ? '+' : ''}{comparison.changes.scoreDelta})</span></div><div className="panel application-count"><strong>{comparison.current.projectCount}</strong><span>Projects ({comparison.changes.projectCountDelta >= 0 ? '+' : ''}{comparison.changes.projectCountDelta})</span></div><div className="panel application-count"><strong>{comparison.current.keywordCoverage === null ? '—' : `${comparison.current.keywordCoverage}%`}</strong><span>Job keyword coverage</span></div></div>
          <div className="version-compare-grid"><div><strong>Added skills</strong><div className="chip-row">{comparison.changes.addedSkills.length ? comparison.changes.addedSkills.map((skill) => <span className="chip green" key={skill}>{skill}</span>) : <small>None detected</small>}</div><strong className="block-gap">Added lines</strong><ul className="plain-list">{textualDiff.added.length ? textualDiff.added.slice(0, 8).map((line, index) => <li className="diff-added" key={`${index}-${line}`}>+ {line}</li>) : <li>No new lines</li>}</ul></div><div><strong>Removed skills</strong><div className="chip-row">{comparison.changes.removedSkills.length ? comparison.changes.removedSkills.map((skill) => <span className="chip red" key={skill}>{skill}</span>) : <small>None detected</small>}</div><strong className="block-gap">Removed lines</strong><ul className="plain-list">{textualDiff.removed.length ? textualDiff.removed.slice(0, 8).map((line, index) => <li className="diff-removed" key={`${index}-${line}`}>− {line}</li>) : <li>No removed lines</li>}</ul></div></div>
          <Notice>{comparison.disclosure}</Notice>
        </>}</> : <p className="panel-caption">Save two named versions over time, then choose one here to compare.</p>}
      </Panel>
    </div>
    {!resumes.length && <Panel><EmptyState icon={FileText} title="Build from scratch or upload a resume" description="Start from the blank draft above, or upload a resume to prefill detected sections." action={<Link className="btn btn-secondary btn-sm" to="/resumes">Upload resume</Link>} /></Panel>}
  </>;
}
