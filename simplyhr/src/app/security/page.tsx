import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Security & Data Handling' };

export default function SecurityPage() {
  return (
    <LegalPage title="Security & Data Handling" updated="30 December 2026">
      <h2>How SimplyHR protects your workspace</h2>
      <p>
        SimplyHR stores HR data for many businesses. Each business has a private workspace, and the app checks your
        session and company before it returns any record. We design the service to keep data separate and to collect
        only what is needed.
      </p>

      <h2>Access control</h2>
      <ul>
        <li>Admins and staff each have their own login.</li>
        <li>Staff see only their own attendance, leave, profile, documents, assets, reviews, and tasks.</li>
        <li>Admin routes check the session and company on the server before they return or change data.</li>
        <li>Passwords are stored as secure hashes, not as plain text.</li>
      </ul>

      <h2>Hosting and encryption</h2>
      <ul>
        <li>SimplyHR runs on Vercel, and the database runs on Neon PostgreSQL.</li>
        <li>Traffic between your browser and the app uses HTTPS.</li>
        <li>Database connections use encrypted transport where the provider supports it.</li>
        <li>Secrets and database keys are stored as encrypted environment variables.</li>
      </ul>

      <h2>Documents and cloud drive links</h2>
      <p>
        To keep the app fast and light, we recommend storing documents in Google Drive, OneDrive, Dropbox, or your
        own file server and adding a link in SimplyHR. SimplyHR stores the link, title, type, expiry date, and notes.
        It does not download or store the file. Your storage provider controls the file, its backups, and its sharing
        settings. Check that each link is limited to the right people before you share it.
      </p>

      <h2>Backups and retention</h2>
      <p>
        Our hosting and database providers keep backups as part of their managed service. We keep workspace data
        while the account is active. When a business asks us to close its workspace, we delete or anonymise its data
        within a reasonable time, except where the law requires us to keep it.
      </p>

      <h2>What you can do</h2>
      <ul>
        <li>Use a strong, unique password and sign out on shared devices.</li>
        <li>Deactivate staff who leave so they can no longer sign in.</li>
        <li>Review admin accounts from time to time.</li>
        <li>Share drive links only with the intended audience.</li>
        <li>Do not add national ID numbers, bank details, or health data unless you truly need them.</li>
      </ul>

      <h2>Report a security issue</h2>
      <p>
        If you find a security problem, email <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a> with the
        details. Please do not test against real customer data or disrupt the service. We will review your report
        and reply as soon as we can.
      </p>

      <h2>More information</h2>
      <p>
        Read our <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Service</a> for more about how
        we handle data and the rules for using SimplyHR.
      </p>
    </LegalPage>
  );
}
