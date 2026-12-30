'use client';

import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react';
import { useState, type FormEvent } from 'react';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; redirect?: string; error?: string }
        | null;
      if (!response.ok || !data?.ok) {
        setError(data?.error || 'Sign in failed. Please try again.');
        setLoading(false);
        return;
      }
      window.location.href = data.redirect || '/';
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
        <label htmlFor="login-email">Email or mobile number</label>
        <input
          id="login-email"
          name="email"
          type="text"
          inputMode="text"
          autoComplete="username"
          placeholder="you@company.com or mobile number"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoFocus
        />
      </div>

      <div className="field">
        <label htmlFor="login-password">Password</label>
        <div className="input-with-icon">
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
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
          <>
            <LoaderCircle size={19} className="spin" /> Signing in…
          </>
        ) : (
          <>
            Sign in <ArrowRight size={19} />
          </>
        )}
      </button>

      <div className="login-help">
        <LockKeyhole size={15} />
        <span>Staff can sign in with their email or mobile number. Admins use their email. Need help? Write to info@linkcore.xyz.</span>
      </div>
    </form>
  );
}
