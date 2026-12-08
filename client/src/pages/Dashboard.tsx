import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Briefcase, Check, HelpCircle, FileText, Map, MessageSquare, SearchCheck, Sparkles, Target, Video, UploadCloud } from 'lucide-react';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { Analysis, Resume } from '../types';
import { Button, EmptyState, Metric, Notice, PageHeader, Panel, readUserStorage } from '../components/PageUI';
import type { LucideIcon } from 'lucide-react';

type Application = { id: string; company: string; role: string; status: string; updatedAt: string };

export function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [analysisFailures, setAnalysisFailures] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const applications = readUserStorage<Application[]>(user?.id, 'applications', []);
  const interviewSessions = readUserStorage<number>(user?.id, 'interview-sessions', 0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await apiClient.getResumes(1, 50);
        const items: Resume[] = result.resumes || [];
        if (!active) return;
        setResumes(items);
        setLoadError('');
        const pairs = await Promise.all(items.slice(0, 8).map(async (resume) => {
          try { return [resume.id, await apiClient.getAnalysis(resume.id)] as const; }
          catch { return null; }
        }));
        if (active) {
          setAnalyses(Object.fromEntries(pairs.filter(Boolean) as Array<readonly [string, Analysis]>));
          setAnalysisFailures(pairs.filter((pair) => pair === null).length);
        }
      } catch {
        if (active) setLoadError('Could not load your saved resumes. Check your connection and try again.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [reloadKey]);

  const latest = useMemo(() => resumes.map((resume) => ({ resume, analysis: analyses[resume.id] })).filter((item) => item.analysis).sort((a, b) => new Date(b.resume.uploadedAt).getTime() - new Date(a.resume.uploadedAt).getTime())[0], [resumes, analyses]);
  const bestScore = Math.max(0, ...Object.values(analyses).map((analysis) => analysis.overallScore));
  const latestScore = latest?.analysis?.overallScore ?? 0;
  const categories = latest?.analysis?.categories || [];
  const presentSkills = latest?.analysis?.parsedResume?.skills || [];
  const matchedApps = applications.filter((application) => ['Saved', 'Interested', 'Applied', 'Assessment', 'Interview'].includes(application.status)).length;
  const recentItems = [
    ...resumes.slice(0, 3).map((resume) => ({ title: `Resume uploaded: ${resume.fileName}`, detail: new Date(resume.uploadedAt).toLocaleDateString(), to: `/analyze/${resume.id}`, icon: FileText })),
    ...(applications.length ? [{ title: `${applications.length} applications tracked`, detail: 'Saved in this browser', to: '/applications', icon: Briefcase }] : []),
  ].slice(0, 4);

  return <>
    <PageHeader eyebrow="Your career workspace" title={`Welcome${user?.name ? `, ${user.name.split(' ')[0]}` : ' back'}`} subtitle="Build a resume that is clear, relevant, and ready for your next application." actions={<Button onClick={() => navigate('/resumes')}><UploadCloud size={16} /> Upload resume</Button>} />
    {loadError && <Notice tone="error">{loadError} <button className="text-link" onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }}>Try again</button></Notice>}
    {!loadError && analysisFailures > 0 && <Notice tone="warning">Analysis details could not be loaded for {analysisFailures} of up to 8 recent resumes. Scores below include only successfully loaded analyses.</Notice>}
    <section className="hero-banner"><div className="hero-copy"><p className="page-eyebrow">CareerLens workspace</p><h1>Build a resume that gets you <span>interview ready.</span></h1><p>Analyze your resume, compare it with a job description, and make evidence-based improvements.</p><div className="page-actions"><Button onClick={() => navigate('/resumes')}><UploadCloud size={16} /> Analyze a resume</Button><Link className="btn btn-secondary" to="/jobs"><Target size={15} /> Match a job</Link></div></div><div className="hero-visual" aria-hidden="true"><span className="hero-resume"><FileText size={35} /></span><span className="hero-orbit" /><span className="hero-check"><Check size={20} /></span><Sparkles className="hero-spark" size={23} /></div></section>
    <div className="metric-grid"><Metric icon={FileText} tone="blue" value={loading ? '—' : resumes.length} label="Resumes saved" /><Metric icon={Target} tone="violet" value={loading || !Object.keys(analyses).length ? '—' : `${bestScore}/100`} label="Best recent readiness" /><Metric icon={Briefcase} tone="green" value={applications.length ? matchedApps : '—'} label="Active applications" /><Metric icon={Video} tone="orange" value={interviewSessions || '—'} label="Practice sessions" /></div>
    <div className="panel-grid overview-grid">
      <Panel title="Your Resume Score" caption={latest ? `Latest: ${latest.resume.fileName}` : 'Overall text readiness'}>
        {loading ? <div className="loading-state"><span className="spinner" /></div> : latest ? <><div className="score-panel"><div className="score-ring" role="progressbar" aria-label="Overall text readiness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={latestScore} style={{ '--score-angle': `${latestScore}%` } as React.CSSProperties}><div className="score-ring-content"><strong>{latestScore}</strong><span>/100</span><small className={`score-status ${latestScore < 70 ? 'needs-work' : ''}`}>{latestScore >= 85 ? <Check size={12} /> : <HelpCircle size={12} />} {latestScore >= 85 ? 'Strong' : latestScore >= 70 ? 'On track' : 'Room to improve'}</small></div></div><div className="score-list">{categories.slice(0, 7).map((category) => <div className="score-list-row" key={category.key}><i /><span>{category.label}</span><strong>{category.score}/{category.maxScore}</strong></div>)}</div></div><div className="panel-footer-action"><Link className="btn btn-primary btn-sm" to={`/analyze/${latest.resume.id}`}>View detailed analysis <ArrowRight size={13} /></Link></div></> : <EmptyState icon={SearchCheck} title="Start with your resume" description="Upload a PDF, DOCX, or TXT file to get section scores and practical suggestions." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} />}
      </Panel>
      <Panel title="Skills in your resume" caption={latest ? 'Recognized from extracted text; presence does not indicate proficiency.' : 'Upload a resume to inspect extracted skills.'} action={<Link className="text-link" to="/skills">Skill gap <ArrowRight size={13} /></Link>}>
        {presentSkills.length ? <><div className="skill-summary"><div className="skill-count-card"><strong>{presentSkills.length}</strong><span>skills detected</span></div><div><strong className="skill-summary-title">Detected skills</strong><p className="panel-caption">Text matches only; presence does not indicate proficiency.</p></div></div><div className="chip-row">{presentSkills.slice(0, 12).map((skill) => <span className="chip green" key={skill}>{skill}</span>)}</div><div className="panel-footer-action"><Link className="btn btn-secondary btn-sm" to="/jobs">Compare with a job description</Link></div></> : <EmptyState icon={Target} title="Make it role-specific" description="Paste a job description to see recognized overlaps and missing keywords." action={<Link className="btn btn-secondary btn-sm" to="/jobs">Open Job Matcher</Link>} />}
      </Panel>
      <Panel title="Recent activity" action={<Link className="text-link" to="/resumes">View resumes <ArrowRight size={13} /></Link>}>
        {recentItems.length ? <div className="activity-list">{recentItems.map((item) => <Link className="activity-item activity-link" key={item.title} to={item.to}><span className="activity-icon"><item.icon size={15} /></span><span className="activity-copy"><strong>{item.title}</strong><small>{item.detail}</small></span></Link>)}</div> : <EmptyState icon={HelpCircle} title="Nothing here yet" description="Your latest uploads and saved application activity will show up here." />}
      </Panel>
    </div>
    <div className="lower-dashboard-grid"><Panel title="Quick actions" action={<Link className="text-link" to="/resumes">All tools <ArrowRight size={13} /></Link>} className="quick-actions-panel"><div className="quick-action-grid"><Quick to="/resumes" icon={UploadCloud} label="Analyze resume" /><Quick to="/jobs" icon={Target} label="Match job description" /><Quick to="/improver" icon={Sparkles} label="Improve a bullet" /><Quick to="/interviews" icon={MessageSquare} label="Practice interview" /><Quick to="/roadmap" icon={Map} label="View roadmap" /><Quick to="/applications" icon={BarChart3} label="Track applications" /></div></Panel><section className="journey-card"><span><strong>Build your next step</strong><p>Use resume evidence to prepare for a real role and track your progress.</p><Link className="btn" to={latest ? '/jobs' : '/resumes'}>{latest ? 'Find a role match' : 'Upload a resume'} <ArrowRight size={13} /></Link></span><Target className="journey-target" size={78} /></section></div>
  </>;
}

function Quick({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) { return <Link className="quick-action" to={to}><Icon size={22} /><span>{label}</span></Link>; }
