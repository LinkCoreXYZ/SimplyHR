export type HrFieldType = 'text' | 'textarea' | 'url' | 'date' | 'time' | 'number' | 'select' | 'checkbox' | 'employee';

export type HrField = {
  key: string;
  label: string;
  type: HrFieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: string | number | boolean;
};

export type HrModuleConfig = {
  key: string;
  title: string;
  singular: string;
  eyebrow: string;
  description: string;
  icon: string;
  fields: HrField[];
  columns: string[];
  searchKeys: string[];
};

export const HR_MODULES: Record<string, HrModuleConfig> = {
  holidays: {
    key: 'holidays',
    title: 'Holiday calendar',
    singular: 'holiday',
    eyebrow: 'Time off',
    description: 'Add public and company holidays. Holidays are not counted as absences in payroll.',
    icon: 'CalendarDays',
    fields: [
      { key: 'name', label: 'Holiday name', type: 'text', required: true, placeholder: 'Eid holiday' },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'type', label: 'Type', type: 'select', options: ['Public', 'Company', 'Optional'], defaultValue: 'Public' },
      { key: 'note', label: 'Note', type: 'textarea', placeholder: 'Optional details for the team' },
    ],
    columns: ['name', 'date', 'type'],
    searchKeys: ['name', 'type', 'note'],
  },
  announcements: {
    key: 'announcements',
    title: 'Announcements',
    singular: 'announcement',
    eyebrow: 'Workplace',
    description: 'Share company news, policy updates, and notices with your team.',
    icon: 'Megaphone',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, placeholder: 'Office closed on Friday' },
      { key: 'audience', label: 'Audience', type: 'select', options: ['Everyone', 'Managers', 'Department'], defaultValue: 'Everyone' },
      { key: 'pinned', label: 'Pin to top', type: 'checkbox', defaultValue: false },
      { key: 'body', label: 'Message', type: 'textarea', required: true, placeholder: 'Write the announcement' },
    ],
    columns: ['title', 'audience', 'pinned'],
    searchKeys: ['title', 'body', 'audience'],
  },
  jobs: {
    key: 'jobs',
    title: 'Job openings',
    singular: 'job opening',
    eyebrow: 'Recruitment',
    description: 'Track open roles, hiring status, and role details in one place.',
    icon: 'BriefcaseBusiness',
    fields: [
      { key: 'title', label: 'Job title', type: 'text', required: true, placeholder: 'Sales Executive' },
      { key: 'department', label: 'Department', type: 'text', placeholder: 'Sales' },
      { key: 'location', label: 'Location', type: 'text', placeholder: 'Dhaka' },
      { key: 'employmentType', label: 'Employment type', type: 'select', options: ['Full-time', 'Part-time', 'Contract', 'Internship'], defaultValue: 'Full-time' },
      { key: 'openings', label: 'Number of openings', type: 'number', min: 1, max: 999, defaultValue: 1 },
      { key: 'status', label: 'Status', type: 'select', options: ['Open', 'On hold', 'Closed'], defaultValue: 'Open' },
      { key: 'description', label: 'Role description', type: 'textarea', placeholder: 'Responsibilities, requirements, and benefits' },
    ],
    columns: ['title', 'department', 'location', 'employmentType', 'openings', 'status'],
    searchKeys: ['title', 'department', 'location', 'description'],
  },
  candidates: {
    key: 'candidates',
    title: 'Candidates',
    singular: 'candidate',
    eyebrow: 'Recruitment',
    description: 'Follow every applicant from first contact to hired or rejected.',
    icon: 'UserSearch',
    fields: [
      { key: 'name', label: 'Candidate name', type: 'text', required: true, placeholder: 'Full name' },
      { key: 'role', label: 'Role applied for', type: 'text', required: true, placeholder: 'Sales Executive' },
      { key: 'email', label: 'Email', type: 'text', placeholder: 'candidate@example.com' },
      { key: 'phone', label: 'Phone', type: 'text', placeholder: '01XXXXXXXXX' },
      { key: 'stage', label: 'Stage', type: 'select', options: ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'], defaultValue: 'Applied' },
      { key: 'rating', label: 'Rating (1–5)', type: 'number', min: 0, max: 5, step: 1, defaultValue: 3 },
      { key: 'appliedDate', label: 'Applied on', type: 'date' },
      { key: 'notes', label: 'Interview notes', type: 'textarea', placeholder: 'Experience, interview feedback, next step' },
    ],
    columns: ['name', 'role', 'stage', 'rating', 'appliedDate'],
    searchKeys: ['name', 'role', 'email', 'stage', 'notes'],
  },
  onboarding: {
    key: 'onboarding',
    title: 'Onboarding',
    singular: 'onboarding task',
    eyebrow: 'People operations',
    description: 'Give every new team member a clear checklist for their first weeks.',
    icon: 'ListChecks',
    fields: [
      { key: 'employeeId', label: 'Employee', type: 'employee', required: true },
      { key: 'title', label: 'Task', type: 'text', required: true, placeholder: 'Collect signed contract' },
      { key: 'category', label: 'Category', type: 'select', options: ['Documents', 'IT & equipment', 'Orientation', 'Training', 'Compliance', 'Payroll', 'Other'], defaultValue: 'Documents' },
      { key: 'dueDate', label: 'Due date', type: 'date' },
      { key: 'done', label: 'Completed', type: 'checkbox', defaultValue: false },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Optional details' },
    ],
    columns: ['employeeId', 'title', 'category', 'dueDate', 'done'],
    searchKeys: ['title', 'category', 'notes'],
  },
  offboarding: {
    key: 'offboarding',
    title: 'Offboarding',
    singular: 'offboarding record',
    eyebrow: 'People operations',
    description: 'Plan a clean exit with handover, asset return, and final settlement.',
    icon: 'DoorOpen',
    fields: [
      { key: 'employeeId', label: 'Employee', type: 'employee', required: true },
      { key: 'lastWorkingDay', label: 'Last working day', type: 'date', required: true },
      { key: 'reason', label: 'Reason', type: 'select', options: ['Resignation', 'End of contract', 'Termination', 'Retirement', 'Other'], defaultValue: 'Resignation' },
      { key: 'handoverDone', label: 'Handover complete', type: 'checkbox', defaultValue: false },
      { key: 'assetsReturned', label: 'Assets returned', type: 'checkbox', defaultValue: false },
      { key: 'settlementDone', label: 'Final settlement complete', type: 'checkbox', defaultValue: false },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Exit interview notes and handover details' },
    ],
    columns: ['employeeId', 'lastWorkingDay', 'reason', 'handoverDone', 'assetsReturned', 'settlementDone'],
    searchKeys: ['reason', 'notes'],
  },
  reviews: {
    key: 'reviews',
    title: 'Performance reviews',
    singular: 'review',
    eyebrow: 'Growth',
    description: 'Record review cycles, ratings, strengths, and goals for each person.',
    icon: 'Target',
    fields: [
      { key: 'employeeId', label: 'Employee', type: 'employee', required: true },
      { key: 'cycle', label: 'Review cycle', type: 'text', required: true, placeholder: 'Annual 2026' },
      { key: 'reviewDate', label: 'Review date', type: 'date', required: true },
      { key: 'reviewer', label: 'Reviewer', type: 'text', placeholder: 'Manager name' },
      { key: 'rating', label: 'Overall rating (1–5)', type: 'number', min: 1, max: 5, step: 0.5, defaultValue: 3 },
      { key: 'strengths', label: 'Strengths', type: 'textarea', placeholder: 'What went well' },
      { key: 'improvements', label: 'Areas to improve', type: 'textarea', placeholder: 'Where to grow' },
      { key: 'goals', label: 'Goals for next cycle', type: 'textarea', placeholder: 'Clear goals and targets' },
    ],
    columns: ['employeeId', 'cycle', 'reviewDate', 'rating', 'reviewer'],
    searchKeys: ['cycle', 'reviewer', 'strengths', 'goals'],
  },
  assets: {
    key: 'assets',
    title: 'Assets',
    singular: 'asset',
    eyebrow: 'People operations',
    description: 'Track laptops, phones, and equipment assigned to your team.',
    icon: 'Laptop',
    fields: [
      { key: 'name', label: 'Asset name', type: 'text', required: true, placeholder: 'Dell Latitude laptop' },
      { key: 'assetTag', label: 'Asset tag', type: 'text', placeholder: 'LC-001' },
      { key: 'category', label: 'Category', type: 'select', options: ['Laptop', 'Phone', 'Accessory', 'Equipment', 'Other'], defaultValue: 'Laptop' },
      { key: 'employeeId', label: 'Assigned to', type: 'employee' },
      { key: 'status', label: 'Status', type: 'select', options: ['In use', 'In stock', 'In repair', 'Retired'], defaultValue: 'In stock' },
      { key: 'condition', label: 'Condition', type: 'select', options: ['New', 'Good', 'Fair', 'Needs repair'], defaultValue: 'Good' },
      { key: 'assignedDate', label: 'Assigned on', type: 'date' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Serial number, warranty, or other details' },
    ],
    columns: ['name', 'assetTag', 'category', 'employeeId', 'status', 'condition'],
    searchKeys: ['name', 'assetTag', 'category', 'notes'],
  },
  documents: {
    key: 'documents',
    title: 'Documents & expiry',
    singular: 'document',
    eyebrow: 'Compliance',
    description: 'Keep a register of contracts, IDs, certificates, and expiry dates. Add a cloud drive link instead of uploading files.',
    icon: 'FileCheck2',
    fields: [
      { key: 'title', label: 'Document title', type: 'text', required: true, placeholder: 'Employment contract' },
      { key: 'employeeId', label: 'Employee', type: 'employee' },
      { key: 'docType', label: 'Document type', type: 'select', options: ['Contract', 'NID', 'Certificate', 'License', 'Visa', 'Policy', 'Other'], defaultValue: 'Contract' },
      { key: 'driveUrl', label: 'Drive link', type: 'url', placeholder: 'https://drive.google.com/...', hint: 'Paste a Google Drive, OneDrive, or Dropbox link. The file stays in your own storage, so SimplyHR stays fast.' },
      { key: 'expiryDate', label: 'Expiry date', type: 'date', hint: 'Leave empty if it does not expire' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Reference number or where the original is kept' },
    ],
    columns: ['title', 'employeeId', 'docType', 'driveUrl', 'expiryDate'],
    searchKeys: ['title', 'docType', 'notes', 'driveUrl'],
  },
  trainings: {
    key: 'trainings',
    title: 'Training & development',
    singular: 'training session',
    eyebrow: 'Growth',
    description: 'Plan learning sessions and keep a record of who took part.',
    icon: 'GraduationCap',
    fields: [
      { key: 'title', label: 'Session title', type: 'text', required: true, placeholder: 'Customer service basics' },
      { key: 'trainer', label: 'Trainer', type: 'text', placeholder: 'Trainer or organisation' },
      { key: 'date', label: 'Session date', type: 'date', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Planned', 'Completed', 'Cancelled'], defaultValue: 'Planned' },
      { key: 'attendees', label: 'Attendees', type: 'textarea', placeholder: 'Names of participants' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Topics covered, feedback, follow-up' },
    ],
    columns: ['title', 'trainer', 'date', 'status'],
    searchKeys: ['title', 'trainer', 'attendees', 'notes'],
  },
};

export const HR_MODULE_KEYS = Object.keys(HR_MODULES);

export function isHrModule(value: string): boolean {
  return Object.prototype.hasOwnProperty.call(HR_MODULES, value);
}
