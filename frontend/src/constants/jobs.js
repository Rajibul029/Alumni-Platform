// Job sort options
export const SORT_OPTIONS = {
  NEWEST: { field: 'createdAt', order: 'desc' },
  OLDEST: { field: 'createdAt', order: 'asc' },
  TITLE_ASC: { field: 'title', order: 'asc' },
  TITLE_DESC: { field: 'title', order: 'desc' },
  COMPANY_ASC: { field: 'company', order: 'asc' },
  COMPANY_DESC: { field: 'company', order: 'desc' },
  SALARY_DESC: { field: 'salary.max', order: 'desc' },
  SALARY_ASC: { field: 'salary.min', order: 'asc' },
  DEADLINE_ASC: { field: 'applicationDeadline', order: 'asc' },
};

// Employment type options
export const EMPLOYMENT_TYPES = [
  'Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship', 'Volunteer'
];

// Experience level options
export const EXPERIENCE_LEVELS = [
  'Entry Level', 'Mid Level', 'Senior Level', 'Executive'
];
