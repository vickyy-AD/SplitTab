import {format, formatDistanceToNow, isAfter, subHours} from 'date-fns';

/** Format an ISO date string to 'D MMM YYYY' e.g. '14 Mar 2025' */
export function formatDate(iso: string): string {
  return format(new Date(iso), 'd MMM yyyy');
}

/** Format an ISO date string to 'D MMM YYYY, h:mm a' */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), 'd MMM yyyy, h:mm a');
}

/** Relative time e.g. '5 minutes ago' */
export function timeAgo(iso: string): string {
  return formatDistanceToNow(new Date(iso), {addSuffix: true});
}

/** Returns true if the given ISO timestamp is older than 24 hours */
export function isOlderThan24h(iso: string): boolean {
  const threshold = subHours(new Date(), 24);
  return !isAfter(new Date(iso), threshold);
}
