import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Terms of Service' };
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="30 December 2026">
      <h2>1. Agreement</h2>
      <p>
        These terms govern your use of SimplyHR, an HR workspace operated by LinkCore XYZ. By creating an account or
        using the service, you agree to these terms. If you use SimplyHR for a business, you confirm that you may
        accept these terms for that business.
      </p>

      <h2>2. Accounts and access</h2>
      <ul>
        <li>You must give true and complete account information and keep it up to date.</li>
        <li>You are responsible for your login details and for all activity under your account.</li>
        <li>Business admins decide which staff can join and what they can see.</li>
        <li>Tell us at <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a> if you believe an account is compromised.</li>
      </ul>

      <h2>3. Free plan and Premium</h2>
      <p>
        The free plan includes up to 15 staff members and one office location. Premium is a one-time donation of
        BDT 3,500 and stays active for 365 days after the LinkCore XYZ team verifies the donation. Premium removes the
        employee limit and allows multiple office locations. Premium does not renew automatically. If it ends, the
        workspace returns to the free plan, and existing data stays available.
      </p>

      <h2>4. Acceptable use</h2>
      <ul>
        <li>Do not break the law, harm others, or use SimplyHR to store or share illegal content.</li>
        <li>Do not try to access another business’s workspace or data.</li>
        <li>Do not probe, overload, or disrupt the service, or bypass usage limits.</li>
        <li>Do not upload malware or use the service to send spam.</li>
        <li>Do not resell or copy the service without our written permission.</li>
      </ul>

      <h2>5. Business data and documents</h2>
      <p>
        Your business keeps ownership of the data it adds. You give LinkCore XYZ permission to host and process that
        data only to provide and support SimplyHR. You are responsible for the accuracy, lawfulness, and sharing
        permissions of your data. When you add a cloud drive link, the file stays in your own storage account. We
        do not control that file or its availability.
      </p>

      <h2>6. Privacy</h2>
      <p>
        Our <a href="/privacy">Privacy Policy</a> explains how we collect and use personal data. It forms part of
        these terms.
      </p>

      <h2>7. Service availability and changes</h2>
      <p>
        We work to keep SimplyHR available and secure, but we do not promise uninterrupted service. We may change
        or stop features, or schedule maintenance, with reasonable notice where possible. We may suspend an account
        that breaks these terms or creates a security risk.
      </p>

      <h2>8. Disclaimers</h2>
      <p>
        SimplyHR helps you manage HR records, attendance, and payroll calculations. It does not provide legal,
        tax, or accounting advice. You must check payroll and other results against the law and your own records
        before using them. The service is provided “as is” and “as available” to the extent the law allows.
      </p>

      <h2>9. Limitation of liability</h2>
      <p>
        To the extent the law allows, LinkCore XYZ is not liable for indirect or consequential loss, loss of profit, or
        loss of data caused by your use of the service. Our total liability for any claim is limited to the amount
        you paid us in the 12 months before the claim. Nothing in these terms limits rights that cannot be limited
        by law.
      </p>

      <h2>10. Ending use</h2>
      <p>
        You may stop using SimplyHR at any time. A business admin can ask us to close the workspace. We may keep
        limited records where the law requires it. Sections about data ownership, disclaimers, and liability
        continue after the account ends.
      </p>

      <h2>11. Governing law</h2>
      <p>
        These terms are governed by the laws of Bangladesh. If a dispute arises, the courts of Bangladesh have
        jurisdiction, unless a mandatory law in your country gives you another right.
      </p>

      <h2>12. Contact</h2>
      <p>
        Questions about these terms? Email <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a> or visit{' '}
        <a href="https://www.linkcore.xyz" target="_blank" rel="noreferrer">linkcore.xyz</a>.
      </p>
    </LegalPage>
  );
}
