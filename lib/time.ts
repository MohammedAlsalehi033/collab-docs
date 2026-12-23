const units = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;

/** "5 minutes ago" or "yesterday"; a plain date after a month. */
export function timeAgo(date: Date) {
  const seconds = (Date.now() - date.getTime()) / 1000;
  if (seconds > 30 * 86_400) return date.toLocaleDateString("en", { dateStyle: "medium" });
  const unit = units.find(([, size]) => seconds >= size);
  if (!unit) return "just now";
  const [name, size] = unit;
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(seconds / size), name);
}
