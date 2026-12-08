import { ArrowRight, BarChart3, Briefcase, Check, FileText, Map, MessageSquare, Sparkles, Target, UploadCloud, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/auth';

const features = [
  { icon: FileText, title: 'Resume analysis', text: 'Get a transparent readiness estimate with category scores and practical section tips.' },
  { icon: Target, title: 'Job matching', text: 'Compare extracted resume text with a real job description and identify keyword overlap.' },
  { icon: Sparkles, title: 'Truthful improvements', text: 'Clarify your existing bullets without adding unverified metrics or responsibilities.' },
  { icon: Video, title: 'Interview practice', text: 'Practice role and project questions using evidence from your resume.' },
];

export function Home() {
  const { user } = useAuthStore();
  return <div className="public-page">
    <header className="public-header"><Link to="/" className="career-brand"><span className="brand-mark"><Briefcase size={21} /></span><span><strong>CareerLens</strong><small>Build. Improve. Get Hired.</small></span></Link><nav className="public-nav"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#faq">FAQ</a>{user ? <Link className="btn btn-primary btn-sm" to="/dashboard">Open workspace</Link> : <Link className="btn btn-primary btn-sm" to="/login">Sign in</Link>}</nav></header>
    <main>
      <section className="public-hero"><div><span className="public-badge"><Sparkles size={14} /> Career tools built around your real experience</span><h1>Build a resume that gets you <span>interview ready.</span></h1><p>Analyze, improve, and tailor your resume with practical tools that keep every claim grounded in your experience.</p><div className="page-actions">{user ? <Link className="btn btn-primary" to="/dashboard">Go to your workspace <ArrowRight size={15} /></Link> : <><Link className="btn btn-primary" to="/register"><UploadCloud size={16} /> Get started</Link><Link className="btn btn-secondary" to="/login">Sign in</Link></>}</div><div className="hero-trust"><span><Check size={14} /> Section-by-section feedback</span><span><Check size={14} /> Role-specific keyword comparison</span><span><Check size={14} /> No invented resume claims</span></div></div><div className="hero-visual" aria-hidden="true"><span className="hero-resume"><FileText size={42} /></span><span className="hero-orbit" /><span className="hero-check"><Check size={21} /></span><Sparkles className="hero-spark" size={24} /></div></section>
      <section className="public-features" id="features">{features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><span className="feature-icon"><Icon size={20} /></span><strong>{title}</strong><p>{text}</p></article>)}</section>
      <section className="how-section" id="how-it-works"><div className="section-heading"><p className="page-eyebrow">A clear workflow</p><h2>From resume upload to next steps</h2><p>Use real resume text and the job description you provide to plan the next edit.</p></div><div className="workflow-grid"><Step number="01" icon={UploadCloud} title="Upload" body="Add a PDF, DOCX, or TXT resume. The app extracts text and saves it to your account." /><Step number="02" icon={BarChart3} title="Review" body="See explainable category scores, text checks, and section-level improvement tips." /><Step number="03" icon={Target} title="Tailor" body="Compare with a specific job and reorder existing evidence into a simple draft." /><Step number="04" icon={MessageSquare} title="Prepare" body="Practice project and interview answers, then track your application steps." /></div></section>
      <section className="disclosure-band"><ShieldMark /><div><strong>Scores are estimates, not guarantees.</strong><p>CareerLens cannot reproduce an employer's ATS, verify your claims, assess skill proficiency, or predict hiring outcomes. You review each suggestion before using it.</p></div></section>
      <section className="faq-section" id="faq"><div className="section-heading"><p className="page-eyebrow">Good to know</p><h2>Frequently asked questions</h2></div><div className="faq-grid"><article><strong>Does this guarantee that I pass ATS?</strong><p>No. The score checks extracted text patterns and is not a company's ATS result.</p></article><article><strong>Does tailoring add missing skills?</strong><p>No. The draft can reorganize text already found in your resume. It does not create experience or metrics.</p></article><article><strong>Where is my data saved?</strong><p>Resume content is stored with your account when a database is configured. Browser-only tools are labeled in the workspace.</p></article></div></section>
    </main>
    <footer className="public-footer"><Link to="/">CareerLens</Link><span>Built to help you present your work clearly.</span><div className="public-footer-links"><Link to="/privacy">Privacy</Link><Link to="/register">Create account <ArrowRight size={13} /></Link></div></footer>
  </div>;
}

function Step({ number, icon: Icon, title, body }: { number: string; icon: typeof UploadCloud; title: string; body: string }) { return <article className="workflow-card"><div><span className="workflow-number">{number}</span><Icon size={20} /></div><strong>{title}</strong><p>{body}</p></article>; }
function ShieldMark() { return <span className="disclosure-icon"><Check size={20} /></span>; }
