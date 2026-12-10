import 'server-only';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type { EmployeeProfile } from '@/lib/auth/profile';
import {
  defaultTaMonth,
  taMonths,
  taRows,
  type RawRecord,
  type TaCharge,
  type TaRow,
} from '@/domain/ta/ta';

export type TaStatement = {
  month: string;
  employeeId: string;
  qeName: string;
  displayName: string;
  rows: TaRow[];
  charges: TaCharge[];
  rev: number;
  canEditCharges: boolean;
  rowsTotal: number;
  error: string | null;
};

type RecordRow = { k_date: string | null; k_indus: string | null; k_stage: string | null; doc: unknown };

function withDate(row: RecordRow): RawRecord {
  const doc = row.doc && typeof row.doc === 'object' && !Array.isArray(row.doc) ? row.doc : {};
  return { ...(doc as RawRecord), audit_date: row.k_date ?? '' };
}

function parseCharges(raw: unknown): TaCharge[] {
  const list = Array.isArray(raw) ? raw : [];
  return list.flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const charge = item as { id?: unknown; reason?: unknown; cost?: unknown };
    const cost = Number(charge.cost);
    if (!Number.isFinite(cost)) return [];
    return [{
      id: typeof charge.id === 'string' ? charge.id : `charge-${index}`,
      reason: String(charge.reason ?? ''),
      cost,
    }];
  });
}

/**
 * One employee's TA for one month, or the month with the newest audit when
 * none is chosen. An Admin may read another employee's statement; the caller
 * decides that before calling.
 */
export async function readTaStatement(
  profile: EmployeeProfile,
  { month: rawMonth, employeeId: rawEmployeeId }: { month?: string; employeeId?: string },
): Promise<TaStatement> {
  const employeeId = rawEmployeeId?.trim() || profile.employeeId;
  const supabase = await getSupabaseServerClient();

  let qeName = profile.qeName;
  let displayName = profile.qeName || profile.employeeId;
  let rev = 0;
  let otherEmployee = false;

  if (employeeId.toUpperCase() !== profile.employeeId.toUpperCase()) {
    otherEmployee = true;
    const { data: target } = await supabase
      .from('profiles')
      .select('employee_id, qe_name')
      .eq('employee_id', employeeId)
      .maybeSingle<{ employee_id: string; qe_name: string | null }>();
    qeName = target?.qe_name ?? '';
    displayName = qeName || employeeId;
    if (!qeName) {
      return {
        month: rawMonth ?? '',
        employeeId,
        qeName: '',
        displayName,
        rows: [],
        charges: [],
        rev: 0,
        canEditCharges: false,
        rowsTotal: 0,
        error: 'That account has no QE name, so its audits cannot be matched yet. Ask an Admin to set one.',
      };
    }
  }

  const { data: recent, error: recentError } = await supabase
    .from('records')
    .select('k_date, k_indus, k_stage, doc')
    .eq('deleted', false)
    .order('k_date', { ascending: false })
    .limit(500);

  const months = taMonths(((recent ?? []) as RecordRow[]).map(withDate), qeName);
  const month = rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth)
    ? rawMonth
    : defaultTaMonth(months, new Date());

  const { data: monthData, error: monthError } = await supabase
    .from('records')
    .select('k_date, k_indus, k_stage, doc')
    .eq('deleted', false)
    .gte('k_date', `${month}-01`)
    .lte('k_date', `${month}-31`)
    .limit(1000);

  const rows = taRows(((monthData ?? []) as RecordRow[]).map(withDate), { qeName, month });

  let charges: TaCharge[] = [];
  if (otherEmployee) {
    const { data: chargeData } = await supabase.rpc('ta_charges_for', {
      p_employee_id: employeeId,
      p_month: month,
    });
    charges = parseCharges(chargeData);
  } else {
    const { data: chargeRow } = await supabase
      .from('ta_extra_charges')
      .select('charges, rev')
      .eq('month', month)
      .maybeSingle<{ charges: unknown; rev: number }>();
    charges = parseCharges(chargeRow?.charges);
    rev = chargeRow?.rev ?? 0;
  }

  return {
    month,
    employeeId,
    qeName,
    displayName,
    rows,
    charges,
    rev,
    canEditCharges: !otherEmployee,
    rowsTotal: rows.reduce((sum, row) => sum + row.amount, 0),
    error: recentError || monthError ? 'Travel allowance could not be loaded. Check your connection, then reload.' : null,
  };
}

/** Every account an Admin can open a statement for. */
export async function readEmployeeChoices(): Promise<{ employeeId: string; name: string }[]> {
  const supabase = await getSupabaseServerClient();
  const { data } = await supabase
    .from('profiles')
    .select('employee_id, qe_name')
    .order('qe_name', { ascending: true });

  return ((data ?? []) as { employee_id: string; qe_name: string | null }[]).map((row) => ({
    employeeId: row.employee_id,
    name: row.qe_name || row.employee_id,
  }));
}
