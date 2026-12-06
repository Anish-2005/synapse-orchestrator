// The API stores timezone-free timestamps in UTC, including dates from older runs.
export function asUtcTimestamp(timestamp: string): string {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : timestamp + "Z";
}
