"use client";
export default function PrintButton() {
  return <button type="button" className="btn print:hidden" onClick={() => window.print()}>Print or save as PDF</button>;
}
