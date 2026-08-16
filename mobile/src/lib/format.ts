/** Formats a minutes value as a compact, readable duration -- used for the
 * time-to-failure range so wide early-warning bands (which can span days)
 * don't render as an absurd four-digit minute count. */
export function formatMinutes(min: number): string {
  if (min < 90) return `${Math.round(min)} min`;
  const hours = min / 60;
  if (hours < 48) return `${hours.toFixed(hours < 10 ? 1 : 0)} hr`;
  return `${(hours / 24).toFixed(1)} days`;
}

export function formatTtfWindow(window: [number, number] | null): string {
  if (!window) return 'N/A';
  const [low, high] = window;
  // Once the range spans very different units (e.g. low in minutes, high in
  // days), format each side with its own natural unit rather than forcing both.
  return `${formatMinutes(low)}–${formatMinutes(high)}`;
}

export function formatLastSync(date: Date | null): string {
  if (!date) return 'Never synced';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  return date.toLocaleDateString();
}
