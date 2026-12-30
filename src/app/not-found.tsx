import Link from 'next/link';
import { LogoMark } from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found-card">
        <LogoMark size={76} />
        <p className="eyebrow">404</p>
        <h1>This page is not here</h1>
        <p>The link may be old, or the page may have moved. Go back to your workspace and try again.</p>
        <Link href="/" className="btn btn-primary">
          Back to SimplyHR
        </Link>
      </div>
    </main>
  );
}
