export type StatusItem = '' | 'New' | 'Loan' | 'Replace';

export interface CustodianFormData {
  // Asset & Hardware
  macAddress: string;
  pdaName: string;
  assetDesc: string;
  suppliers: string;
  model: string;
  issuedDate: string; // Stored as YYYY-MM-DD from date input, formatted as DD/MM/YYYY on document
  serialNo: string;
  accessories: string;
  statusItem: StatusItem;
  remark: string;

  // Custodian & Department
  name: string;
  staffNo: string;
  department: string;
  costCenter: string;
  section: string;
  contactNo: string;
  collectorName: string;
  userId: string;

  // Sign-off & Approvals
  custodianSignName: string;
  custodianSignDate: string;
  custodianSignature: string; // PNG data URL

  certifiedByName: string;
  certifiedByDate: string;
  certifiedBySignature: string;

  issuedByName: string;
  issuedByDate: string;
  issuedBySignature: string;

  approvedByName: string;
  approvedByDate: string;
  approvedBySignature: string;
}

export type FormFieldKey = keyof CustodianFormData;

export interface FormTemplate {
  id: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  fields: Partial<CustodianFormData>;
}

export interface SavedRecord {
  id: string;
  savedAt: string;
  data: CustodianFormData;
}

export const REQUIRED_FIELDS: Array<{ key: FormFieldKey; label: string }> = [
  { key: 'contactNo', label: 'Contact No*' },
  { key: 'model', label: 'Model *' },
  { key: 'issuedDate', label: 'Issued Date *' },
  { key: 'serialNo', label: 'Serial No*' },
];

export const PDA_MODEL_PRESETS = [
  'Zebra TC52x',
  'Zebra TC57x',
  'Zebra MC3300x',
  'Honeywell ScanPal EDA52',
  'Datalogic Memor 10',
  'Urovo DT50',
];

export const ACCESSORY_CHIPS = [
  'Battery',
  'USB-C Cable',
  'Power Adapter',
  'Charging Cradle',
  'Hand Strap',
  'Protective Boot',
  'Stylus',
];

export const DEPARTMENT_PRESETS = [
  'GICT',
  'Manufacturing Operations',
  'Warehouse & Logistics',
  'Quality Assurance',
  'Parts & Service',
  'Finance - Capex Control',
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(value: string): string {
  if (!value) return '';
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return value;
}

export function formatMacAddress(raw: string): string {
  const cleaned = raw.replace(/[^a-fA-F0-9]/g, '').toUpperCase().slice(0, 12);
  if (!cleaned) return raw.trim() === '' ? '' : raw;
  const pairs = cleaned.match(/.{1,2}/g);
  return pairs ? pairs.join(':') : cleaned;
}

export function createEmptyForm(): CustodianFormData {
  return {
    macAddress: '',
    pdaName: '',
    assetDesc: 'Handheld PDA Terminal',
    suppliers: '',
    model: '',
    issuedDate: getTodayISO(),
    serialNo: '',
    accessories: '',
    statusItem: 'New',
    remark: '',

    name: '',
    staffNo: '',
    department: '',
    costCenter: '',
    section: '',
    contactNo: '',
    collectorName: '',
    userId: '',

    custodianSignName: '',
    custodianSignDate: getTodayISO(),
    custodianSignature: '',

    certifiedByName: '',
    certifiedByDate: '',
    certifiedBySignature: '',

    issuedByName: '',
    issuedByDate: getTodayISO(),
    issuedBySignature: '',

    approvedByName: '',
    approvedByDate: '',
    approvedBySignature: '',
  };
}

export function createSampleForm(): CustodianFormData {
  const today = getTodayISO();
  return {
    macAddress: '00:A0:F8:4C:91:E2',
    pdaName: 'PROTON-PDA-WH042',
    assetDesc: 'Rugged Handheld Barcode PDA',
    suppliers: 'Vanguard AutoID Sdn Bhd',
    model: 'Zebra TC52x',
    issuedDate: today,
    serialNo: '23148522501948',
    accessories: 'Battery, USB-C Cable, Hand Strap, Protective Boot',
    statusItem: 'New',
    remark: 'Deployed for Tanjung Malim receiving bay scanning',

    name: 'Ahmad Zaffan Bin Razak',
    staffNo: 'P048291',
    department: 'Warehouse & Logistics',
    costCenter: 'CC-4120-TM',
    section: 'Inbound Receiving',
    contactNo: '012-384 9921',
    collectorName: 'Ahmad Zaffan Bin Razak',
    userId: 'azaffan',

    custodianSignName: 'Ahmad Zaffan Bin Razak',
    custodianSignDate: today,
    custodianSignature: '',

    certifiedByName: 'Ir. Mohd Firdaus Hakim',
    certifiedByDate: today,
    certifiedBySignature: '',

    issuedByName: 'Nurul Izzati Binti Salleh',
    issuedByDate: today,
    issuedBySignature: '',

    approvedByName: 'Hafizuddin Bin Kamal',
    approvedByDate: today,
    approvedBySignature: '',
  };
}

export const DEFAULT_TEMPLATES: FormTemplate[] = [
  {
    id: 'tpl-warehouse-new',
    title: 'Warehouse PDA Rollout (New)',
    subtitle: 'Zebra TC52x · Warehouse & Logistics · Standard accessories',
    updatedAt: 'Default preset',
    fields: {
      assetDesc: 'Rugged Handheld Barcode PDA',
      model: 'Zebra TC52x',
      suppliers: 'Vanguard AutoID Sdn Bhd',
      accessories: 'Battery, USB-C Cable, Hand Strap, Protective Boot',
      statusItem: 'New',
      department: 'Warehouse & Logistics',
      section: 'Inbound Receiving',
      costCenter: 'CC-4120-TM',
    },
  },
  {
    id: 'tpl-production-replace',
    title: 'Assembly Line Replacement',
    subtitle: 'Zebra MC3300x · Manufacturing Operations · Replace unit',
    updatedAt: 'Default preset',
    fields: {
      assetDesc: 'Industrial Gun-Grip PDA',
      model: 'Zebra MC3300x',
      accessories: 'Battery, Charging Cradle, Hand Strap',
      statusItem: 'Replace',
      department: 'Manufacturing Operations',
      section: 'Final Assembly Line 2',
      costCenter: 'CC-2105-SA',
      remark: 'Replacement for faulty unit returned to GICT',
    },
  },
  {
    id: 'tpl-loan-qa',
    title: 'Short-Term QA Audit Loan',
    subtitle: 'Honeywell EDA52 · Quality Assurance · Loan status',
    updatedAt: 'Default preset',
    fields: {
      assetDesc: 'Handheld PDA Terminal',
      model: 'Honeywell ScanPal EDA52',
      accessories: 'Battery, USB-C Cable, Power Adapter',
      statusItem: 'Loan',
      department: 'Quality Assurance',
      section: 'Vehicle Inspection',
      costCenter: 'CC-3090-SA',
      remark: '14-day temporary audit loan',
    },
  },
];

/**
 * Parses unstructured pasted text (from tickets, spreadsheets, or emails)
 * into matching CustodianFormData fields.
 */
export function parseQuickPaste(input: string): Partial<CustodianFormData> {
  const result: Partial<CustodianFormData> = {};
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const labelMatchers: Array<{ regex: RegExp; key: FormFieldKey }> = [
    { regex: /^(?:mac(?:\s*address)?)\s*[:=\-\t]\s*(.+)$/i, key: 'macAddress' },
    { regex: /^(?:pda(?:\s*name)?|hostname|device\s*name)\s*[:=\-\t]\s*(.+)$/i, key: 'pdaName' },
    { regex: /^(?:staff\s*(?:no|number|id)|emp(?:loyee)?\s*id)\s*[:=\-\t]\s*(.+)$/i, key: 'staffNo' },
    { regex: /^(?:collector(?:\s*name)?)\s*[:=\-\t]\s*(.+)$/i, key: 'collectorName' },
    { regex: /^(?:custodian\s*name|full\s*name|name)\s*[:=\-\t]\s*(.+)$/i, key: 'name' },
    { regex: /^(?:dept|department)\s*[:=\-\t]\s*(.+)$/i, key: 'department' },
    { regex: /^(?:cost\s*cent(?:er|re)|cc)\s*[:=\-\t]\s*(.+)$/i, key: 'costCenter' },
    { regex: /^(?:section|unit)\s*[:=\-\t]\s*(.+)$/i, key: 'section' },
    { regex: /^(?:contact(?:\s*no)?|phone|mobile|tel|hp)\s*[:=\-\t]\s*(.+)$/i, key: 'contactNo' },
    { regex: /^(?:asset\s*desc(?:ription)?|description)\s*[:=\-\t]\s*(.+)$/i, key: 'assetDesc' },
    { regex: /^(?:supplier|suppliers|vendor)\s*[:=\-\t]\s*(.+)$/i, key: 'suppliers' },
    { regex: /^(?:model|device\s*model)\s*[:=\-\t]\s*(.+)$/i, key: 'model' },
    { regex: /^(?:issued\s*date|date\s*issued|issue\s*date)\s*[:=\-\t]\s*(.+)$/i, key: 'issuedDate' },
    { regex: /^(?:serial(?:\s*no|\s*number)?|s\/n|sn)\s*[:=\-\t]\s*(.+)$/i, key: 'serialNo' },
    { regex: /^(?:accessories|acc)\s*[:=\-\t]\s*(.+)$/i, key: 'accessories' },
    { regex: /^(?:status(?:\s*items?)?)\s*[:=\-\t]\s*(.+)$/i, key: 'statusItem' },
    { regex: /^(?:user\s*id|username|login)\s*[:=\-\t]\s*(.+)$/i, key: 'userId' },
    { regex: /^(?:remark|remarks|notes?)\s*[:=\-\t]\s*(.+)$/i, key: 'remark' },
    { regex: /^(?:certified\s*by|senior\s*manager|manager)\s*[:=\-\t]\s*(.+)$/i, key: 'certifiedByName' },
    { regex: /^(?:issued\s*by)\s*[:=\-\t]\s*(.+)$/i, key: 'issuedByName' },
    { regex: /^(?:approved\s*by)\s*[:=\-\t]\s*(.+)$/i, key: 'approvedByName' },
  ];

  for (const line of lines) {
    let matched = false;
    for (const { regex, key } of labelMatchers) {
      const m = line.match(regex);
      if (m && m[1]) {
        const val = m[1].trim();
        if (key === 'macAddress') {
          result.macAddress = formatMacAddress(val);
        } else if (key === 'statusItem') {
          const lower = val.toLowerCase();
          if (lower.includes('new')) result.statusItem = 'New';
          else if (lower.includes('loan')) result.statusItem = 'Loan';
          else if (lower.includes('replace')) result.statusItem = 'Replace';
        } else if (key === 'issuedDate') {
          // Convert DD/MM/YYYY to YYYY-MM-DD if needed
          const dmy = val.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
          if (dmy) {
            result.issuedDate = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
          } else {
            result.issuedDate = val;
          }
        } else {
          (result as Record<string, string>)[key] = val;
        }
        matched = true;
        break;
      }
    }

    // Fallback pattern detection for unlabelled MAC addresses
    if (!matched && !result.macAddress) {
      const macInline = line.match(/\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/);
      if (macInline) {
        result.macAddress = formatMacAddress(macInline[0]);
      }
    }
  }

  // Sync custodian signature name automatically if name was parsed
  if (result.name && !result.custodianSignName) {
    result.custodianSignName = result.name;
  }

  return result;
}

export interface BatchUnitRow {
  id: string;
  macAddress: string;
  name: string;
  department: string;
  section: string;
  assetDesc: string;
  model: string;
  serialNo: string;
  collectorName: string;
  userId: string;
  pdaName: string;
  staffNo: string;
  costCenter: string;
  contactNo: string;
  suppliers: string;
  issuedDate: string;
  accessories: string;
  statusItem: StatusItem;
  remark: string;
}

export function createEmptyBatchRow(): BatchUnitRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    macAddress: '',
    name: '',
    department: '',
    section: '',
    assetDesc: '',
    model: '',
    serialNo: '',
    collectorName: '',
    userId: '',
    pdaName: '',
    staffNo: '',
    costCenter: '',
    contactNo: '',
    suppliers: '',
    issuedDate: '',
    accessories: '',
    statusItem: '',
    remark: '',
  };
}

export function isBatchRowPopulated(r: BatchUnitRow): boolean {
  return Boolean(
    r.macAddress.trim() ||
      r.pdaName.trim() ||
      r.serialNo.trim() ||
      r.name.trim() ||
      r.staffNo.trim() ||
      r.contactNo.trim() ||
      r.userId.trim() ||
      r.model.trim() ||
      r.assetDesc.trim()
  );
}

export function createSampleBatchRows(): BatchUnitRow[] {
  const today = getTodayISO();
  return [
    {
      id: 'row-sample-1',
      macAddress: 'C4:EF:DA:38:F1:29',
      name: '',
      department: 'Manufacturing Operations',
      section: 'Chassis Line 2',
      assetDesc: 'PDA scanner',
      model: 'Honeywell',
      serialNo: '26148B3FOF',
      collectorName: '',
      userId: 'ASSYSCHASSIS2C',
      pdaName: 'ASSYSCHASSIS2C',
      staffNo: '',
      costCenter: 'CC-2105-TM',
      contactNo: '',
      suppliers: '',
      issuedDate: today,
      accessories: 'Charging Cable, Charger',
      statusItem: 'New',
      remark: '',
    },
    {
      id: 'row-sample-2',
      macAddress: 'C4:EF:DA:38:F7:13',
      name: '',
      department: 'Manufacturing Operations',
      section: 'Final Assembly 1',
      assetDesc: 'PDA scanner',
      model: 'Honeywell',
      serialNo: '26148B400E',
      collectorName: '',
      userId: 'ASSYFINAL1E',
      pdaName: 'ASSYFINAL1E',
      staffNo: '',
      costCenter: 'CC-2105-TM',
      contactNo: '',
      suppliers: '',
      issuedDate: today,
      accessories: 'Charging Cable, Charger',
      statusItem: 'New',
      remark: '',
    },
    {
      id: 'row-sample-3',
      macAddress: 'C4:EF:DA:38:F0:E1',
      name: '',
      department: 'Manufacturing Operations',
      section: 'Final Assembly 1',
      assetDesc: 'PDA scanner',
      model: 'Honeywell',
      serialNo: '26148B3FE7',
      collectorName: '',
      userId: 'ASSYFINAL1F',
      pdaName: 'ASSYFINAL1F',
      staffNo: '',
      costCenter: 'CC-2105-TM',
      contactNo: '',
      suppliers: '',
      issuedDate: today,
      accessories: 'Charging Cable, Charger',
      statusItem: 'New',
      remark: '',
    },
  ];
}

export function normalizeDateInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Malaysia / PROTON standard DD/MM/YYYY or D/M/YYYY
  const dmy = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (dmy) {
    let day = Number(dmy[1]);
    let month = Number(dmy[2]);
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    // Handle MM/DD/YYYY gracefully if middle token > 12
    if (month > 12 && day <= 12) {
      const swap = day;
      day = month;
      month = swap;
    }
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return trimmed;
}

export function normalizeStatusValue(raw: string): StatusItem {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('new')) return 'New';
  if (lower.includes('loan')) return 'Loan';
  if (lower.includes('replace')) return 'Replace';
  return '';
}

/**
 * Merges shared form defaults with a single batch unit row into a complete CustodianFormData record.
 * Every non-empty cell on the row overrides the shared default; blank cells fall back cleanly.
 */
export function mergeBatchRowWithDefaults(
  defaults: CustodianFormData,
  row: BatchUnitRow
): CustodianFormData {
  const resolvedName = row.name.trim() || defaults.name;
  const resolvedCollector = row.collectorName.trim() || resolvedName || defaults.collectorName;
  const resolvedDate = row.issuedDate.trim() || defaults.issuedDate;

  return {
    ...defaults,
    macAddress: row.macAddress.trim() ? formatMacAddress(row.macAddress) : '',
    name: resolvedName,
    department: row.department.trim() || defaults.department,
    section: row.section.trim() || defaults.section,
    assetDesc: row.assetDesc.trim() || defaults.assetDesc,
    model: row.model.trim() || defaults.model,
    serialNo: row.serialNo.trim(),
    collectorName: resolvedCollector,
    userId: row.userId.trim(),
    pdaName: row.pdaName.trim(),
    staffNo: row.staffNo.trim() || defaults.staffNo,
    costCenter: row.costCenter.trim() || defaults.costCenter,
    contactNo: row.contactNo.trim() || defaults.contactNo,
    suppliers: row.suppliers.trim() || defaults.suppliers,
    issuedDate: resolvedDate,
    accessories: row.accessories.trim() || defaults.accessories,
    statusItem: row.statusItem || defaults.statusItem,
    remark: row.remark.trim() || defaults.remark,
    custodianSignName: resolvedName || defaults.custodianSignName,
    custodianSignDate: defaults.custodianSignDate || resolvedDate,
    issuedByDate: defaults.issuedByDate || resolvedDate,
  };
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.trim());
  }
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses pasted CSV or Excel/Sheets tab-separated rows into BatchUnitRow entries.
 * Supports header detection for all 18 PROTON Custodian columns as well as direct positional pasting.
 */
export function parseBatchSpreadsheetText(raw: string): BatchUnitRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const rows = lines.map((line) => splitDelimitedLine(line, delimiter));

  type BatchCol = keyof Omit<BatchUnitRow, 'id'>;
  // Default positional order matches the exact 18-column PROTON Excel template (A through R)
  const default18Order: BatchCol[] = [
    'macAddress',
    'name',
    'department',
    'section',
    'assetDesc',
    'model',
    'serialNo',
    'collectorName',
    'userId',
    'pdaName',
    'staffNo',
    'costCenter',
    'contactNo',
    'suppliers',
    'issuedDate',
    'accessories',
    'statusItem',
    'remark',
  ];

  const headerToCol = (header: string): BatchCol | null => {
    const h = header.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!h) return null;
    if (h.includes('mac')) return 'macAddress';
    if (h.includes('pdaname') || h === 'pda' || h === 'hostname' || h === 'devicename') return 'pdaName';
    if (h.includes('serial') || h === 'sn' || h === 'sno') return 'serialNo';
    if (h.includes('collector')) return 'collectorName';
    if (h.includes('staff') || h.includes('empid') || h.includes('employeeno')) return 'staffNo';
    if (h.includes('contact') || h.includes('phone') || h.includes('mobile') || h === 'hp' || h === 'tel') return 'contactNo';
    if (h.includes('userid') || h === 'username' || h === 'login') return 'userId';
    if (h.includes('dept') || h.includes('department')) return 'department';
    if (h.includes('costcent') || h === 'cc') return 'costCenter';
    if (h.includes('section') || h === 'unit') return 'section';
    if (h.includes('assetdesc') || h === 'description' || h === 'desc') return 'assetDesc';
    if (h.includes('model')) return 'model';
    if (h.includes('supplier') || h.includes('vendor')) return 'suppliers';
    if (h.includes('issueddate') || h.includes('dateissued') || h === 'date') return 'issuedDate';
    if (h.includes('accessor')) return 'accessories';
    if (h.includes('status')) return 'statusItem';
    if (h.includes('remark') || h.includes('note')) return 'remark';
    if (h === 'name' || h.includes('custodian')) return 'name';
    return null;
  };

  const firstRowMapped = rows[0].map(headerToCol);
  const headerMatches = firstRowMapped.filter(Boolean).length;
  const hasHeader = headerMatches >= 2;

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const columnMap: Array<BatchCol | null> = hasHeader ? firstRowMapped : default18Order;

  return dataRows
    .map((cells, idx) => {
      const entry = createEmptyBatchRow();
      entry.id = `row-imp-${Date.now()}-${idx}`;
      cells.forEach((cellVal, colIdx) => {
        const colKey = columnMap[colIdx];
        if (!colKey || !cellVal) return;
        if (colKey === 'macAddress') {
          entry.macAddress = formatMacAddress(cellVal);
        } else if (colKey === 'issuedDate') {
          entry.issuedDate = normalizeDateInput(cellVal);
        } else if (colKey === 'statusItem') {
          entry.statusItem = normalizeStatusValue(cellVal);
        } else {
          entry[colKey] = cellVal;
        }
      });
      return entry;
    })
    .filter(isBatchRowPopulated);
}

