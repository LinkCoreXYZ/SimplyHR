import type { Metadata } from 'next';
import { BadgeCheck, CalendarClock, Gift, UsersRound } from 'lucide-react';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/Logo';
import { SignupForm } from '@/components/SignupForm';
import { ThemeToggle } from '@/components/ThemeToggle';
import { getSession } from '@/lib/auth';

export const metadata: Metadata = { title: 'Create a business account' };
export const dynamic = 'force-dynamic';

export default async function SignupPage() {
  const session = await getSession();
  if (session) {
    if (session.role === 'owner') redirect('/owner');
    if (session.role === 'admin') redirect('/admin');
    redirect('/staff');
  }

  return (
    <main className="login-page">
      <div className="theme-floating"><ThemeToggle compact /></div>
      <style>{`
        .login-card { width: 100%; max-width: 470px; padding: 34px; border: 1px solid var(--line); border-radius: 26px; background: var(--card); box-shadow: 0 24px 60px -34px rgba(20, 35, 63, 0.35); }
        .login-copyright { text-align: center; line-height: 1.7; padding: 0 12px; }
        @media (max-width: 900px) { .signup-panel { padding-top: 34px; padding-bottom: 70px; } }
      `}</style>
      <section className="login-showcase">
        <div className="showcase-orbit orbit-one" aria-hidden="true" />
        <div className="showcase-orbit orbit-two" aria-hidden="true" />
        <div className="showcase-dots" aria-hidden="true" />
        <div className="showcase-inner">
          <Brand theme="dark" large />
          <div className="showcase-copy">
            <span className="showcase-pill">Free for teams up to 15</span>
            <p className="showcase-tagline"><Gift size={26} /> Everything you need to run HR, without a card</p>
          </div>
          <ul className="showcase-features">
            <li>
              <span className="feature-icon"><UsersRound size={19} /></span>
              <div><strong>15 staff members free</strong><span>Add your whole team, with roles, profiles, and logins.</span></div>
            </li>
            <li>
              <span className="feature-icon"><CalendarClock size={19} /></span>
              <div><strong>Your rules, your calendar</strong><span>Set working days, shift hours, breaks, overtime, time zone, and currency.</span></div>
            </li>
            <li>
              <span className="feature-icon"><BadgeCheck size={19} /></span>
              <div><strong>More than attendance</strong><span>Leave, payroll, holidays, hiring, onboarding, performance, assets, and documents.</span></div>
            </li>
          </ul>
        </div>
      </section>
      <section className="login-panel signup-panel">
        <div className="login-card">
          <div className="login-mobile-brand"><Brand subtitle="HR workspace" /></div>
          <p className="eyebrow">Get started</p>
          <h2>Create your business account</h2>
          <SignupForm />
        </div>
        <p className="login-copyright">
          Support: <a href="mailto:info@linkcore.xyz" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>info@linkcore.xyz</a>
          <br />
          <a href="/privacy" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Privacy Policy</a> · <a href="/terms" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Terms of Service</a> · <a href="/security" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Security</a>
        </p>
      </section>
    </main>
  );
}
