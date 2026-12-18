export type Phase = "morning" | "golden" | "night";

/** Window sky by the real clock. */
export function phaseFor(hour: number): Phase {
  if (hour >= 6 && hour < 16) return "morning";
  if (hour >= 16 && hour < 19) return "golden";
  return "night";
}

export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Hello, night owl";
}

export function longDate(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

/** Local date key, YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
