"use client";
import { useActionState } from "react";
import { ask } from "./actions";

export default function Chat() {
  const [state, action, pending] = useActionState(ask, { q: "", a: "" });
  return (<>
    <form action={action} className="bg-white p-4 grid gap-3">
      <label>Your question<input name="q" required maxLength={500} className="field" /></label>
      <button className="btn" disabled={pending}>{pending ? "Thinking..." : "Ask"}</button>
    </form>
    {state.a && <div role="status" className="bg-white p-4 grid gap-2"><p className="text-slate-600">{state.q}</p><p className="whitespace-pre-wrap">{state.a}</p></div>}
  </>);
}
