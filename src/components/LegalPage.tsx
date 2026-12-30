import Link from 'next/link';
import type { ReactNode } from 'react';
import { Brand } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="legal-shell">
      <style>{`
        .legal-shell { min-height: 100vh; background: var(--bg); color: var(--text); }
        .legal-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px clamp(18px, 4vw, 48px); border-bottom: 1px solid var(--line); background: var(--card); }
        .legal-brand { text-decoration: none; color: inherit; display: inline-flex; }
        .legal-actions { display: flex; align-items: center; gap: 10px; }
        .legal-main { max-width: 880px; margin: 0 auto; padding: clamp(28px, 5vw, 56px) 20px 64px; }
        .legal-main h1 { margin: 6px 0 8px; font-size: clamp(28px, 4vw, 40px); line-height: 1.1; letter-spacing: -0.02em; }
        .legal-updated { margin: 0 0 22px; color: var(--muted); font-size: 13px; }
        .legal-card { padding: clamp(20px, 3vw, 34px); line-height: 1.7; }
        .legal-card h2 { margin: 26px 0 8px; font-size: 18px; line-height: 1.3; }
        .legal-card h2:first-child { margin-top: 0; }
        .legal-card h3 { margin: 18px 0 6px; font-size: 15px; }
        .legal-card p { margin: 0 0 12px; color: var(--muted); font-size: 14px; }
        .legal-card ul, .legal-card ol { margin: 0 0 14px; padding-left: 22px; color: var(--muted); font-size: 14px; }
        .legal-card li { margin: 5px 0; }
        .legal-card strong { color: var(--text); }
        .legal-card a { color: var(--blue-dark); font-weight: 600; }
        .legal-nav { display: flex; flex-wrap: wrap; gap: 10px 18px; margin-top: 22px; font-size: 13px; }
        .legal-nav a { color: var(--blue-dark); font-weight: 700; text-decoration: none; }
        .legal-nav a:hover { text-decoration: underline; }
        .legal-footer { margin: 18px 0 0; color: var(--muted); font-size: 12.5px; text-align: center; line-height: 1.7; }
        .legal-footer a { color: var(--blue-dark); font-weight: 600; }
        @media (max-width: 620px) { .legal-top { align-items: flex-start; flex-direction: column; } }
      `}</style>
      <header className="legal-top">
        <Link href="/login" className="legal-brand" aria-label="SimplyHR home">
          <Brand subtitle="Legal & trust" />
        </Link>
        <div className="legal-actions">
          <ThemeToggle compact />
          <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
        </div>
      </header>
      <main className="legal-main">
        <p className="eyebrow">Legal & trust</p>
        <h1>{title}</h1>
        {updated ? <p className="legal-updated">Last updated: {updated}</p> : null}
        <article className="card card-pad legal-card">{children}</article>
        <nav className="legal-nav" aria-label="Legal pages">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
          <Link href="/security">Security & Data Handling</Link>
          <Link href="/login">Sign in</Link>
        </nav>
        <p className="legal-footer">
          SimplyHR by LinkCore XYZ · <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a> ·{' '}
          <a href="https://www.linkcore.xyz" target="_blank" rel="noreferrer">linkcore.xyz</a>
        </p>
      </main>
    </div>
  );
}
