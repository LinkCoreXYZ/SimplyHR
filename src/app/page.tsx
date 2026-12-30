import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Brand } from '@/components/Logo';
import { HomeSections } from '@/components/HomeSections';
import { ThemeToggle } from '@/components/ThemeToggle';
import { getSession } from '@/lib/auth';
import './home.css';
import './home-sections.css';

export const metadata: Metadata = {
  title: 'HR, attendance and payroll for growing teams',
  description:
    'SimplyHR brings staff records, attendance, leave, payroll, hiring and documents into one simple workspace. Free for up to 15 staff members.',
};

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    if (session.role === 'owner') redirect('/owner');
    redirect(session.role === 'admin' ? '/admin' : '/staff');
  }

  return (
    <div className="landing">
      <div className="landing-hero-shell">
        <header className="landing-wrap landing-nav-inner">
          <Link href="/" aria-label="SimplyHR home" style={{ textDecoration: 'none' }}>
            <Brand theme="dark" subtitle="People operations" />
          </Link>
          <nav className="landing-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#security">Security</a>
          </nav>
          <div className="landing-nav-actions">
            <ThemeToggle compact />
            <Link className="landing-btn landing-btn-ghost-dark" href="/login">
              Sign in
            </Link>
            <Link className="landing-btn landing-btn-light" href="/signup">
              Start free <ArrowRight size={15} />
            </Link>
          </div>
        </header>

        <section className="landing-wrap landing-hero">
          <div className="landing-hero-copy">
            <span className="landing-pill">
              <Sparkles size={14} /> Free for up to 15 staff members
            </span>
            <h1>
              Run your people ops from one <em>calm place.</em>
            </h1>
            <p>
              SimplyHR brings attendance, leave, payroll, hiring and staff records together — set up for your
              business, in your time zone and currency.
            </p>
            <div className="landing-hero-cta">
              <Link className="landing-btn landing-btn-light landing-btn-lg" href="/signup">
                Create a free account <ArrowRight size={17} />
              </Link>
              <a className="landing-btn landing-btn-ghost-dark landing-btn-lg" href="#features">
                Explore features
              </a>
            </div>
            <ul className="landing-hero-points">
              <li><Check size={15} /> No card needed</li>
              <li><Check size={15} /> Works on mobile</li>
              <li><Check size={15} /> Ready in minutes</li>
            </ul>
          </div>

          <div className="landing-mock" aria-hidden="true">
            <div className="landing-mock-window">
              <div className="landing-mock-head">
                <div>
                  <strong>Today at a glance</strong>
                  <span>Your workspace, always up to date</span>
                </div>
                <span className="landing-mock-badge">Live overview</span>
              </div>
              <div className="landing-mock-stats">
                <div><span>Present</span><strong>12</strong></div>
                <div><span>On leave</span><strong>1</strong></div>
                <div><span>Open roles</span><strong>2</strong></div>
              </div>
              <div className="landing-mock-list">
                <div className="landing-mock-row">
                  <span className="landing-mock-avatar">AR</span>
                  <div><strong>Ayesha Rahman</strong><small>Clocked in at 9:02 AM</small></div>
                  <span className="landing-mock-status green">Working</span>
                </div>
                <div className="landing-mock-row">
                  <span className="landing-mock-avatar" style={{ background: '#fff1d9', color: '#a96100' }}>RH</span>
                  <div><strong>Rafiq Hasan</strong><small>On break since 1:15 PM</small></div>
                  <span className="landing-mock-status amber">On break</span>
                </div>
                <div className="landing-mock-row">
                  <span className="landing-mock-avatar" style={{ background: '#efe8ff', color: '#6440c2' }}>NK</span>
                  <div><strong>Nadia Karim</strong><small>Approved leave today</small></div>
                  <span className="landing-mock-status">On leave</span>
                </div>
              </div>
              <div className="landing-mock-footer">
                <div>
                  <span>This month&apos;s payroll</span>
                  <strong>Salary sheet ready to review</strong>
                </div>
                <em>Preview</em>
              </div>
            </div>
          </div>
        </section>
      </div>

      <HomeSections />
    </div>
  );
}
