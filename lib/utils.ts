export function getDateString(timezone?: string): string {
  const now = new Date();
  if (timezone) {
    // Convert to the specified timezone
    const dateStr = now.toLocaleDateString('en-CA', { timeZone: timezone });
    return dateStr;
  }
  // Default to local timezone
  return now.toISOString().split('T')[0];
}

