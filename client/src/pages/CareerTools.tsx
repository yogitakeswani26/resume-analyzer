import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, HelpCircle, FileText, Lightbulb, Loader2, Map, MessageSquare, Sparkles, Target, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { Analysis, InterviewQuestion, Resume } from '../types';
import { Button, EmptyState, Field, Notice, PageHeader, Panel, readUserStorage, userStorageKey, writeUserStorage } from '../components/PageUI';

export function AIImprover() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [original, setOriginal] = useState('');
  const [actionVerb, setActionVerb] = useState('Built');
  const [result, setResult] = useState<{ improvedText: string; why: string; verify: string; addedFacts: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { apiClient.getResumes(1, 50).then((data) => { const list = data.resumes || []; setResumes(list); if (list[0]) setResumeId(list[0].id); }).catch(() => setError('Could not load your resumes.')); }, []);
  useEffect(() => {
    if (!resumeId) { setAnalysis(null); return; }
    let active = true;
    setAnalysis(null); setError('');
    apiClient.getAnalysis(resumeId).then((item) => { if (active) setAnalysis(item); }).catch(() => { if (active) { setAnalysis(null); setError('Could not load the extracted resume details. You can still paste a bullet manually.'); } });
    return () => { active = false; };
  }, [resumeId]);
  const improve = async () => {
    setBusy(true); setError('');
    try { setResult(await apiClient.improveBullet(original, actionVerb)); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not improve this bullet.'); }
    finally { setBusy(false); }
  };
  const bullets = analysis?.parsedResume?.experience?.flatMap((entry) => entry.description.split(/\n|(?<=\.)\s+/).map((line) => line.replace(/^[•*-]\s*/, '').trim()).filter((line) => line.length > 18)) || [];
  return <>
    <PageHeader eyebrow="Rule-based writing support" title="Resume Improver" subtitle="Make a bullet clearer while preserving the facts you entered. The tool does not add metrics or new responsibilities." />
    <div className="panel-grid two-column-grid"><Panel title="Improve one experience bullet" caption="Select an existing bullet or paste your own. Keep the verb only if it accurately reflects your contribution.">
      {resumes.length > 0 && <Field label="Use an uploaded resume"><select className="select" value={resumeId} onChange={(event) => { setResult(null); setError(''); setResumeId(event.target.value); }}>{resumes.map((resume) => <option value={resume.id} key={resume.id}>{resume.fileName}</option>)}</select></Field>}
      {bullets.length > 0 && <div className="bullet-picker"><strong>Detected resume text</strong>{bullets.slice(0, 8).map((bullet, index) => <button key={`${index}-${bullet}`} onClick={() => { setOriginal(bullet); setResult(null); }}>{bullet}</button>)}</div>}
      <div className="field full"><label htmlFor="original-bullet">Your original bullet</label><textarea id="original-bullet" className="textarea" value={original} onChange={(event) => { setOriginal(event.target.value); setResult(null); }} maxLength={1200} placeholder="Paste the exact bullet you want to clarify…" /></div>
      <div className="form-grid"><Field label="Accurate action verb"><select className="select" value={actionVerb} onChange={(event) => setActionVerb(event.target.value)}>{['Built', 'Created', 'Designed', 'Developed', 'Implemented', 'Improved', 'Integrated', 'Maintained', 'Migrated', 'Optimized', 'Tested', 'Analyzed', 'Automated', 'Led', 'Delivered'].map((verb) => <option key={verb}>{verb}</option>)}</select></Field><div className="field"><label>&nbsp;</label><Button disabled={busy || !original.trim()} onClick={() => void improve()}>{busy ? <Loader2 className="spin" size={15} /> : <Sparkles size={15} />} Improve bullet</Button></div></div>
      {error && <Notice tone="error">{error}</Notice>}
    </Panel><Panel title="Suggested wording" caption="Review the result before copying it into your resume.">{result ? <><div className="improvement-output">{result.improvedText}</div><Notice tone="success">{result.why}</Notice><Notice tone="warning">{result.verify} Added facts: {result.addedFacts ? 'Yes — review carefully.' : 'No.'}</Notice><Button variant="secondary" onClick={() => void navigator.clipboard.writeText(result.improvedText)}>Copy suggestion</Button></> : <EmptyState icon={Lightbulb} title="Your suggestion will appear here" description="Start with an actual sentence from your experience. The tool improves phrasing only." />}</Panel></div>
    <Panel title="Keep the evidence yours"><div className="feature-mini-grid"><MiniCard icon={Check} title="No invented numbers" body="Add scale and outcomes only when you can support them." /><MiniCard icon={FileText} title="Original meaning kept" body="Use the draft only if the action verb is accurate for your work." /><MiniCard icon={HelpCircle} title="You decide" body="Nothing is applied to your uploaded file automatically." /></div></Panel>
  </>;
}

const roleSkills: Record<string, string[]> = {
  'Full Stack Developer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'SQL', 'MongoDB', 'REST API', 'Git', 'Docker', 'AWS', 'Unit Testing'],
  'Frontend Developer': ['JavaScript', 'TypeScript', 'React', 'Next.js', 'HTML', 'CSS', 'Tailwind CSS', 'Accessibility', 'Unit Testing', 'Git', 'Vite'],
  'Backend Developer': ['Node.js', 'Express.js', 'Python', 'Java', 'REST API', 'SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'AWS', 'Unit Testing'],
  'Software Engineer': ['Data Structures', 'Algorithms', 'Java', 'Python', 'JavaScript', 'SQL', 'Git', 'Unit Testing', 'REST API', 'System Design'],
  'Java Developer': ['Java', 'Spring Boot', 'Maven', 'JUnit', 'SQL', 'REST API', 'Hibernate', 'Git', 'Docker'],
  'Python Developer': ['Python', 'Django', 'Flask', 'FastAPI', 'SQL', 'Pandas', 'Pytest', 'REST API', 'Git'],
  'Data Analyst': ['SQL', 'Python', 'Pandas', 'NumPy', 'Data Analysis', 'Tableau', 'Power BI', 'Excel', 'Statistics'],
  'Data Scientist': ['Python', 'Pandas', 'NumPy', 'Statistics', 'Machine Learning', 'SQL', 'Scikit-learn', 'Data Visualization'],
  'DevOps Engineer': ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform', 'Git', 'Monitoring', 'Networking'],
  'QA Engineer': ['Test Planning', 'Manual Testing', 'Automation Testing', 'Selenium', 'Playwright', 'API Testing', 'SQL', 'Jest', 'Bug Reporting'],
  'Product Designer': ['Figma', 'User Research', 'Prototyping', 'Accessibility', 'Design Systems', 'Usability Testing'],
  'UI/UX Designer': ['Figma', 'User Research', 'Prototyping', 'Accessibility', 'Design Systems', 'Usability Testing', 'Wireframing'],
};

export function SkillGap() {
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [error, setError] = useState('');
  const [resumeId, setResumeId] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [role, setRole] = useState('Full Stack Developer');
  const [saved, setSaved] = useState(false);
  useEffect(() => { apiClient.getResumes(1, 50).then((data) => { const list = data.resumes || []; setResumes(list); if (list[0]) setResumeId(list[0].id); }).catch(() => setError('Could not load your resumes. Check your connection and try again.')).finally(() => setResumesLoading(false)); }, []);
  useEffect(() => {
    if (!resumeId) { setAnalysis(null); return; }
    let active = true;
    setAnalysis(null); setError(''); setAnalysisLoading(true);
    apiClient.getAnalysis(resumeId).then((result) => { if (active) setAnalysis(result); }).catch(() => { if (active) { setAnalysis(null); setError('Could not load the selected resume analysis. Try selecting the resume again.'); } }).finally(() => { if (active) setAnalysisLoading(false); });
    return () => { active = false; };
  }, [resumeId]);
  const extracted = analysis?.parsedResume?.skills || [];
  const targetSkills = roleSkills[role] || [];
  const present = targetSkills.filter((skill) => extracted.some((item) => item.toLowerCase() === skill.toLowerCase()));
  const notDetected = targetSkills.filter((skill) => !present.includes(skill));
  const coverage = targetSkills.length ? Math.round(present.length / targetSkills.length * 100) : 0;
  const saveRoadmap = () => {
    const roadmap = { role, resumeId, skills: notDetected, tasks: notDetected.map((skill) => ({ skill, done: false })), updatedAt: new Date().toISOString() };
    writeUserStorage(user?.id, 'roadmap', roadmap); setSaved(true); window.setTimeout(() => setSaved(false), 2500);
  };
  return <>
    <PageHeader eyebrow="Role readiness" title="Skill Gap Analyzer" subtitle="Compare a target-role checklist with skills detected in your resume text. Not detected does not mean you lack a skill." actions={<Link className="btn btn-secondary" to="/roadmap"><Map size={15} /> Learning roadmap</Link>} />
    {resumesLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading your resumes…</div></Panel> : error && !resumes.length ? <Panel><Notice tone="error">{error}</Notice></Panel> : !resumes.length ? <Panel><EmptyState icon={FileText} title="Upload a resume to get started" description="The analyzer uses extracted resume text to identify skills already mentioned." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} /></Panel> : <>
      <Panel title="Choose a target role"><div className="form-grid"><Field label="Resume"><select className="select" value={resumeId} onChange={(event) => setResumeId(event.target.value)}>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}</select></Field><Field label="Target role"><select className="select" value={role} onChange={(event) => setRole(event.target.value)}>{Object.keys(roleSkills).map((name) => <option key={name}>{name}</option>)}</select></Field></div></Panel>
      {analysisLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading the selected resume analysis…</div></Panel> : error ? <Notice tone="error">{error}</Notice> : !analysis?.parsedResume ? <Notice tone="warning">This saved analysis has no extracted skill details. Re-run the analysis from its report before using the skill checklist.</Notice> : <div className="panel-grid two-column-grid"><Panel title="Recognized overlap" caption="Exact text matches against a role checklist. Missing terms follow the checklist's suggested learning order."><div className="matcher-score"><strong>{coverage}%</strong><span>{present.length} of {targetSkills.length} terms detected</span></div><div className="progress-track"><span style={{ width: `${coverage}%` }} /></div><div className="skill-group"><strong><Check size={14} /> Detected in resume</strong><div className="chip-row">{present.length ? present.map((skill) => <span className="chip green" key={skill}>{skill}</span>) : <small>None of these terms were detected in the selected resume.</small>}</div></div><div className="skill-group"><strong><Target size={14} /> Not detected in resume · learning sequence</strong><ol className="skill-priority-list">{notDetected.map((skill, index) => <li key={skill}><span>{index + 1}</span><strong>{skill}</strong><small>{index < 3 ? 'Core checklist item' : 'Next step'}</small></li>)}</ol></div><Notice>Role checklists are starting points, not employer requirements. The ordering is a suggested sequence, not a measure of user ability or employer priority.</Notice></Panel><Panel title="Your current skills" caption="Extracted words only. This page does not rate proficiency or experience depth."><div className="chip-row">{extracted.length ? extracted.map((skill) => <span className="chip" key={skill}>{skill}</span>) : <span>No recognized skills found in this resume text.</span>}</div><div className="panel-footer-action"><Button onClick={saveRoadmap}><Map size={15} />{saved ? 'Roadmap saved' : 'Create browser roadmap'}</Button></div><small className="field-hint">Your checklist saves in this browser under your signed-in account.</small></Panel></div>}
    </>}
  </>;
}

export function InterviewPractice() {
  const { user } = useAuthStore();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumeId, setResumeId] = useState('');
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ score: number; feedback: string; improvements: string[]; disclosure: string; criteria?: Record<string, number | null> } | null>(null);
  const [evaluations, setEvaluations] = useState<Record<string, { score: number; answer: string; improvements: string[] }>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState('');
  const [category, setCategory] = useState('All categories');
  const [difficulty, setDifficulty] = useState('All levels');
  const [sessionReport, setSessionReport] = useState<{ average: number; reviewed: number; prompts: number } | null>(null);
  const questionRequest = useRef(0);
  useEffect(() => { apiClient.getResumes(1, 50).then((data) => { const list = data.resumes || []; setResumes(list); if (list[0]) setResumeId(list[0].id); }).catch(() => setError('Could not load resumes. Check your connection and try again.')).finally(() => setResumesLoading(false)); }, []);
  useEffect(() => {
    if (!resumeId) return;
    const requestId = ++questionRequest.current;
    setLoading(true); setQuestions([]); setFeedback(null); setIndex(0); setEvaluations({}); setSessionReport(null); setError('');
    (async () => {
      try {
        const saved = await apiClient.getInterviewQuestions(resumeId);
        if (saved.questions?.length) {
          if (requestId === questionRequest.current) setQuestions(saved.questions);
          return;
        }
        const generated = await apiClient.generateInterviewQuestions(resumeId);
        if (requestId === questionRequest.current) setQuestions(generated.questions || []);
      } catch (reason: any) {
        if (requestId === questionRequest.current) setError(reason?.response?.data?.error || 'Could not prepare practice questions.');
      } finally {
        if (requestId === questionRequest.current) setLoading(false);
      }
    })();
    return () => { if (requestId === questionRequest.current) questionRequest.current += 1; };
  }, [resumeId]);
  const categories = useMemo(() => ['All categories', ...new Set(questions.map((item) => item.category || 'General'))], [questions]);
  const filteredQuestions = useMemo(() => questions.filter((item) =>
    (category === 'All categories' || (item.category || 'General') === category)
      && (difficulty === 'All levels' || item.difficulty === ({ Beginner: 'easy', Intermediate: 'medium', Advanced: 'hard' } as Record<string, string>)[difficulty])
  ), [questions, category, difficulty]);
  const current = filteredQuestions[index];
  const currentKey = current ? `${index}:${current.question}` : '';
  const prepareQuestions = async () => {
    if (!resumeId) return;
    const requestId = ++questionRequest.current;
    setLoading(true); setError(''); setSessionReport(null); setFeedback(null); setEvaluations({}); setIndex(0);
    try { const data = await apiClient.generateInterviewQuestions(resumeId, role); if (requestId === questionRequest.current) setQuestions(data.questions || []); }
    catch (reason: any) { if (requestId === questionRequest.current) setError(reason?.response?.data?.error || 'Could not generate practice questions.'); }
    finally { if (requestId === questionRequest.current) setLoading(false); }
  };
  const evaluate = async () => {
    if (!current || !answer.trim()) return;
    const requestId = ++questionRequest.current;
    setLoading(true); setError('');
    try {
      const result = await apiClient.evaluateMockAnswer(current.question, answer);
      if (requestId !== questionRequest.current) return;
      setFeedback(result);
      setEvaluations((previous) => ({ ...previous, [currentKey]: { score: result.score, answer, improvements: result.improvements || [] } }));
    }
    catch (reason: any) { if (requestId === questionRequest.current) setError(reason?.response?.data?.error || 'Could not review the answer.'); }
    finally { if (requestId === questionRequest.current) setLoading(false); }
  };
  const next = () => { setIndex((value) => Math.min(value + 1, filteredQuestions.length - 1)); setAnswer(''); setFeedback(null); };
  const finish = () => {
    const reports = Object.values(evaluations);
    if (!reports.length) return;
    const count = readUserStorage<number>(user?.id, 'interview-sessions', 0);
    writeUserStorage(user?.id, 'interview-sessions', count + 1);
    setSessionReport({ average: Math.round(reports.reduce((sum, item) => sum + item.score, 0) / reports.length), reviewed: reports.length, prompts: filteredQuestions.length });
    setFeedback(null); setAnswer('');
  };
  return <>
    <PageHeader eyebrow="Practice with your own examples" title="Mock Interview" subtitle="Choose a category and difficulty, answer one prompt at a time, then review a structure-only session summary." />
    {resumesLoading ? <Panel><div className="loading-state"><span className="spinner" /> Loading your resumes…</div></Panel> : !resumes.length && error ? <Panel><Notice tone="error">{error}</Notice></Panel> : !resumes.length ? <Panel><EmptyState icon={Video} title="Upload a resume first" description="Questions will use extracted project and experience details where available." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} /></Panel> : <Panel title="Interview practice" caption="Feedback checks context, action, outcome, and answer length. It does not grade technical correctness.">
      <div className="form-grid">
        <Field label="Resume"><select className="select" disabled={loading} value={resumeId} onChange={(event) => { questionRequest.current += 1; setLoading(false); setResumeId(event.target.value); }}>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}</select></Field>
        <Field label="Target role (optional)"><input className="input" disabled={loading} value={role} onChange={(event) => { questionRequest.current += 1; setLoading(false); setRole(event.target.value); }} placeholder="e.g. Frontend Developer" /></Field>
      </div>
      <div className="form-grid interview-filter-grid">
        <Field label="Question category"><select className="select" disabled={loading} value={category} onChange={(event) => { questionRequest.current += 1; setLoading(false); setCategory(event.target.value); setIndex(0); setAnswer(''); setFeedback(null); setEvaluations({}); setSessionReport(null); }}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Difficulty"><select className="select" disabled={loading} value={difficulty} onChange={(event) => { questionRequest.current += 1; setLoading(false); setDifficulty(event.target.value); setIndex(0); setAnswer(''); setFeedback(null); setEvaluations({}); setSessionReport(null); }}>{['All levels', 'Beginner', 'Intermediate', 'Advanced'].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <div className="field interview-generate"><label>&nbsp;</label><Button variant="secondary" disabled={loading} onClick={() => void prepareQuestions()}><Sparkles size={14} /> Generate for this role</Button></div>
      </div>
      {loading && <div className="loading-state"><span className="spinner" /> Preparing your practice session…</div>}{error && <Notice tone="error">{error}</Notice>}
      {!loading && current && !sessionReport && <div className="interview-card"><div className="interview-question-meta"><span>Question {index + 1} of {filteredQuestions.length}</span><span>{current.category || 'General'} · {({ easy: 'Beginner', medium: 'Intermediate', hard: 'Advanced' } as Record<string, string>)[current.difficulty] || 'Practice'}</span></div><h2>{current.question}</h2>{current.tips?.length ? <div className="notice">Answer from your experience: {current.tips.join(' ')}</div> : null}<Field label="Your answer" hint="Use Situation, Task, Action, Result. Include only details you can support."><textarea className="textarea large" value={answer} onChange={(event) => { setAnswer(event.target.value); setFeedback(null); }} placeholder="Describe the situation, your responsibility, what you did, and the result…" /></Field><div className="page-actions form-actions"><Button disabled={loading || !answer.trim()} onClick={() => void evaluate()}><MessageSquare size={15} /> Review answer structure</Button>{index < filteredQuestions.length - 1 ? <Button variant="secondary" onClick={next}>Next question <ChevronRight size={15} /></Button> : <Button variant="secondary" disabled={!Object.keys(evaluations).length} onClick={finish}>Finish session <Check size={15} /></Button>}</div>{feedback && <div className="answer-feedback"><div className="matcher-score"><strong>{feedback.score}</strong><span>/100 structure signals</span></div><p>{feedback.feedback}</p><ul className="plain-list">{feedback.improvements?.length ? feedback.improvements.map((item) => <li key={item}>{item}</li>) : <li>Context, action, and result signals were detected. Verify all details.</li>}</ul><p className="panel-caption">Technical accuracy is not scored. {feedback.disclosure}</p></div>}</div>}
      {!loading && !filteredQuestions.length && questions.length > 0 && !sessionReport && <EmptyState icon={MessageSquare} title="No questions match those filters" description="Choose another category or difficulty, or generate a new set for your selected role." />}
      {!loading && !questions.length && !error && <EmptyState icon={MessageSquare} title="No practice prompts available" description="Upload a resume or generate questions from a resume first." />}
      {sessionReport && <div className="interview-report"><div className="matcher-score"><strong>{sessionReport.average}</strong><span>/100 average structure score</span></div><p>Reviewed {sessionReport.reviewed} of {sessionReport.prompts} prompts in this session.</p><p className="panel-caption">Use each feedback note to improve clarity. This report does not assess technical correctness or predict hiring outcomes.</p><Button onClick={() => void prepareQuestions()}><Sparkles size={14} /> Start another session</Button></div>}
      <div className="interview-controls">{index > 0 && !sessionReport && <button className="text-link" onClick={() => { setIndex((value) => Math.max(value - 1, 0)); setAnswer(''); setFeedback(null); }}><ChevronLeft size={14} /> Previous</button>}<span>{filteredQuestions.length ? `${filteredQuestions.length} prompts match these filters · ${Object.keys(evaluations).length} answers reviewed` : 'Questions are generated from the selected resume.'}</span></div>
      <Notice tone="warning">Scores are writing-structure heuristics. They do not assess factual accuracy, technical correctness, or predict interview outcomes.</Notice>
    </Panel>}
  </>;
}

function MiniCard({ icon: Icon, title, body }: { icon: typeof Check; title: string; body: string }) { return <article className="feature-mini"><Icon size={19} /><strong>{title}</strong><p>{body}</p></article>; }
