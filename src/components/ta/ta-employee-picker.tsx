'use client';

import { useRouter } from 'next/navigation';

export function TaEmployeePicker({
  choices,
  employeeId,
  month,
}: {
  choices: { employeeId: string; name: string }[];
  employeeId: string;
  month: string;
}) {
  const router = useRouter();

  return (
    <div className="field month-picker">
      <label htmlFor="ta-employee">Employee</label>
      <select
        id="ta-employee"
        value={employeeId}
        onChange={(event) => {
          const next = event.target.value;
          router.push(`/ta?month=${month}&employee=${encodeURIComponent(next)}`);
        }}
      >
        {choices.map((choice) => (
          <option key={choice.employeeId} value={choice.employeeId}>
            {choice.name} · {choice.employeeId}
          </option>
        ))}
      </select>
    </div>
  );
}
