import type { Metadata } from 'next';
import { CalendarCheck2, Clock3, ShieldCheck, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoginForm } from '@/components/LoginForm';
import { getSession } from '@/lib/auth';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    if (session.role === 'owner') redirect('/owner');
    if (session.role === 'admin') redirect('/admin');
    redirect('/staff');
  }

  return (
    <main className="login-page">
      <div className="theme-floating">
        <ThemeToggle compact />
      </div>
      <style>{`
        .login-card { width: 100%; max-width: 440px; padding: 34px; border: 1px solid var(--line); border-radius: 26px; background: var(--card); box-shadow: 0 24px 60px -34px rgba(20, 35, 63, 0.35); }
        .login-signup-link { margin: 18px 0 0; text-align: center; color: var(--muted); font-size: 14px; }
        .login-signup-link a { color: var(--blue-dark); font-weight: 700; text-decoration: none; }
        .login-signup-link a:hover { text-decoration: underline; }
        .login-copyright { text-align: center; line-height: 1.7; padding: 0 12px; }
        .login-copyright a { color: var(--blue-dark); font-weight: 700; text-decoration: none; }
        .showcase-copy p.showcase-tagline { display: flex; align-items: center; gap: 10px; margin-top: 24px; color: rgba(236, 241, 252, 0.82); font-size: clamp(17px, 1.7vw, 21px); line-height: 1.4; }
        .showcase-tagline svg { flex: none; width: 1.3em; height: 1.3em; color: #ff9fa3; }
        .login-card .login-form { margin-top: 20px; }
        @media (max-width: 1000px) { .showcase-copy p.showcase-tagline { margin-top: 16px; font-size: 15px; } }
        @media (max-width: 560px) { .showcase-copy p.showcase-tagline { margin-top: 12px; font-size: 14px; } }
      `}</style>
      <section className="login-showcase">
        <div className="showcase-orbit orbit-one" aria-hidden="true" />
        <div className="showcase-orbit orbit-two" aria-hidden="true" />
        <div className="showcase-dots" aria-hidden="true" />
        <div className="showcase-inner">
          <Brand theme="dark" large />
          <div className="showcase-copy">
            <span className="showcase-pill">HR for growing businesses</span>
            <p className="showcase-tagline">
              <ShieldCheck size={26} /> One private workspace for your people and payroll
            </p>
          </div>

          <ul className="showcase-features">
            <li>
              <span className="feature-icon"><UsersRound size={19} /></span>
              <div>
                <strong>Start free with up to 15 staff members</strong>
                <span>Add your team, then set working hours, holidays, overtime, time zone, and currency.</span>
              </div>
            </li>
            <li>
              <span className="feature-icon"><Clock3 size={19} /></span>
              <div>
                <strong>Attendance that works on any phone</strong>
                <span>One-tap clock-in, breaks, late tracking, and clear monthly records.</span>
              </div>
            </li>
            <li>
              <span className="feature-icon"><CalendarCheck2 size={19} /></span>
              <div>
                <strong>Leave, payroll, hiring, and growth</strong>
                <span>From job openings and onboarding to salary sheets and performance reviews.</span>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-brand"><Brand subtitle="HR workspace" /></div>
          <p className="eyebrow">Welcome back</p>
          <h2>Sign in to your workspace</h2>
          <LoginForm />
          <p className="login-signup-link">
            New to SimplyHR? <Link href="/signup">Create a business account</Link>
          </p>
        </div>
        <p className="login-copyright">
          SimplyHR by LinkCore · Support: <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>
          <br />
          <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a> · <a href="/security">Security</a>
          <br />
          <a href="https://www.linkcore.xyz" target="_blank" rel="noreferrer">linkcore.xyz</a>
        </p>
      </section>
    </main>
  );
}
