import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from './store/auth';
import { CareerLayout } from './components/CareerLayout';

const Home = lazy(() => import('./pages/Home').then((module) => ({ default: module.Home })));
const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const Register = lazy(() => import('./pages/Register').then((module) => ({ default: module.Register })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const AnalyzerCenter = lazy(() => import('./pages/AnalyzerCenter').then((module) => ({ default: module.AnalyzerCenter })));
const Analyze = lazy(() => import('./pages/Analyze').then((module) => ({ default: module.Analyze })));
const ResumeLibrary = lazy(() => import('./pages/ResumeLibrary').then((module) => ({ default: module.ResumeLibrary })));
const JobMatcher = lazy(() => import('./pages/JobMatcher').then((module) => ({ default: module.JobMatcher })));
const ResumeBuilder = lazy(() => import('./pages/ResumeBuilder').then((module) => ({ default: module.ResumeBuilder })));
const AIImprover = lazy(() => import('./pages/CareerTools').then((module) => ({ default: module.AIImprover })));
const SkillGap = lazy(() => import('./pages/CareerTools').then((module) => ({ default: module.SkillGap })));
const InterviewPractice = lazy(() => import('./pages/CareerTools').then((module) => ({ default: module.InterviewPractice })));
const Applications = lazy(() => import('./pages/ExtendedTools').then((module) => ({ default: module.Applications })));
const CareerRoadmap = lazy(() => import('./pages/ExtendedTools').then((module) => ({ default: module.CareerRoadmap })));
const ProfileAnalyzer = lazy(() => import('./pages/ExtendedTools').then((module) => ({ default: module.ProfileAnalyzer })));
const ProjectAnalyzer = lazy(() => import('./pages/ExtendedTools').then((module) => ({ default: module.ProjectAnalyzer })));
const Settings = lazy(() => import('./pages/ExtendedTools').then((module) => ({ default: module.Settings })));
const TruthChecker = lazy(() => import('./pages/TruthChecker').then((module) => ({ default: module.TruthChecker })));
const CareerWriting = lazy(() => import('./pages/CareerWriting').then((module) => ({ default: module.CareerWriting })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy').then((module) => ({ default: module.PrivacyPolicy })));

function ProtectedRoute() {
  const { user, isInitializing } = useAuthStore();
  if (isInitializing) return <div className="auth-loading"><Loader2 className="spin" size={24} /> Preparing your workspace…</div>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const loadUser = useAuthStore((state) => state.loadUser);
  useEffect(() => { void loadUser(); }, [loadUser]);
  return <Suspense fallback={<div className="auth-loading"><Loader2 className="spin" size={24} /> Loading CareerLens…</div>}><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/privacy" element={<PrivacyPolicy />} />
    <Route element={<ProtectedRoute />}>
      <Route element={<CareerLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/resumes" element={<ResumeLibrary />} />
        <Route path="/analyze" element={<AnalyzerCenter />} />
        <Route path="/analyze/:resumeId" element={<Analyze />} />
        <Route path="/results/:resumeId" element={<Analyze />} />
        <Route path="/jobs" element={<JobMatcher />} />
        <Route path="/builder" element={<ResumeBuilder />} />
        <Route path="/improver" element={<AIImprover />} />
        <Route path="/truth-check" element={<TruthChecker />} />
        <Route path="/writing" element={<CareerWriting />} />
        <Route path="/skills" element={<SkillGap />} />
        <Route path="/interviews" element={<InterviewPractice />} />
        <Route path="/projects" element={<ProjectAnalyzer />} />
        <Route path="/roadmap" element={<CareerRoadmap />} />
        <Route path="/applications" element={<Applications />} />
        <Route path="/profile" element={<ProfileAnalyzer />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>;
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
