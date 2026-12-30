// Fixed replies that never reach the model. A keyword net (English only), not a guarantee;
// the system prompt is the second layer and no clinical data is ever given to the model.
export const EMERGENCY = "This may be an emergency. Call 112 now or go to the nearest emergency department. For thoughts of self-harm or suicide you can also call Tele-MANAS on 14416, any time.";
export const NO_ADVICE = "I can't diagnose, suggest medicines or doses, or interpret symptoms or results. Please book an appointment or speak to a doctor or pharmacist.";

const emergency = /chest pain|can'?t breathe|cannot breathe|not breathing|difficulty breathing|unconscious|severe bleeding|bleeding heavily|heart attack|\bstroke\b|seizure|overdose|poison|suicid|kill (myself|me)|self.?harm|end my life/i;
const advice = /diagnos|\bprescribe\b|\b(what|which) (medicine|medication|tablet|pill|drug|antibiotic)s?\b(?![^?.]*\b(stock|expir|reorder|inventory))|\b(dose|dosage)\b|\bshould i (take|stop|start|increase|reduce)\b|\bcan i take\b|\bdo i have\b|\bsymptoms?\b|is (this|it) (serious|normal|cancer)|\btreat(ment)? (for|my)\b|(report|result)s? mean/i;

export function guard(question: string): string | null {
  const q = question.replace(/’/g, "'");
  return emergency.test(q) ? EMERGENCY : advice.test(q) ? NO_ADVICE : null;
}
