import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowRight, BookOpen, Check, HelpCircle, ExternalLink, Link2, Lightbulb, Plus, ShieldCheck, Trash2, Search, CalendarDays, LayoutGrid, List } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import { Button, EmptyState, Field, Notice, PageHeader, Panel, clearUserStorage, readUserStorage, userStorageKey, writeUserStorage } from '../components/PageUI';
import { getThemePreference, setThemePreference, subscribeToThemePreference, type ThemePreference } from '../lib/theme';

type ProjectReport = { projectName: string; score: number; mentionedSkills: string[]; inconsistencies: string[]; documentationSuggestions: string[]; improvements: string[]; explanation30Seconds: string; explanation2Minutes: string; questions: string[]; claimsToVerify: string[]; urlsChecked: boolean; disclosure: string };

export function ProjectAnalyzer() {
  const [form, setForm] = useState({ name: '', description: '', contribution: '', technologies: '', features: '', githubUrl: '', demoUrl: '' });
  const [report, setReport] = useState<ProjectReport | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const analyze = async () => {
    setBusy(true); setError('');
    try { setReport(await apiClient.analyzeProject({ ...form, technologies: form.technologies.split(/[,\n]/).map((item) => item.trim()).filter(Boolean), features: form.features.split(/[,\n]/).map((item) => item.trim()).filter(Boolean) }) as ProjectReport); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not review this project.'); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeader eyebrow="Project proof" title="Project Reality Check" subtitle="Turn your own project details into an interview explanation and check for claims that need evidence." />
    <Panel title="Describe your project" caption="The tool uses only details entered here. Repository and demo links are displayed but never fetched.">
      <div className="form-grid"><Field label="Project name"><input className="input" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Expense Tracker" /></Field><Field label="Technologies you personally used"><input className="input" value={form.technologies} onChange={(event) => update('technologies', event.target.value)} placeholder="React, TypeScript, Express" /></Field><Field className="full" label="What does the project do?"><textarea className="textarea" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Describe the problem and how the project works…" /></Field><Field className="full" label="Your contribution"><textarea className="textarea" value={form.contribution} onChange={(event) => update('contribution', event.target.value)} placeholder="Which components or features did you implement yourself?" /></Field><Field label="Completed features"><input className="input" value={form.features} onChange={(event) => update('features', event.target.value)} placeholder="Sign in, expense categories, monthly summary" /></Field><Field label="GitHub URL (not fetched)"><input className="input" value={form.githubUrl} onChange={(event) => update('githubUrl', event.target.value)} placeholder="https://github.com/…" /></Field><Field label="Demo URL (not fetched)"><input className="input" value={form.demoUrl} onChange={(event) => update('demoUrl', event.target.value)} placeholder="https://…" /></Field></div>
      <div className="page-actions form-actions"><Button disabled={busy || !form.name.trim() || !form.description.trim()} onClick={() => void analyze()}>{busy ? 'Reviewing…' : 'Analyze project'}</Button></div>{error && <Notice tone="error">{error}</Notice>}
    </Panel>
    {report && <><div className="panel-grid two-column-grid"><Panel title="Project explanation" caption="Drafted from the information you entered; verify every sentence."><div className="project-score"><strong>{report.score}</strong><span>/100 detail checklist</span></div><Field label="30-second explanation"><textarea readOnly className="textarea" value={report.explanation30Seconds} /></Field><Field label="Longer outline"><textarea readOnly className="textarea large" value={report.explanation2Minutes} /></Field><Button variant="secondary" onClick={() => void navigator.clipboard.writeText(report.explanation30Seconds)}>Copy 30-second version</Button></Panel><Panel title="Project evidence checklist"><strong>Technologies recognized in description</strong><div className="chip-row">{report.mentionedSkills.map((skill) => <span className="chip" key={skill}>{skill}</span>)}</div><strong className="block-gap">Review these items</strong><ul className="plain-list">{report.improvements.map((item) => <li key={item}>{item}</li>)}</ul>{report.inconsistencies.map((item) => <Notice key={item} tone="warning">{item}</Notice>)}{report.claimsToVerify.map((item) => <Notice key={item} tone="warning">{item}</Notice>)}<strong className="block-gap">Documentation to add or verify</strong><ul className="plain-list">{report.documentationSuggestions.map((item) => <li key={item}>{item}</li>)}</ul><p className="panel-caption">These are general documentation suggestions; CareerLens has not inspected a repository or README. {report.disclosure}</p></Panel></div><Panel title="Possible interview questions"><div className="question-list">{report.questions.map((question) => <article className="interview-question" key={question}>{question}</article>)}</div><Notice>These prompts are based on your supplied description. A listed project URL was not accessed.</Notice></Panel></>}
  </>;
}

type RoadmapData = { role: string; resumeId?: string; skills: string[]; tasks: Array<{ skill: string; done: boolean }>; updatedAt: string };
const defaultRoadmap: RoadmapData = { role: 'Choose a role from Skill Gap', skills: [], tasks: [], updatedAt: '' };

export function CareerRoadmap() {
  const { user } = useAuthStore();
  const [roadmap, setRoadmap] = useState(() => readUserStorage<RoadmapData>(user?.id, 'roadmap', defaultRoadmap));
  const [notice, setNotice] = useState('');
  const update = (tasks: RoadmapData['tasks']) => { const next = { ...roadmap, tasks, updatedAt: new Date().toISOString() }; setRoadmap(next); writeUserStorage(user?.id, 'roadmap', next); };
  return <>
    <PageHeader eyebrow="A practical learning plan" title="Career Roadmap" subtitle="Track the target-role terms you chose to work on. This browser checklist is not an assessment of your skill level." actions={<Link className="btn btn-secondary" to="/skills">Review role skills <ArrowRight size={14} /></Link>} />
    <Panel title={roadmap.role} caption={roadmap.updatedAt ? `Last updated ${new Date(roadmap.updatedAt).toLocaleString()} · saved in this browser` : 'Choose skills from the Skill Gap Analyzer to create a checklist.'}>
      {roadmap.tasks.length ? <div className="roadmap-list">{roadmap.tasks.map((task, index) => <label className={`roadmap-step ${task.done ? 'complete' : ''}`} key={`${task.skill}-${index}`}><span className="roadmap-number">{task.done ? <Check size={15} /> : index + 1}</span><span><strong>{task.skill}</strong><small>Choose a real project, course, or practice exercise to learn and demonstrate this topic.</small></span><input type="checkbox" checked={task.done} onChange={(event) => update(roadmap.tasks.map((item, current) => current === index ? { ...item, done: event.target.checked } : item))} /></label>)}</div> : <EmptyState icon={BookOpen} title="No role checklist yet" description="Open Skill Gap, choose a target role, and save the terms you want to work on." action={<Link className="btn btn-primary btn-sm" to="/skills">Create skill checklist</Link>} />}
      <Notice>Learning resources and completion status are not verified by CareerLens. Add a task only when it fits your goals.</Notice>
    </Panel>
  </>;
}

type ApplicationStatus = 'Interested' | 'Applied' | 'Assessment' | 'Interview' | 'Offer' | 'Rejected';
type Application = { id: string; company: string; role: string; status: ApplicationStatus; appliedOn: string; jobDescription: string; jobUrl: string; location: string; salaryRange: string; interviewDate: string; resumeVersion: string; notes: string; activities: Array<{ text: string; at: string }>; updatedAt: string };
type StoredApplication = Omit<Application, 'status'> & { status: string };
const statuses: ApplicationStatus[] = ['Interested', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
const blankApplication = () => ({ company: '', role: '', status: 'Applied' as ApplicationStatus, appliedOn: new Date().toISOString().slice(0, 10), jobDescription: '', jobUrl: '', location: '', salaryRange: '', interviewDate: '', resumeVersion: '', notes: '' });

export function Applications() {
  const { user } = useAuthStore();
  const [items, setItems] = useState<Application[]>(() => readUserStorage<StoredApplication[]>(user?.id, 'applications', []).map((item) => ({ ...item, status: item.status === 'Saved' ? 'Interested' : statuses.includes(item.status as ApplicationStatus) ? item.status as ApplicationStatus : 'Interested', jobDescription: item.jobDescription || '', location: item.location || '', salaryRange: item.salaryRange || '', interviewDate: item.interviewDate || '', resumeVersion: item.resumeVersion || '', activities: item.activities || [] })));
  const [form, setForm] = useState(blankApplication);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [view, setView] = useState<'board' | 'list'>('board');
  const versions = readUserStorage<Array<{ name: string }>>(user?.id, 'resume-versions', []);
  const persist = (next: Application[]) => { setItems(next); writeUserStorage(user?.id, 'applications', next); };
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const application: Application = { ...form, id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`, activities: [{ text: `Added as ${form.status.toLowerCase()}.`, at: now }], updatedAt: now };
    persist([application, ...items]); setForm(blankApplication()); setOpen(false);
  };
  const changeStatus = (id: string, status: ApplicationStatus) => persist(items.map((item) => {
    if (item.id !== id || item.status === status) return item;
    const now = new Date().toISOString();
    return { ...item, status, updatedAt: now, activities: [{ text: `Status changed to ${status}.`, at: now }, ...item.activities].slice(0, 30) };
  }));
  const remove = (id: string) => persist(items.filter((item) => item.id !== id));
  const count = (status: string) => items.filter((item) => item.status === status).length;
  const visibleItems = items.filter((item) => (statusFilter === 'All statuses' || item.status === statusFilter) && `${item.company} ${item.role} ${item.location}`.toLowerCase().includes(query.trim().toLowerCase()));
  const updateField = (key: keyof ReturnType<typeof blankApplication>, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return <>
    <PageHeader eyebrow="Keep your search organized" title="Job Applications" subtitle="Track roles, follow-ups, interview dates, and resume versions in this browser. CareerLens does not submit applications or contact employers." actions={<Button onClick={() => setOpen((value) => !value)}><Plus size={15} /> Add application</Button>} />
    <div className="metric-grid application-metrics">{(['Interested', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'] as ApplicationStatus[]).map((status) => <div className="panel application-count" key={status}><strong>{count(status)}</strong><span>{status}</span></div>)}</div>
    {open && <Panel title="Add an application"><form onSubmit={save}><div className="form-grid"><Field label="Company"><input className="input" required value={form.company} onChange={(event) => updateField('company', event.target.value)} /></Field><Field label="Job title"><input className="input" required value={form.role} onChange={(event) => updateField('role', event.target.value)} /></Field><Field label="Status"><select className="select" value={form.status} onChange={(event) => updateField('status', event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></Field><Field label="Application date"><input className="input" type="date" value={form.appliedOn} onChange={(event) => updateField('appliedOn', event.target.value)} /></Field><Field label="Location (optional)"><input className="input" value={form.location} onChange={(event) => updateField('location', event.target.value)} placeholder="City or remote" /></Field><Field label="Salary range (optional)"><input className="input" value={form.salaryRange} onChange={(event) => updateField('salaryRange', event.target.value)} placeholder="Optional, as posted" /></Field><Field label="Interview date (optional)"><input className="input" type="date" value={form.interviewDate} onChange={(event) => updateField('interviewDate', event.target.value)} /></Field><Field label="Resume version"><select className="select" value={form.resumeVersion} onChange={(event) => updateField('resumeVersion', event.target.value)}><option value="">Not selected</option>{versions.map((version, index) => <option key={`${version.name}-${index}`}>{version.name}</option>)}</select></Field><Field label="Job link (optional)"><input className="input" type="url" value={form.jobUrl} onChange={(event) => updateField('jobUrl', event.target.value)} placeholder="https://…" /></Field><Field className="full" label="Job description (optional)"><textarea className="textarea" value={form.jobDescription} onChange={(event) => updateField('jobDescription', event.target.value)} /></Field><Field className="full" label="Notes and next steps"><textarea className="textarea" value={form.notes} onChange={(event) => updateField('notes', event.target.value)} placeholder="Recruiter contact, assessment next step, or your own reminder…" /></Field></div><div className="page-actions form-actions"><Button type="submit">Save application</Button><Button type="button" variant="quiet" onClick={() => setOpen(false)}>Cancel</Button></div></form></Panel>}
    <Panel title="Your pipeline" caption="Search, filter, and switch between Kanban and list views."><div className="application-toolbar"><div className="application-search"><Search size={15} /><input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, role, location…" /></div><select className="select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select><div className="view-switch"><button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')} aria-label="Kanban view"><LayoutGrid size={15} /></button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="List view"><List size={15} /></button></div></div>
    {view === 'board' ? <div className="application-columns">{statuses.map((status) => <section className="application-column" key={status}><div className="application-column-title"><strong>{status}</strong><span>{visibleItems.filter((item) => item.status === status).length}</span></div>{visibleItems.filter((item) => item.status === status).map((item) => <ApplicationCard key={item.id} item={item} statuses={statuses} onChangeStatus={changeStatus} onRemove={remove} />)}</section>)}</div> : <div className="application-list">{visibleItems.map((item) => <ApplicationCard key={item.id} item={item} statuses={statuses} onChangeStatus={changeStatus} onRemove={remove} />)}{!visibleItems.length && <p className="panel-caption">No applications match these filters.</p>}</div>}
    </Panel>
    {!items.length && <Panel><EmptyState icon={Link2} title="No applications tracked" description="Add a role to keep interview, offer, and follow-up status in one place." action={<Button onClick={() => setOpen(true)}><Plus size={15} /> Add first application</Button>} /></Panel>}
    <Notice>Application data is saved only in this browser and is not synced to your account or server.</Notice>
  </>;
}

function ApplicationCard({ item, statuses, onChangeStatus, onRemove }: { item: Application; statuses: ApplicationStatus[]; onChangeStatus: (id: string, status: ApplicationStatus) => void; onRemove: (id: string) => void }) {
  return <article className="application-card"><div className="application-card-head"><span className="company-mark">{item.company.slice(0, 1).toUpperCase()}</span><button className="icon-button" aria-label={`Delete ${item.company} application`} onClick={() => onRemove(item.id)}><Trash2 size={14} /></button></div><strong>{item.company}</strong><p>{item.role}</p><small>{item.appliedOn || 'Date not set'}{item.location ? ` · ${item.location}` : ''}</small>{item.salaryRange && <small>Salary: {item.salaryRange}</small>}{item.resumeVersion && <small>Resume: {item.resumeVersion}</small>}{item.interviewDate && <div className="interview-reminder"><CalendarDays size={13} /> Interview date: {item.interviewDate}</div>}{item.notes && <p className="application-note">{item.notes}</p>}{item.jobDescription && <details className="application-description"><summary>View saved job description</summary><p>{item.jobDescription}</p></details>}<select className="select" aria-label={`Status for ${item.company}`} value={item.status} onChange={(event) => onChangeStatus(item.id, event.target.value as ApplicationStatus)}>{statuses.map((choice) => <option key={choice}>{choice}</option>)}</select>{item.jobUrl && <a href={item.jobUrl} target="_blank" rel="noreferrer"><ExternalLink size={12} /> Job posting</a>}{item.activities.length > 0 && <details className="application-activity"><summary>Activity ({item.activities.length})</summary>{item.activities.slice(0, 3).map((activity, index) => <small key={`${activity.at}-${index}`}>{new Date(activity.at).toLocaleString()}: {activity.text}</small>)}</details>}</article>;
}

export function ProfileAnalyzer() {
  const [source, setSource] = useState<'LinkedIn' | 'GitHub'>('LinkedIn');
  const [sourceText, setSourceText] = useState<Record<'LinkedIn' | 'GitHub', string>>({ LinkedIn: '', GitHub: '' });
  const text = sourceText[source];
  const updateText = (value: string) => setSourceText((current) => ({ ...current, [source]: value }));
  const checks = useMemo(() => {
    const content = text.toLowerCase();
    const rules: Array<[string, RegExp]> = source === 'LinkedIn' ? [
      ['Headline or target role', /headline|title|\b(engineer|designer|analyst|manager|developer)\b/],
      ['About or summary', /about|summary|profile/],
      ['Experience evidence', /experience|intern|employment|\b(19|20)\d\d\b/],
      ['Projects or featured work', /project|portfolio|featured/],
      ['Skills or tools', /skills|technologies|tools|react|python|sql|aws/],
      ['Specific outcomes', /\b\d+(?:\.\d+)?\s?(%|users|customers|projects|hours|years)\b/],
    ] : [
      ['Project descriptions', /readme|description|overview/],
      ['Setup or contribution detail', /install|setup|contribut|usage|run locally/],
      ['Technology evidence', /javascript|typescript|python|java|react|node|sql|docker/],
      ['Tests or validation details', /test|ci\/cd|build|verification/],
      ['Demo or screenshots', /demo|screenshot|preview/],
      ['Known issues or next steps', /known issue|limitation|roadmap|todo|next step/],
    ];
    return rules.map(([label, regex]) => ({ label, found: regex.test(content) }));
  }, [source, text]);
  const score = text.trim() ? Math.round(checks.filter((item) => item.found).length / checks.length * 100) : null;
  return <>
    <PageHeader eyebrow="Review supplied profile text" title="LinkedIn & GitHub Analyzer" subtitle="Paste the profile or project text you want reviewed. CareerLens will not fetch URLs or inspect accounts you have not provided." />
    <Panel title="Paste public profile text" caption="Do not paste private messages, access tokens, email addresses of others, or other sensitive content.">
      <div className="segmented-control"><button className={source === 'LinkedIn' ? 'selected' : ''} onClick={() => setSource('LinkedIn')}>LinkedIn text</button><button className={source === 'GitHub' ? 'selected' : ''} onClick={() => setSource('GitHub')}>GitHub / project text</button></div>
      <Field label={`${source} content`} hint="Copy the headline/about/experience or the README/repository details you want reviewed."><textarea className="textarea large" value={text} onChange={(event) => updateText(event.target.value)} placeholder={source === 'LinkedIn' ? 'Paste your headline, About, experience, and skills text…' : 'Paste your README, project description, setup, and testing notes…'} /></Field>
      {score !== null && <div className="profile-results"><div className="matcher-score"><strong>{score}%</strong><span>checklist signals present</span></div><div className="check-list">{checks.map((item) => <div className="check-row" key={item.label}><span className={item.found ? 'check-good' : 'check-missing'}>{item.found ? <Check size={13} /> : <HelpCircle size={13} />}</span>{item.label}: {item.found ? 'found in pasted text' : 'not found'}</div>)}</div><Notice>Suggestions below are based only on simple text patterns, not a full profile, account, employer, or repository review.</Notice></div>}
    </Panel>
    <Panel title="Suggestions based on the checklist"><div className="feature-mini-grid">{(source === 'LinkedIn' ? ['Make the target role and specialty clear in the headline.', 'Use the About section to connect your strongest evidence to roles you want.', 'Add only projects and outcomes you can explain and verify.', 'Keep dates and skills consistent with the resume you share.'] : ['Add a concise README with project purpose and setup steps.', 'Describe what you personally implemented and how you validated it.', 'Show a demo or screenshots only if they are accessible and current.', 'List known limitations and setup requirements without exposing secrets.']).map((tip) => <div className="feature-mini" key={tip}><Lightbulb size={17} /><p>{tip}</p></div>)}</div></Panel>
  </>;
}

export function Settings() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<ThemePreference>(() => getThemePreference());
  useEffect(() => subscribeToThemePreference(setTheme), []);
  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { const updated = await apiClient.updateProfile(name.trim()); useAuthStore.setState({ user: updated }); setMessage('Profile updated.'); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not update profile.'); }
    finally { setBusy(false); }
  };
  const downloadExport = async () => {
    setBusy(true); setError('');
    try { const data = await apiClient.exportAccountData(); const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'careerlens-account-export.json'; anchor.click(); URL.revokeObjectURL(url); setMessage('Account export downloaded. Keep the file private; it includes your resume text.'); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not export account data.'); }
    finally { setBusy(false); }
  };
  const removeAccount = async () => {
    const confirmation = window.prompt('This permanently deletes your CareerLens account and server-stored resumes. Type DELETE to confirm.');
    if (confirmation !== 'DELETE') return;
    setBusy(true); setError('');
    try { await apiClient.deleteAccount(); clearUserStorage(user?.id); logout(); navigate('/'); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not delete this account.'); setBusy(false); }
  };
  return <>
    <PageHeader eyebrow="Account and privacy" title="Settings" subtitle="Manage your profile, theme, and account data." />
    <div className="settings-layout"><div><Panel title="Profile"><form onSubmit={saveProfile}><div className="form-grid"><Field label="Display name"><input className="input" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} /></Field><Field label="Email"><input className="input" value={user?.email || ''} readOnly /></Field></div><div className="page-actions form-actions"><Button disabled={busy || !name.trim()}>Save profile</Button></div></form>{message && <Notice tone="success">{message}</Notice>}{error && <Notice tone="error">{error}</Notice>}</Panel><Panel title="Appearance"><p className="panel-copy">Choose a theme for this browser. The preference applies across CareerLens.</p><div className="theme-options" role="group" aria-label="Theme preference"><button type="button" className={theme === 'light' ? 'selected' : ''} aria-pressed={theme === 'light'} onClick={() => setThemePreference('light')}>Light</button><button type="button" className={theme === 'dark' ? 'selected' : ''} aria-pressed={theme === 'dark'} onClick={() => setThemePreference('dark')}>Dark</button></div><small className="field-hint">Saved on this device.</small></Panel></div><div><Panel title="Privacy and your data"><div className="privacy-info"><ShieldCheck size={22} /><p>Uploaded resumes and analysis are stored for your account when the server uses Supabase. Saved job comparisons, builder drafts/versions, truth-check notes, roadmap status, applications, and practice counts stay in this browser.</p></div><Notice>CareerLens analysis is text-based and does not guarantee ATS passage, interviews, or employment.</Notice><div className="settings-action-row"><span><strong>Export account data</strong><small>Downloads server-stored account details and resume text as JSON.</small></span><Button variant="secondary" disabled={busy} onClick={() => void downloadExport()}><ArrowDownToLine size={15} /> Export</Button></div><div className="settings-action-row danger-zone"><span><strong>Delete account</strong><small>Permanently removes your server account and clears this browser's CareerLens data for the account.</small></span><Button variant="danger" disabled={busy} onClick={() => void removeAccount()}><Trash2 size={15} /> Delete account</Button></div></Panel><Panel title="Browser-only data"><p className="panel-copy">Saved comparisons, resume versions, truth-check notes, applications, roadmap progress, and interview counts are stored only on this device. Clear this browser's site data to remove them manually.</p><Notice>Browser-only data is not included in the account export. Confirming account deletion also clears CareerLens data stored for this account on this device.</Notice></Panel></div></div>
  </>;
}
