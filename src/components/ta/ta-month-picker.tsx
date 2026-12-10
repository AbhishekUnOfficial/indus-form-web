'use client';

import { useRouter } from 'next/navigation';

export function TaMonthPicker({ month, employeeId }: { month: string; employeeId: string }) {
  const router = useRouter();

  return (
    <div className="field month-picker">
      <label htmlFor="ta-month">Month</label>
      <input
        id="ta-month"
        type="month"
        value={month}
        onChange={(event) => {
          const next = event.target.value;
          if (next) router.push(`/ta?month=${next}&employee=${encodeURIComponent(employeeId)}`);
        }}
      />
    </div>
  );
}
