'use client';

import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, LoaderCircle, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

export function SignupForm() {
  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError('');
    if (companyName.trim().length < 2) return setError('Enter your company name.');
    if (name.trim().length < 2) return setError('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Create a password with at least 8 characters.');

    setLoading(true);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName, name, email, password }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; redirect?: string; error?: string } | null;
      if (!response.ok || !data?.ok) {
        setError(data?.error || 'We could not create your account. Please try again.');
        setLoading(false);
        return;
      }
      window.location.href = data.redirect || '/admin';
    } catch {
      setError('You seem to be offline. Check your connection and try again.');
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={onSubmit} noValidate>
      {error ? (
        <div className="form-alert" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="signup-company">Company name</label>
        <div className="input-with-icon">
          <input
            id="signup-company"
            type="text"
            placeholder="e.g. Meghna Traders"
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
            style={{ paddingRight: 44 }}
            autoFocus
            required
          />
          <span className="input-icon-btn" aria-hidden="true"><Building2 size={18} /></span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="signup-name">Your full name</label>
        <div className="input-with-icon">
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            style={{ paddingRight: 44 }}
            required
          />
          <span className="input-icon-btn" aria-hidden="true"><UserRound size={18} /></span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="signup-email">Work email</label>
        <input
          id="signup-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="signup-password">Password</label>
        <div className="input-with-icon">
          <input
            id="signup-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <button
            type="button"
            className="input-icon-btn"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-lg login-submit" disabled={loading}>
        {loading ? (
          <><LoaderCircle size={19} className="spin" /> Creating your workspace…</>
        ) : (
          <>Create free business account <ArrowRight size={19} /></>
        )}
      </button>

      <div className="login-help">
        <Building2 size={15} />
        <span>Free plan: up to 15 staff members, all HR tools, and your company logo. No card needed.</span>
      </div>

      <p style={{ margin: '2px 0 0', textAlign: 'center', color: 'var(--muted)', fontSize: 12.5, lineHeight: 1.6 }}>
        By creating an account, you agree to our <Link href="/terms" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Terms of Service</Link> and <Link href="/privacy" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Privacy Policy</Link>.
      </p>

      <p style={{ margin: '2px 0 0', textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
        Already have an account? <Link href="/login" style={{ color: 'var(--blue-dark)', fontWeight: 700, textDecoration: 'none' }}>Sign in</Link>
      </p>
    </form>
  );
}
