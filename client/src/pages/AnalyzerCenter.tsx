import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, FileText, Gauge, RefreshCw, Sparkles, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import type { Analysis, Resume } from '../types';
import { Button, EmptyState, Metric, Notice, PageHeader, Panel } from '../components/PageUI';

type AnalyzerRecord = { resume: Resume; analysis: Analysis | null };

export function AnalyzerCenter() {
  const [records, setRecords] = useState<AnalyzerRecord[]>([]);
  const [resumeCount, setResumeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [runningResumeId, setRunningResumeId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiClient.getResumes(1, 50);
      const resumes: Resume[] = result.resumes || [];
      setResumeCount(resumes.length);
      const recent = resumes.slice(0, 12);
      const reports = await Promise.all(recent.map(async (resume) => {
        try {
          return { resume, analysis: await apiClient.getAnalysis(resume.id) as Analysis };
        } catch {
          return { resume, analysis: null };
        }
      }));
      setRecords(reports);
    } catch (reason: any) {
      setError(reason?.response?.data?.error || 'Could not load your saved resumes. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const runAnalysis = async (resumeId: string) => {
    setRunningResumeId(resumeId);
    setError('');
    setMessage('');
    try {
      const analysis = await apiClient.analyzeResume(resumeId) as Analysis;
      setRecords((current) => current.map((record) => record.resume.id === resumeId ? { ...record, analysis } : record));
      setMessage('Analysis rerun from the saved resume text.');
    } catch (reason: any) {
      setError(reason?.response?.data?.error || 'Could not analyze this resume. Try again.');
    } finally {
      setRunningResumeId('');
    }
  };

  const reportsReady = records.filter((record) => record.analysis).length;

  return <>
    <PageHeader
      eyebrow="Text-based resume review"
      title="Resume Analyzer"
      subtitle="Review saved scores, rerun an analysis, and open the detailed report for each resume. Scores are estimates from extracted text."
      actions={<Link className="btn btn-secondary" to="/resumes"><FileText size={15} /> Manage resumes</Link>}
    />
    {error && <Notice tone="error">{error} <button className="text-link" onClick={() => void refresh()}>Try again</button></Notice>}
    {message && <Notice tone="success">{message}</Notice>}
    <div className="metric-grid">
      <Metric icon={FileText} tone="blue" value={loading ? '—' : resumeCount} label="Saved resumes" />
      <Metric icon={Gauge} tone="violet" value={loading ? '—' : reportsReady} label="Recent reports ready" />
      <Metric icon={Target} tone="green" value="Text only" label="Scoring basis" />
      <Metric icon={Sparkles} tone="orange" value="Manual review" label="Before using a draft" />
    </div>
    <Panel title="Recent resume analyses" caption="Up to 12 recent resumes. Rerunning uses the text already stored for that resume.">
      {loading ? <div className="loading-state"><span className="spinner" /> Loading saved analyses…</div> : !records.length ? <EmptyState icon={FileText} title="Upload a resume to begin" description="The analyzer reads selectable resume text and shows its scoring limits in every report." action={<Link className="btn btn-primary btn-sm" to="/resumes">Upload resume</Link>} /> : <div className="resume-list">{records.map(({ resume, analysis }) => (
        <article className="resume-row analyzer-resume-row" key={resume.id}>
          <span className="resume-row-icon"><FileText size={19} /></span>
          <span className="resume-row-main">
            <strong>{resume.fileName}</strong>
            <small>Uploaded {new Date(resume.uploadedAt).toLocaleDateString()}</small>
          </span>
          <span className="analyzer-resume-scores">
            <strong>{analysis ? `${analysis.overallScore}/100` : 'Not analyzed'}</strong>
            <small>{analysis ? `ATS text estimate ${analysis.atsScore ?? '—'}/100` : 'No saved report found'}</small>
          </span>
          <span className="resume-row-actions">
            {analysis
              ? <Link className="btn btn-secondary btn-sm" to={`/analyze/${resume.id}`}>Open report <ArrowRight size={13} /></Link>
              : <Button variant="secondary" className="btn-sm" disabled={runningResumeId === resume.id} onClick={() => void runAnalysis(resume.id)}>{runningResumeId === resume.id ? <><RefreshCw className="spin" size={14} /> Analyzing…</> : <><Sparkles size={14} /> Run analysis</>}</Button>}
          </span>
        </article>
      ))}</div>}
    </Panel>
    {resumeCount > 12 && <p className="panel-caption">Showing the 12 most recent reports. <Link className="text-link" to="/resumes">View all {resumeCount} saved resumes.</Link></p>}
    <Panel title="What the analyzer can and cannot confirm">
      <div className="feature-mini-grid">
        <article className="feature-mini"><Gauge size={19} /><strong>Repeatable text rules</strong><p>Category totals use the same rule-based scoring for the same extracted text.</p></article>
        <article className="feature-mini"><FileText size={19} /><strong>Extracted content only</strong><p>Image-only text, visual layout, reading order, and employer-specific ATS behavior are not verified.</p></article>
        <article className="feature-mini"><Target size={19} /><strong>Evidence stays yours</strong><p>Review the original resume and confirm each claim before using a generated draft.</p></article>
      </div>
    </Panel>
  </>;
}
