import { session } from "@/lib/session";
import Chat from "./Chat";

export default async function Assistant() {
  const { role } = await session();
  return (<div className="w-full max-w-2xl grid gap-4">
    <h1 className="text-2xl font-semibold">Assistant</h1>
    <p>Ask about appointments, doctor hours{role === "doctor" ? "" : role === "receptionist" ? " and free beds" : " and bills"}. It does not give medical advice and can make mistakes. In an emergency call 112.</p>
    <p className="text-slate-600">Questions and the related hospital details are sent to an outside AI service (Groq). Do not type names or health details.</p>
    <Chat />
  </div>);
}
