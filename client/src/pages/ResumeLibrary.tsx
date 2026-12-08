import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, FileText, Loader2, Plus, Trash2, UploadCloud } from 'lucide-react';
import { apiClient } from '../services/api';
import type { Resume } from '../types';
import { Button, EmptyState, Field, Notice, PageHeader, Panel } from '../components/PageUI';

export function ResumeLibrary() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');

  const refresh = async () => {
    setLoading(true);
    try { const result = await apiClient.getResumes(1, 50); setResumes(result.resumes || []); setLoadError(''); }
    catch (reason: any) { setLoadError(reason?.response?.data?.error || 'Could not load saved resumes.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);

  const upload = async (file?: File) => {
    if (!file) return;
    setError('');
    if (jobDescription.trim() && jobDescription.trim().length < 50) { setError('Add at least 50 characters for a job description, or leave it blank.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('File exceeds 10 MB. Choose a smaller PDF, DOCX, or TXT file.'); return; }
    setUploading(true);
    try {
      const result = await apiClient.uploadResume(file, jobDescription, targetRole);
      if (result.resumeId) navigate(`/analyze/${result.resumeId}`, { state: { uploaded: true } });
      else { await refresh(); setError('Upload completed, but the analysis ID was not returned. Open the uploaded resume from the list.'); }
    } catch (reason: any) { setError(reason?.response?.data?.error || 'Upload or text extraction failed. Please check the file and try again.'); }
    finally { setUploading(false); if (inputRef.current) inputRef.current.value = ''; }
  };

  const remove = async (resume: Resume) => {
    if (!window.confirm(`Delete ${resume.fileName} and its saved analyses? This cannot be undone.`)) return;
    try { await apiClient.deleteResume(resume.id); setResumes((items) => items.filter((item) => item.id !== resume.id)); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not delete this resume.'); }
  };

  return <>
    <PageHeader eyebrow="Resume workspace" title="My Resumes" subtitle="Upload once to get an immediate text-based score, section feedback, and practical next steps." />
    <Panel title="Upload your resume" caption="PDF, DOCX, or TXT · max 10 MB · your file is private to your account.">
      <div className="upload-grid">
        <button className={`dropzone ${uploading ? 'active' : ''}`} type="button" disabled={uploading} onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files[0]); }}>
          {uploading ? <Loader2 className="spin" size={30} /> : <UploadCloud size={34} />}
          <strong>{uploading ? 'Extracting text and scoring…' : 'Drag & drop your resume here'}</strong>
          <span>or choose a file from this device</span>
          <span className="btn btn-primary btn-sm">{uploading ? 'Please wait' : 'Browse files'}</span>
          <input ref={inputRef} className="visually-hidden" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={(event) => void upload(event.target.files?.[0])} />
        </button>
        <div className="upload-options"><Field label="Target role (optional)"><input className="input" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} placeholder="e.g. Product Designer" /></Field><Field label="Job description (optional)" hint="When supplied, the initial analysis also compares your resume with this role."><textarea className="textarea" value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="Paste the real job description…" /></Field><Notice>Scores describe extracted text signals. They do not predict an interview or reproduce a company ATS.</Notice></div>
      </div>
      {error && <div className="inline-error"><AlertCircle size={15} />{error}</div>}
    </Panel>

    <Panel title="Saved resumes" caption={`${resumes.length} saved ${resumes.length === 1 ? 'resume' : 'resumes'}`}>
      {loading ? <div className="loading-state"><span className="spinner" /> Loading resumes…</div> : loadError ? <Notice tone="error">{loadError} <button className="text-link" onClick={() => void refresh()}>Try again</button></Notice> : resumes.length ? <div className="resume-list">{resumes.map((resume) => <div className="resume-row" key={resume.id}><span className="resume-row-icon"><FileText size={19} /></span><span className="resume-row-main"><strong>{resume.fileName}</strong><small>Uploaded {new Date(resume.uploadedAt).toLocaleString()} · {(resume.fileSize / 1024).toFixed(0)} KB</small></span><div className="resume-row-actions"><Link className="btn btn-primary btn-sm" to={`/analyze/${resume.id}`}>View analysis <ArrowRight size={13} /></Link><button className="icon-button danger-icon" title={`Delete ${resume.fileName}`} aria-label={`Delete ${resume.fileName}`} onClick={() => void remove(resume)}><Trash2 size={15} /></button></div></div>)}</div> : <EmptyState icon={FileText} title="No resumes uploaded" description="Start by choosing a PDF, DOCX, or TXT resume above." action={<Button onClick={() => inputRef.current?.click()}><Plus size={15} /> Choose resume</Button>} />}
    </Panel>
  </>;
}
