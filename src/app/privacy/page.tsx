import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="30 December 2026">
      <h2>1. Who we are</h2>
      <p>
        SimplyHR is an HR workspace operated by LinkCore XYZ (“we”, “us”). This policy explains how we
        handle personal data when you use SimplyHR at <a href="https://simplyhr.linkcore.xyz">simplyhr.linkcore.xyz</a>.
        For privacy questions, write to <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>.
      </p>

      <h2>2. Your role and our role</h2>
      <p>
        Each business that creates a SimplyHR workspace controls the data it adds. The business decides which
        employees, documents, attendance records, and payroll details to store. LinkCore XYZ processes that data only
        to provide the service and to follow the business’s instructions. For account and billing data, LinkCore XYZ
        acts as the controller.
      </p>

      <h2>3. Data we collect</h2>
      <ul>
        <li><strong>Account data:</strong> company name, your name, work email, password hash, role, and support messages.</li>
        <li><strong>Employee data:</strong> names, emails, phone numbers, job title, department, joining date, salary, profile photo, and the details your business chooses to add.</li>
        <li><strong>Work records:</strong> attendance, breaks, leave requests, payroll entries, holidays, announcements, hiring, onboarding, performance, training, assets, and document records.</li>
        <li><strong>Document links:</strong> document title, type, expiry date, notes, and any cloud-storage link your business adds. We store the link only. We do not store or open the file behind the link.</li>
        <li><strong>Technical data:</strong> basic logs such as IP address, browser type, and request time, used to keep the service secure and reliable.</li>
      </ul>

      <h2>4. How we use data</h2>
      <ul>
        <li>To create and run your workspace and let admins and staff sign in.</li>
        <li>To calculate attendance, leave, and payroll using your company settings.</li>
        <li>To show records to the right people in your business.</li>
        <li>To verify Premium donations and provide support.</li>
        <li>To protect the service, prevent abuse, and fix errors.</li>
      </ul>

      <h2>5. Sharing and service providers</h2>
      <p>
        We do not sell personal data. We share data only with providers that help us run SimplyHR, such as cloud
        hosting and database providers, and only as needed to provide the service. We may also disclose data if the
        law requires it or to protect the rights and safety of our users.
      </p>

      <h2>6. Cloud drive links</h2>
      <p>
        SimplyHR lets your business store a link to a document in Google Drive, OneDrive, Dropbox, or another
        storage service instead of uploading the file. The file stays in your storage account and is governed by
        that provider’s terms and privacy policy. Anyone who can open the link may see the file, so set the correct
        sharing permissions in your storage account.
      </p>

      <h2>7. Cookies and local storage</h2>
      <p>
        We use a secure sign-in cookie to keep you signed in. The app also uses browser storage for your theme
        choice and offline app shell. We do not use advertising cookies.
      </p>

      <h2>8. Data retention</h2>
      <p>
        We keep workspace data while the business account is active. A business admin can delete records at any
        time. To close a workspace or ask for deletion, contact <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>.
        We may keep limited records where the law requires it.
      </p>

      <h2>9. Security</h2>
      <p>
        We use encrypted connections, private workspaces, role-based access, and hashed passwords. No system is
        fully secure. Please use a strong password and tell us at <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>
        if you think your account is at risk. See our <a href="/security">Security & Data Handling</a> page for more.
      </p>

      <h2>10. Your rights</h2>
      <p>
        Depending on where you live, you may ask for access, correction, deletion, or a copy of your personal data.
        Staff should contact their employer first, because the employer controls the workspace data. You can also
        contact us at <a href="mailto:info@linkcore.xyz">info@linkcore.xyz</a>. We will respond within a reasonable time.
      </p>

      <h2>11. Children</h2>
      <p>
        SimplyHR is for businesses and working adults. It is not intended for children under 16. A business should
        not add a child’s personal data unless the law allows it and the business has the needed consent.
      </p>

      <h2>12. Changes to this policy</h2>
      <p>
        We may update this policy as the service changes. The date at the top shows the latest version. If a change
        is important, we will tell workspace admins by email or in the app.
      </p>
    </LegalPage>
  );
}
