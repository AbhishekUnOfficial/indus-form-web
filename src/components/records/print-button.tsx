'use client';

export function PrintButton() {
  return (
    <button className="ghost no-print" type="button" onClick={() => window.print()}>
      Print
    </button>
  );
}
