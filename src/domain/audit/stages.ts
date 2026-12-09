/**
 * Stage form definitions, ported 1:1 from `app/lib/stages.dart` in the Flutter
 * app. Field order, keys, options and required flags must stay identical: the
 * saved `doc.stage_details` keys are shared with the Flutter clients.
 */
export type FieldKind =
  | 'text'
  | 'area'
  | 'number'
  | 'date'
  | 'time'
  | 'select'
  | 'list'
  | 'lookup';

export type LookupSource = 'tsp' | 'district' | 'zpm';

export type AuditField = {
  key: string;
  label: string;
  kind: FieldKind;
  options?: readonly string[];
  lookup?: LookupSource;
  required?: boolean;
  /** List entries can carry a defect code (punch points). */
  coded?: boolean;
};

const text = (key: string, label: string): AuditField => ({ key, label, kind: 'text' });
const number = (key: string, label: string): AuditField => ({ key, label, kind: 'number' });
const time = (key: string, label: string): AuditField => ({ key, label, kind: 'time' });
const select = (key: string, label: string, options: readonly string[]): AuditField => ({
  key,
  label,
  kind: 'select',
  options,
});
const lookup = (key: string, label: string, source: LookupSource): AuditField => ({
  key,
  label,
  kind: 'lookup',
  lookup: source,
});
const list = (key: string, label: string, coded = false): AuditField => ({
  key,
  label,
  kind: 'list',
  coded,
});
const req = (field: AuditField): AuditField => ({ ...field, required: true });

const YES_NO = ['Yes', 'No', 'NA'] as const;
const TOWER_TYPES = ['GBT', 'RTT', 'RTP', 'GBM'] as const;
const SITE_STATUSES = ['FA', 'NA'] as const;
const E1_TOWER_TYPES = ['Eco', 'VT', 'GBM', 'Pole'] as const;
const SITE_TYPES = ['RTT', 'GBT', 'RTP', 'ULS'] as const;
const VISIT_TYPES = ['Fresh', 'Revisit'] as const;

const auditDate = req({ key: 'audit_date', label: 'Audit date', kind: 'date' } as const);
const qeName = req(text('qe_name', 'QE name'));
const zpmName = req(lookup('zpm_name', 'ZPM name', 'zpm'));
const siteName = req(text('site_name', 'Site name'));
const siteLocation = text('site_location', 'Site location');
const district = req(lookup('district', 'District', 'district'));
const partnerName = req(lookup('partner_name', 'Partner name', 'tsp'));
const zone = req(text('zone', 'Zone'));
const punchPoints = list('punch_points', 'Open punch points', true);
const rectifiedPunch = list('rectified_punch_points', 'Rectified punch points', true);
const observations = list('observations', 'Observations', true);
const hygiene = list('hygiene', 'Hygiene', true);
const scopeOfWork = list('scope_of_work', 'Scope of work');
const checkIn = req(time('check_in_time', 'Check in time (24 hrs)'));
const checkOut = time('check_out_time', 'Check out time (24 hrs)');
const distance = req(number('distance_travelled', 'Distance travelled'));
const modeOfTransport = req(select('mode_of_transport', 'Mode of transport', ['Private', 'Public']));
const siteStatus = select('site_status', 'Site status', SITE_STATUSES);
const towerHeight = req(number('tower_height', 'Tower height (m)'));
const earthing = text('earthing_value', 'Earthing value (Ohm)');
const enVoltage = text('en_voltage', 'EN voltage (V)');

const t1Fields: AuditField[] = [
  auditDate,
  qeName,
  zpmName,
  siteName,
  siteLocation,
  district,
  zone,
  partnerName,
  req(text('tower_supplier_name', 'Tower supplier name')),
  req(lookup('tower_erection_partner_name', 'Tower erection partner name', 'tsp')),
  req(text('pdi_no', 'PDI no')),
  req(select('site_type', 'Site type (RTT / GBT / RTP / ULS)', SITE_TYPES)),
  req(text('tower_drawing_no', 'Tower drawing no')),
  req(select('tower_type', 'Tower type', TOWER_TYPES)),
  towerHeight,
  req(number('total_safety_rings', 'Total no. of safety rings')),
  req(select('vt_tower_fps_installed', 'If VT tower, FPS installed', YES_NO)),
  req(select('site_leveling', 'Site leveling', YES_NO)),
  req(select('railing_as_per_drawing', 'Railing as per drawing', YES_NO)),
  req(select('ladder_as_per_drawing', 'Ladder as per drawing', YES_NO)),
  req(select('ms_la_installation', 'MS LA installation', YES_NO)),
  req(select('solar', 'Solar', YES_NO)),
  req(select('check_sheet', 'Check sheet', YES_NO)),
  punchPoints,
  rectifiedPunch,
  observations,
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

const e1Fields: AuditField[] = [
  auditDate,
  qeName,
  zpmName,
  siteName,
  siteLocation,
  district,
  zone,
  partnerName,
  req(select('site_type', 'Site type (RTT / GBT / RTP / ULS)', SITE_TYPES)),
  towerHeight,
  req(select('tower_type', 'Tower type (Eco / VT / GBM / Pole)', E1_TOWER_TYPES)),
  earthing,
  enVoltage,
  req(select('vt_tower_fps_installed', 'If VT tower, FPS installed', YES_NO)),
  req(select('site_leveling', 'Site levelling', YES_NO)),
  req(text('od_bed_height', 'OD bed height')),
  req(select('railing_as_per_drawing', 'Railing as per drawing', YES_NO)),
  req(select('ladder_as_per_drawing', 'Ladder as per drawing', YES_NO)),
  req(select('rectifier_checked', 'Rectifier checked', YES_NO)),
  req(select('d25_alarm_connector_installed', 'D25 alarm connector installed', YES_NO)),
  req(select('od_cabinet_alarm_extended_to_smps', 'OD cabinet alarm extended to SMPS', YES_NO)),
  req(select('smps_setting_checked', 'SMPS setting checked', YES_NO)),
  req(select('smps_od_rack_alarm_checked', 'SMPS/OD rack alarm checked', YES_NO)),
  req(text('bus_bar_galvanized_value', 'Bus bar galvanized value')),
  req(text('gi_strips_galvanization_value_of_pole', 'GI strips galvanization value of pole')),
  req(select('fe_available', 'FE available', YES_NO)),
  req(select('ofc_duct_pipe_availability', 'OFC duct pipe availability', YES_NO)),
  req(select('system_pole_availability', 'System pole availability', YES_NO)),
  req(select('od_tx_rack_availability', 'OD TX rack availability', YES_NO)),
  req(select('eb_available', 'EB available', YES_NO)),
  req(select('solar', 'Solar status', YES_NO)),
  req(select('online_jms', 'Online JMS', YES_NO)),
  req(select('check_sheet', 'Check sheet', YES_NO)),
  punchPoints,
  rectifiedPunch,
  observations,
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

const upgFields: AuditField[] = [
  auditDate,
  qeName,
  zpmName,
  siteLocation,
  siteName,
  district,
  req(select('site_protected_by_guard', 'Site protected by guard', YES_NO)),
  req(
    select('jms_status', 'JMS status', [
      'Not Received',
      'Received (Not handover)',
      'Provided',
    ]),
  ),
  req(select('checklist_status', 'Checklist status', ['Not Received', 'Received'])),
  req(select('eb_theft_status', 'EB theft status', YES_NO)),
  req(lookup('tsp_name', 'TSP name', 'tsp')),
  req(select('tower_type', 'Tower type', TOWER_TYPES)),
  towerHeight,
  earthing,
  enVoltage,
  scopeOfWork,
  punchPoints,
  rectifiedPunch,
  observations,
  hygiene,
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

const ebFields: AuditField[] = [
  auditDate,
  qeName,
  zpmName,
  siteName,
  siteLocation,
  district,
  zone,
  partnerName,
  req(select('tower_type', 'Tower type', TOWER_TYPES)),
  towerHeight,
  earthing,
  enVoltage,
  punchPoints,
  list('eb_observations', 'Observations', true),
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

/** One audit form shared by C1, C2, C3 and C4. */
const cFields: AuditField[] = [
  auditDate,
  qeName,
  zpmName,
  siteName,
  siteLocation,
  req(text('circle', 'Circle')),
  req(select('visit_type', 'Visit type (Fresh / Revisit)', VISIT_TYPES)),
  req(select('audit_mode', 'Audit mode (Offline / Online)', ['Offline', 'Online'])),
  req(text('audit_agency', 'Audit agency')),
  req(select('project', 'Project (NB / UPG)', ['NB', 'UPG'])),
  text('miscellaneous_work', 'Miscellaneous work'),
  req(select('tower_type', 'Site type', TOWER_TYPES)),
  towerHeight,
  district,
  req(lookup('tsp_name', 'TSP name', 'tsp')),
  req(text('drawing_no', 'Drawing no')),
  req(text('sbc_value_report', 'SBC value (report)')),
  req(text('sbc_value_drawing', 'Value (fond. drawing)')),
  req(text('lat_long', 'Lat & long (matched with report)')),
  req(select('od_type', 'OD type / Ht. from NGL', ['2M', '0.6M', '0.9M', 'NA'])),
  req(select('od_size', 'OD bed size', ['3*2.5*0.15', '3*1.5*0.15', 'NA'])),
  req(
    select('foundation_type', 'Foundation type', [
      'Raft',
      'Pile',
      'Isolated',
      'Isolated strip',
      'RTP',
    ]),
  ),
  req(text('excavation_depth', 'Excavation / foundation depth')),
  req(select('concrete_grade', 'Concrete grade', ['M20', 'M25', 'M30', 'M35', 'NA'])),
  req(select('mixing_type', 'Type mixing', ['Mechanical', 'RMC', 'Manual'])),
  req(select('solar', 'Solar', YES_NO)),
  req(select('dg', 'DG', YES_NO)),
  req(text('pcc_thickness', 'PCC thickness')),
  req(text('column_cc', 'Column C/C')),
  req(text('steel_make_grade', 'Steel make & grade')),
  req(text('cement_make', 'Cement make (IS1489)')),
  req(text('cement_mfg_date', 'Cement manf. date (WMY)')),
  req(text('slump_value', 'Slump value')),
  req(text('cement_required_consumed', 'No of cement required / consumed')),
  req(text('total_casting_cum', 'Total casting in cum')),
  req(text('pdi_no', 'PDI number')),
  req(select('c3_jms_status', 'Online JMS', ['Work pending', 'Done', 'TSP not submit'])),
  req(select('check_sheet_mode', 'Check sheet (Online / Offline)', ['Online', 'Offline'])),
  req(select('check_sheet_status', 'Check sheet (Accepted / Rejected)', ['Accepted', 'Rejected'])),
  punchPoints,
  rectifiedPunch,
  observations,
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

/** ATR / TS audit uses REF NO and shares tower-audit fields with TM. */
const atrFields: AuditField[] = [
  auditDate,
  qeName,
  req(text('circle', 'Circle')),
  zpmName,
  siteName,
  siteLocation,
  req(select('tower_type', 'Site type', TOWER_TYPES)),
  towerHeight,
  req(text('tower_configuration', 'Tower configuration')),
  req(text('drawing_no', 'Drawing no')),
  req(select('visit_type', 'Visit type (Fresh / Revisit)', VISIT_TYPES)),
  district,
  req(lookup('tsp_name', 'TSP name', 'tsp')),
  req(select('online_jms', 'Online JMS', YES_NO)),
  req(select('offline_jms', 'Offline JMS', YES_NO)),
  req(select('site_protected_by_guard', 'Site protected by guard', YES_NO)),
  punchPoints,
  observations,
  hygiene,
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

/** TM (tower material) audit stores its LOT NO in `ref_no`. */
const tmFields: AuditField[] = [
  auditDate,
  qeName,
  req(text('circle', 'Circle')),
  siteName,
  siteLocation,
  district,
  req(lookup('tsp_name', 'TSP name', 'tsp')),
  req(select('tower_type', 'Site type', TOWER_TYPES)),
  towerHeight,
  req(text('tower_configuration', 'Tower configuration (e.g. 4 LEG ANGULAR)')),
  req(text('drawing_no', 'Drawing no')),
  req(select('visit_type', 'Visit type (Fresh / Revisit)', VISIT_TYPES)),
  req(text('column_cc', 'Column C/C')),
  req(select('online_jms', 'Online JMS', YES_NO)),
  req(select('offline_jms', 'Offline JMS', YES_NO)),
  req(select('site_protected_by_guard', 'Site protected by guard', YES_NO)),
  punchPoints,
  observations,
  hygiene,
  list('nb_items', 'Nut bolts'),
  checkIn,
  checkOut,
  distance,
  modeOfTransport,
  siteStatus,
];

export const STAGE_CODES = [
  'T1',
  'E1',
  'E1JMS',
  'UPG',
  'EB',
  'C1',
  'C2',
  'C3',
  'C4',
  'ATR',
  'TS',
  'TM',
] as const;

export type StageCode = (typeof STAGE_CODES)[number];

export const stageFields: Record<StageCode, AuditField[]> = {
  T1: t1Fields,
  E1: e1Fields,
  E1JMS: e1Fields,
  UPG: upgFields,
  EB: ebFields,
  C1: cFields,
  C2: cFields,
  C3: cFields,
  C4: cFields,
  ATR: atrFields,
  TS: atrFields,
  TM: tmFields,
};

export function isStageCode(value: string): value is StageCode {
  return (STAGE_CODES as readonly string[]).includes(value);
}

/** The stage code as people read it. Only E1 JMS differs from its code. */
export function stageDisplay(stage: string): string {
  return stage.trim().toUpperCase() === 'E1JMS' ? 'E1 JMS' : stage;
}

/** What the reference number is called for a stage: TM uses a lot number. */
export function refLabel(stage: string): string {
  return stage.trim().toUpperCase() === 'TM' ? 'LOT NO' : 'REF NO';
}

export function fieldsForStage(stage: string): AuditField[] {
  return isStageCode(stage) ? stageFields[stage] : [];
}

/** Keys whose values are newline-joined list text. */
export const LIST_KEYS = new Set([
  'punch_points',
  'rectified_punch_points',
  'observations',
  'hygiene',
  'eb_observations',
  'nb_items',
]);

export function listEntries(value: unknown): string[] {
  if (typeof value !== 'string' || !value) return [];
  return value.split('\n').map((entry) => entry.trim()).filter(Boolean);
}

