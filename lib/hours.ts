export type Window = { day: number; from: string; to: string };
const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
// "Mon 09:00-13:00; Tue 14:00-17:00" -> windows, or null if malformed
export function parseHours(text: string): Window[] | null {
  const out: Window[] = [];
  for (const part of text.split(";").map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z]{3})\s+([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)$/i);
    const day = m ? days.findIndex(d => d.toLowerCase() === m[1].toLowerCase()) : -1;
    if (!m || day < 0) return null;
    const from = `${m[2]}:${m[3]}`, to = `${m[4]}:${m[5]}`;
    if (from >= to) return null;
    out.push({ day, from, to });
  }
  return out;
}
export const showHours = (w: Window[] | null | undefined) => (w ?? []).map(x => `${days[x.day]} ${x.from}-${x.to}`).join("; ");
