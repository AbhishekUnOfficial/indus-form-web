'use client';

import { useRouter } from 'next/navigation';

export function TaMonthPicker({ month }: { month: string }) {
  const router = useRouter();

  return (
    <div className="field month-picker">
      <label htmlFor="ta-month">Month</label>
      <input
        id="ta-month"
        type="month"
        value={month}
        onChange={(event) => {
          if (event.target.value) router.push(`/ta?month=${event.target.value}`);
        }}
      />
    </div>
  );
}
