import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  caption,
  action,
  children,
  className = '',
}: {
  title?: string;
  caption?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || caption || action) && (
        <div className="panel-title-row">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {caption && <p className="panel-caption">{caption}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  children,
  hint,
  className = '',
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={`field ${className}`}>
      <label>{label}</label>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

export function Notice({
  children,
  tone = 'info',
}: {
  children: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'error';
}) {
  return <div className={`notice ${tone === 'info' ? '' : tone}`}>{children}</div>;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div>
        {Icon && <Icon size={26} className="empty-state-icon" />}
        <strong className="empty-state-title">{title}</strong>
        <p>{description}</p>
        {action && <div className="empty-state-action">{action}</div>}
      </div>
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
}) {
  return (
    <button className={`btn btn-${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Metric({
  icon: Icon,
  value,
  label,
  tone = 'violet',
  note,
}: {
  icon: LucideIcon;
  value: string | number;
  label: string;
  tone?: 'blue' | 'violet' | 'green' | 'orange';
  note?: string;
}) {
  return (
    <div className="metric-card">
      <span className={`metric-icon ${tone}`}><Icon size={21} /></span>
      <span><strong className="metric-value">{value}</strong><small className="metric-label">{label}</small></span>
      {note && <span className="metric-note">{note}</span>}
    </div>
  );
}

export function scoreLabel(score: number) {
  if (score >= 85) return 'Strong';
  if (score >= 70) return 'Developing';
  return 'Needs attention';
}

export function userStorageKey(userId: string | undefined, key: string) {
  return `careerlens:${userId || 'local'}:${key}`;
}

export function readUserStorage<T>(userId: string | undefined, key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(userStorageKey(userId, key));
    return saved ? JSON.parse(saved) as T : fallback;
  } catch {
    return fallback;
  }
}

export function writeUserStorage(userId: string | undefined, key: string, value: unknown) {
  localStorage.setItem(userStorageKey(userId, key), JSON.stringify(value));
}

export function clearUserStorage(userId: string | undefined) {
  const prefix = `careerlens:${userId || 'local'}:`;
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(prefix)) localStorage.removeItem(key);
  }
}
