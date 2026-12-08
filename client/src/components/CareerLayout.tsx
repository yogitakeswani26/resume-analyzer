import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, Briefcase, BarChart3, ChevronDown,
  FileCheck2, FileText, FolderKanban, Gauge, Home, Lightbulb, Menu, Moon,
  Search, Settings, Sparkles, Sun, Target, UserRound, X, GraduationCap, ShieldCheck, PenLine,
} from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { getThemePreference, setThemePreference, subscribeToThemePreference } from '../lib/theme';

const navigation = [
  { label: 'Overview', to: '/dashboard', icon: Home },
  { label: 'My Resumes', to: '/resumes', icon: FileText },
  { label: 'Resume Analyzer', to: '/analyze', icon: Gauge },
  { label: 'Job Matcher', to: '/jobs', icon: Target },
  { label: 'Resume Builder', to: '/builder', icon: FileCheck2 },
  { label: 'Resume Improver', to: '/improver', icon: Sparkles },
  { label: 'Truth Checker', to: '/truth-check', icon: ShieldCheck },
  { label: 'Cover Letter & Summary', to: '/writing', icon: PenLine },
  { label: 'Skill Gap', to: '/skills', icon: Activity },
  { label: 'Mock Interview', to: '/interviews', icon: UserRound },
  { label: 'Project Analyzer', to: '/projects', icon: FolderKanban },
  { label: 'Career Roadmap', to: '/roadmap', icon: GraduationCap },
  { label: 'Applications', to: '/applications', icon: Briefcase },
  { label: 'Profile Analyzer', to: '/profile', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export function CareerLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const saved = getThemePreference();
    setDark(saved === 'dark');
    document.documentElement.classList.toggle('dark', saved === 'dark');
    return subscribeToThemePreference((theme) => setDark(theme === 'dark'));
  }, []);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => document.querySelector<HTMLInputElement>('.top-search-wrap input')?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  const matches = useMemo(() => navigation.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  ).slice(0, 5), [query]);

  const toggleTheme = () => {
    const next = !dark;
    setThemePreference(next ? 'dark' : 'light');
  };

  const signOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="career-shell">
      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`career-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <NavLink to="/dashboard" className="career-brand" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark"><Briefcase size={22} /></span>
          <span><strong>CareerLens</strong><small>Build. Improve. Get Hired.</small></span>
        </NavLink>
        <button className="sidebar-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={20} /></button>
        <nav className="career-nav" aria-label="Career tools">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/dashboard'} className={({ isActive }) => `career-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-promo">
          <span className="promo-spark"><Sparkles size={17} /></span>
          <strong>Ready for your next opportunity?</strong>
          <p>Use your resume insights to plan the next step.</p>
          <NavLink to="/roadmap" onClick={() => setMobileOpen(false)}>View your roadmap <ArrowRight size={14} /></NavLink>
        </div>
        <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>
          {dark ? <Moon size={17} /> : <Sun size={17} />}
          <span>{dark ? 'Dark theme' : 'Light theme'}</span>
          <span className={`toggle-track ${dark ? 'on' : ''}`}><i /></span>
        </button>
      </aside>

      <div className="career-main">
        <header className="career-topbar">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
          <div className="top-search-wrap">
            <Search size={18} />
            <input
              aria-label="Search CareerLens features"
              placeholder="Search features... (e.g. ATS analysis)"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && matches[0]) { navigate(matches[0].to); setQuery(''); setSearchOpen(false); }
                if (event.key === 'Escape') setSearchOpen(false);
              }}
            />
            <kbd>⌘ K</kbd>
            {searchOpen && query.trim() && (
              <div className="search-results">
                {matches.length ? matches.map((item) => <button key={item.to} onMouseDown={(event) => event.preventDefault()} onClick={() => { navigate(item.to); setQuery(''); setSearchOpen(false); }}><item.icon size={16} />{item.label}<ArrowRight size={14} /></button>) : <p>No matching feature</p>}
              </div>
            )}
          </div>
          <button className="topbar-mobile-theme" onClick={toggleTheme} aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <div className="profile-menu-wrap">
            <button className="profile-trigger" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>
              <span className="profile-avatar">{user?.name?.charAt(0).toUpperCase() || 'C'}</span>
              <span className="profile-copy"><strong>{user?.name || 'CareerLens user'}</strong><small>{user?.email || 'Your career workspace'}</small></span>
              <ChevronDown size={16} />
            </button>
            {profileOpen && <div className="profile-dropdown"><NavLink to="/settings" onClick={() => setProfileOpen(false)}>Account settings</NavLink><button onClick={signOut}>Sign out</button></div>}
          </div>
        </header>
        <main className="career-content" onClick={() => searchOpen && setSearchOpen(false)}><Outlet /></main>
      </div>
    </div>
  );
}
