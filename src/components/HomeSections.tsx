import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  Coins,
  FileText,
  Globe2,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import { Brand } from '@/components/Logo';

const FEATURES = [
  [UsersRound, 'Team & profiles', 'Keep roles, contact details, emergency contacts, salary basics and documents in one staff record.'],
  [Clock3, 'Attendance & breaks', 'One-tap clock-in from any phone. Late marks, breaks and overtime follow the rules you set.'],
  [CalendarDays, 'Leave & holidays', 'Staff request leave, admins approve or reject it, and everyone can see who is out today.'],
  [WalletCards, 'Payroll', 'Build salary sheets from real attendance, add bonuses or deductions, and export a clean CSV.'],
  [BriefcaseBusiness, 'Hiring & onboarding', 'Track candidates, manage job openings and give new joiners a clear onboarding checklist.'],
  [BarChart3, 'Records & reports', 'Reviews, assets, documents, announcements and HR exports stay together in one workspace.'],
] as const;

const SETUP_ROWS = [
  [Globe2, 'Time zone', 'Your local dates and times'],
  [Coins, 'Currency', 'Your currency on salary sheets'],
  [CalendarDays, 'Work schedule', 'Your week, shift and overtime rules'],
  [ShieldCheck, 'Access', 'Owner, admin and staff roles'],
] as const;

const RULES = [
  ['Settings that fit your business', 'Choose your time zone, currency, work schedule and access roles. Dates, attendance and salary sheets follow your choice.'],
  ['A work schedule you control', 'Pick working days, shift hours, breaks, late grace and overtime rate. Weekends and holidays are respected.'],
  ['Clear roles for owners, admins and staff', 'Admins run their own workspace. Staff see only their own attendance, leave and profile.'],
  ['Mobile-first for the whole team', 'No app store needed. Add SimplyHR to a phone home screen and clock in with one tap.'],
] as const;

const FREE_PLAN = [
  'Up to 15 staff members',
  'Attendance, leave and holidays',
  'Payroll with CSV export',
  'Hiring, onboarding and HR records',
  'Your time zone, currency and work schedule',
  'Mobile-friendly staff workspace',
];

const PREMIUM_PLAN = [
  'Everything in the Free plan',
  'Unlimited staff members',
  'Multiple office locations',
  'Same private workspace and features',
  'Manual review by the LinkCore XYZ team',
];

export function HomeSections() {
  return (
    <>
      <section className="landing-section" id="features">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Everything in one place</p>
            <h2>The daily work of HR, without the busywork.</h2>
            <p>Replace scattered spreadsheets and chat messages with one clear workspace for admins and staff.</p>
          </div>
          <div className="landing-feature-grid">
            {FEATURES.map(([Icon, title, text]) => (
              <article className="landing-card" key={title}>
                <span className="landing-feature-icon"><Icon size={21} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-section-alt" id="how-it-works">
        <div className="landing-wrap landing-split">
          <div>
            <div className="landing-heading" style={{ marginBottom: 0 }}>
              <p className="landing-eyebrow">Built around your business</p>
              <h2>Your rules. Your calendar. Your team.</h2>
              <p>
                Every business works differently. Set up SimplyHR once to match how your team really works, and let
                the app handle the rest.
              </p>
            </div>
            <ul className="landing-check-list">
              {RULES.map(([title, text]) => (
                <li key={title}>
                  <span><Check size={14} /></span>
                  <div><strong>{title}</strong><p>{text}</p></div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="landing-setup">
            <h3>One setup, applied everywhere</h3>
            <p>Company settings are the single source of truth for admins and staff.</p>
            {SETUP_ROWS.map(([Icon, label, value]) => (
              <div className="landing-setup-row" key={label}>
                <div><Icon size={18} /><span>{label}</span></div>
                <strong>{value}</strong>
              </div>
            ))}
          </aside>
        </div>
      </section>

      <section className="landing-section" id="pricing">
        <div className="landing-wrap">
          <div className="landing-heading center">
            <p className="landing-eyebrow">Simple pricing</p>
            <h2>Start free. Unlock premium with a donation.</h2>
            <p>Every core feature is included from day one. Premium is unlocked by donation, not by purchase.</p>
          </div>
          <div className="landing-price-grid">
            <article className="landing-price">
              <div className="landing-price-name">Free <span className="landing-price-tag">For new teams</span></div>
              <p className="landing-price-amount">Free</p>
              <p className="landing-price-note">For up to 15 staff members and one office. No card needed.</p>
              <ul>
                {FREE_PLAN.map((item) => <li key={item}><Check size={16} /> {item}</li>)}
              </ul>
              <Link className="landing-btn landing-btn-outline" href="/signup">
                Create a free account
              </Link>
            </article>
            <article className="landing-price featured">
              <div className="landing-price-name">Premium <span className="landing-price-tag">For growing teams</span></div>
              <p className="landing-price-amount">BDT 3,500</p>
              <p className="landing-price-note">Donate BDT 3,500 or more to unlock premium for 365 days. No automatic renewal.</p>
              <ul>
                {PREMIUM_PLAN.map((item) => <li key={item}><Check size={16} /> {item}</li>)}
              </ul>
              <Link className="landing-btn landing-btn-primary" href="/signup">
                Donate to unlock <ArrowRight size={16} />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="landing-section landing-section-alt" id="security">
        <div className="landing-wrap">
          <div className="landing-heading center">
            <p className="landing-eyebrow">Private by design</p>
            <h2>Your team&apos;s information stays in your workspace.</h2>
          </div>
          <div className="landing-trust">
            <article className="landing-card">
              <span className="landing-feature-icon"><ShieldCheck size={21} /></span>
              <h3>Separate, private workspaces</h3>
              <p>Each business has its own data, admins and staff. Staff only see their own records.</p>
            </article>
            <article className="landing-card">
              <span className="landing-feature-icon"><Globe2 size={21} /></span>
              <h3>Safe sign-in</h3>
              <p>Passwords are hashed, sessions use secure cookies, and sensitive pages require the right role.</p>
            </article>
            <article className="landing-card">
              <span className="landing-feature-icon"><FileText size={21} /></span>
              <h3>Clear policies</h3>
              <p>
                Read our <Link href="/privacy">Privacy Policy</Link>, <Link href="/terms">Terms of Service</Link> and{' '}
                <Link href="/security">Security</Link> page at any time.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-wrap">
          <div className="landing-cta">
            <div>
              <h2>Ready to bring your HR into one place?</h2>
              <p>Create your business account, add your team, and set your rules in a few minutes.</p>
            </div>
            <div className="landing-cta-actions">
              <Link className="landing-btn landing-btn-light landing-btn-lg" href="/signup">
                Start free <ArrowRight size={17} />
              </Link>
              <Link className="landing-btn landing-btn-ghost-dark landing-btn-lg" href="/login">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-inner">
          <Link href="/" aria-label="SimplyHR home" style={{ textDecoration: 'none' }}>
            <Brand subtitle="People operations" />
          </Link>
          <nav className="landing-footer-links" aria-label="Footer navigation">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/security">Security</Link>
            <a href="https://github.com/LinkCoreXYZ/SimplyHR" target="_blank" rel="noreferrer">Source code</a>
            <Link href="/login">Sign in</Link>
          </nav>
          <p className="landing-footer-note">
            © {new Date().getFullYear()} SimplyHR by{' '}
            <a href="https://www.linkcore.xyz" target="_blank" rel="noreferrer">LinkCore XYZ</a>. Support:{' '}
            <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>
          </p>
        </div>
      </footer>
    </>
  );
}