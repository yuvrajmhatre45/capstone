"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<main className="max-w-md mx-auto p-8 grid gap-3"><h1 className="text-xl font-semibold">Something went wrong</h1>
    <p>Your last change may not have been saved. Check before entering it again.</p><button className="btn" onClick={reset}>Try again</button></main>);
}
