import { SubmissionPriority, SubmissionStatus } from '@/lib/types';

export const STATUS_COLORS = {
  new: 'info',
  in_review: 'warning',
  closed: 'success',
  lost: 'error',
} as const satisfies Record<SubmissionStatus, 'info' | 'warning' | 'success' | 'error'>;

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: 'New',
  in_review: 'In Review',
  closed: 'Closed',
  lost: 'Lost',
};

export const PRIORITY_COLORS = {
  high: 'error',
  medium: 'warning',
  low: 'default',
} as const satisfies Record<SubmissionPriority, 'error' | 'warning' | 'default'>;

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}
