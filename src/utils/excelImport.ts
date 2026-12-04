import * as XLSX from 'xlsx';
import {
  BatchUnitRow,
  CustodianFormData,
  createEmptyBatchRow,
  formatMacAddress,
  isBatchRowPopulated,
  normalizeDateInput,
  normalizeStatusValue,
} from '../types/form';

export type ImportTargetField =
  | 'ignore'
  // All 18 PROTON Custodian Form table columns (stored per-row so mixed batches work natively)
  | 'macAddress'
  | 'name'
  | 'department'
  | 'section'
  | 'assetDesc'
  | 'model'
  | 'serialNo'
  | 'collectorName'
  | 'userId'
  | 'pdaName'
  | 'staffNo'
  | 'costCenter'
  | 'contactNo'
  | 'suppliers'
  | 'issuedDate'
  | 'accessories'
  | 'statusItem'
  | 'remark'
  // Optional approval sign-off columns (applied to shared defaults)
  | 'certifiedByName'
  | 'issuedByName'
  | 'approvedByName';

export const UNIT_TARGET_FIELDS: Array<{ value: ImportTargetField; label: string }> = [
  { value: 'macAddress', label: 'Mac Address' },
  { value: 'name', label: 'Name' },
  { value: 'department', label: 'Department' },
  { value: 'section', label: 'Section' },
  { value: 'assetDesc', label: 'Asset Desc' },
  { value: 'model', label: 'Model *' },
  { value: 'serialNo', label: 'Serial No*' },
  { value: 'collectorName', label: 'Collector Name' },
  { value: 'userId', label: 'User ID' },
  { value: 'pdaName', label: 'PDA Name' },
  { value: 'staffNo', label: 'Staff No' },
  { value: 'costCenter', label: 'Cost Center' },
  { value: 'contactNo', label: 'Contact No*' },
  { value: 'suppliers', label: 'Suppliers' },
  { value: 'issuedDate', label: 'Issued Date *' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'statusItem', label: 'Status Items' },
  { value: 'remark', label: 'Remark' },
];

export const APPROVAL_TARGET_FIELDS: Array<{ value: ImportTargetField; label: string }> = [
  { value: 'certifiedByName', label: 'Approval: Certified By (Senior Manager)' },
  { value: 'issuedByName', label: 'Approval: Issued By (GICT)' },
  { value: 'approvedByName', label: 'Approval: Approved By (GICT)' },
];

export interface ParsedExcelSheet {
  name: string;
  rawRows: string[][];
  columnCount: number;
  hasHeaderRow: boolean;
  headers: string[];
  suggestedMapping: ImportTargetField[];
}

export interface ParsedExcelWorkbook {
  fileName: string;
  sheets: ParsedExcelSheet[];
}

function guessFieldFromHeader(header: string): ImportTargetField {
  const h = header.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!h) return 'ignore';

  if (h.includes('mac')) return 'macAddress';
  if (h.includes('pdaname') || h === 'pda' || h === 'hostname' || h === 'devicename' || h === 'assettag') {
    return 'pdaName';
  }
  if (h.includes('serial') || h === 'sn' || h === 'sno' || h === 'imei') return 'serialNo';
  if (h.includes('collector')) return 'collectorName';
  if (h.includes('certified') || h.includes('seniormanager') || h === 'manager') return 'certifiedByName';
  if (h.includes('issuedby')) return 'issuedByName';
  if (h.includes('approvedby')) return 'approvedByName';
  if (h.includes('staff') || h.includes('empid') || h.includes('empno') || h.includes('employeeno')) {
    return 'staffNo';
  }
  if (
    h.includes('contact') ||
    h.includes('phone') ||
    h.includes('mobile') ||
    h === 'hp' ||
    h === 'tel' ||
    h === 'hpno'
  ) {
    return 'contactNo';
  }
  if (h.includes('userid') || h === 'username' || h === 'login' || h === 'adid') return 'userId';
  if (h.includes('dept') || h.includes('department')) return 'department';
  if (h.includes('costcent') || h === 'cc') return 'costCenter';
  if (h.includes('section') || h === 'unit') return 'section';
  if (h.includes('assetdesc') || h === 'description' || h === 'desc') return 'assetDesc';
  if (h.includes('model')) return 'model';
  if (h.includes('supplier') || h.includes('vendor')) return 'suppliers';
  if (h.includes('issueddate') || h.includes('dateissued') || h === 'date') return 'issuedDate';
  if (h.includes('accessor')) return 'accessories';
  if (h.includes('status')) return 'statusItem';
  if (h.includes('remark') || h.includes('note') || h.includes('comment')) return 'remark';
  if (h === 'name' || h.includes('custodian') || h.includes('fullname') || h.includes('receiver')) {
    return 'name';
  }

  return 'ignore';
}

// Exact column order matching the official PROTON 18-column Excel batch template (Columns A–R)
const DEFAULT_18_COL_ORDER: ImportTargetField[] = [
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

function formatExcelCellToString(cell: XLSX.CellObject | undefined): string {
  if (!cell) return '';

  // Native Date object or Excel date-formatted numeric serial -> unambiguous YYYY-MM-DD
  if (cell.t === 'd' && cell.v instanceof Date) {
    const y = cell.v.getFullYear();
    const m = String(cell.v.getMonth() + 1).padStart(2, '0');
    const d = String(cell.v.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (cell.t === 'n' && typeof cell.v === 'number') {
    const isExcelDate =
      (typeof cell.z === 'string' && XLSX.SSF.is_date(cell.z)) ||
      (typeof cell.w === 'string' && /^\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}$/.test(cell.w.trim()));

    if (isExcelDate && cell.v > 20000 && cell.v < 90000) {
      const parsed = XLSX.SSF.parse_date_code(cell.v);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(
          2,
          '0'
        )}`;
      }
    }
    return (cell.w ?? String(cell.v)).trim();
  }

  return String(cell.w ?? cell.v ?? '').trim();
}

/**
 * Reads an uploaded Excel (.xlsx, .xls, .ods) or CSV file and extracts all non-empty sheets
 * with exact date decoding, automatic column header detection, and field mapping suggestions.
 */
export async function parseExcelWorkbookFile(file: File): Promise<ParsedExcelWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellNF: true, cellDates: false });

  const sheets: ParsedExcelSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    if (!ws || !ws['!ref']) continue;

    const range = XLSX.utils.decode_range(ws['!ref']);
    const colCount = range.e.c - range.s.c + 1;
    const rawRows: string[][] = [];

    for (let r = range.s.r; r <= range.e.r; r++) {
      const rowValues: string[] = [];
      let hasAnyContent = false;
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const val = formatExcelCellToString(ws[addr]);
        if (val) hasAnyContent = true;
        rowValues.push(val);
      }
      if (hasAnyContent) {
        rawRows.push(rowValues);
      }
    }

    if (rawRows.length === 0) continue;

    const firstRow = rawRows[0];
    const guessedFromFirst = firstRow.map(guessFieldFromHeader);
    const matchedHeadersCount = guessedFromFirst.filter((f) => f !== 'ignore').length;
    const hasHeaderRow = matchedHeadersCount >= 2;

    const used = new Set<ImportTargetField>();
    const dedupedMapping = (hasHeaderRow
      ? guessedFromFirst
      : firstRow.map((_, idx) => DEFAULT_18_COL_ORDER[idx] ?? 'ignore')
    ).map((field) => {
      if (field === 'ignore') return 'ignore';
      if (used.has(field)) return 'ignore';
      used.add(field);
      return field;
    });

    const headers = firstRow.map((cell, idx) =>
      hasHeaderRow && cell ? cell : `Column ${idx + 1}`
    );

    sheets.push({
      name: sheetName,
      rawRows,
      columnCount: colCount,
      hasHeaderRow,
      headers,
      suggestedMapping: dedupedMapping,
    });
  }

  if (sheets.length === 0) {
    throw new Error('The selected workbook does not contain any readable rows.');
  }

  return {
    fileName: file.name,
    sheets,
  };
}

/**
 * Converts a parsed Excel sheet + user column mapping into full 18-column BatchUnitRow records,
 * plus uniform shared default suggestions for fields shared identically across rows.
 */
export function buildBatchImportResult(
  sheet: ParsedExcelSheet,
  mapping: ImportTargetField[],
  hasHeaderRow: boolean
): {
  unitRows: BatchUnitRow[];
  sharedUpdates: Partial<CustodianFormData>;
} {
  const dataRows = hasHeaderRow ? sheet.rawRows.slice(1) : sheet.rawRows;
  const sharedUpdates: Partial<CustodianFormData> = {};
  const unitRows: BatchUnitRow[] = [];

  dataRows.forEach((cells, rowIdx) => {
    const unit = createEmptyBatchRow();
    unit.id = `row-xlsx-${Date.now()}-${rowIdx}-${Math.random().toString(36).slice(2, 5)}`;

    cells.forEach((rawVal, colIdx) => {
      const val = rawVal.trim();
      if (!val) return;
      const target = mapping[colIdx];
      if (!target || target === 'ignore') return;

      switch (target) {
        case 'macAddress':
          unit.macAddress = formatMacAddress(val);
          break;
        case 'issuedDate':
          unit.issuedDate = normalizeDateInput(val);
          break;
        case 'statusItem':
          unit.statusItem = normalizeStatusValue(val);
          break;
        case 'name':
        case 'department':
        case 'section':
        case 'assetDesc':
        case 'model':
        case 'serialNo':
        case 'collectorName':
        case 'userId':
        case 'pdaName':
        case 'staffNo':
        case 'costCenter':
        case 'contactNo':
        case 'suppliers':
        case 'accessories':
        case 'remark':
          unit[target] = val;
          break;
        case 'certifiedByName':
        case 'issuedByName':
        case 'approvedByName':
          if (!sharedUpdates[target]) {
            sharedUpdates[target] = val;
          }
          break;
      }
    });

    if (isBatchRowPopulated(unit)) {
      unitRows.push(unit);
    }
  });

  // If all imported rows share a single uniform value for common batch defaults (e.g. Model, Asset Desc,
  // Issued Date, Accessories, Status Items, Department, Cost Center, Section, Suppliers),
  // expose them as optional shared default updates so newly added manual rows stay consistent too.
  if (unitRows.length > 0) {
    const candidateSharedKeys: Array<
      | 'department'
      | 'section'
      | 'assetDesc'
      | 'model'
      | 'costCenter'
      | 'suppliers'
      | 'issuedDate'
      | 'accessories'
      | 'statusItem'
    > = [
      'department',
      'section',
      'assetDesc',
      'model',
      'costCenter',
      'suppliers',
      'issuedDate',
      'accessories',
      'statusItem',
    ];

    for (const key of candidateSharedKeys) {
      const distinctValues = new Set(
        unitRows.map((r) => String(r[key] ?? '').trim()).filter(Boolean)
      );
      if (distinctValues.size === 1) {
        const [onlyVal] = Array.from(distinctValues);
        (sharedUpdates as Record<string, string>)[key] = onlyVal;
      }
    }
  }

  return { unitRows, sharedUpdates };
}

/**
 * Generates and downloads an Excel (.xlsx) batch template matching the exact 18-column
 * PROTON Custodian of Company Asset sheet layout (Columns A–R).
 */
export function downloadExcelBatchTemplate(): void {
  const headers = [
    'Mac Address',
    'Name',
    'Department',
    'Section',
    'Asset Desc',
    'Model *',
    'Serial No*',
    'Collector Name',
    'User ID',
    'PDA Name',
    'Staff No',
    'Cost Center',
    'Contact No*',
    'Suppliers',
    'Issued Date *',
    'Accessories',
    'Status Items',
    'Remark',
  ];

  const exampleRows = [
    [
      'c4:ef:da:38:f1:29',
      '',
      '',
      '',
      'PDA scanner',
      'Honeywell',
      '26148B3FOF',
      '',
      'ASSYSCHASSIS2C',
      'ASSYSCHASSIS2C',
      '',
      '',
      '',
      '',
      '12/03/2026',
      'Charging Cable, Charger',
      'New',
      '',
    ],
    [
      'c4:ef:da:38:f7:13',
      '',
      '',
      '',
      'PDA scanner',
      'Honeywell',
      '26148B400E',
      '',
      'ASSYFINAL1E',
      'ASSYFINAL1E',
      '',
      '',
      '',
      '',
      '12/03/2026',
      'Charging Cable, Charger',
      'New',
      '',
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...exampleRows]);
  ws['!cols'] = [
    { wch: 19 }, // A: Mac Address
    { wch: 22 }, // B: Name
    { wch: 20 }, // C: Department
    { wch: 18 }, // D: Section
    { wch: 16 }, // E: Asset Desc
    { wch: 14 }, // F: Model *
    { wch: 16 }, // G: Serial No*
    { wch: 18 }, // H: Collector Name
    { wch: 18 }, // I: User ID
    { wch: 18 }, // J: PDA Name
    { wch: 12 }, // K: Staff No
    { wch: 14 }, // L: Cost Center
    { wch: 15 }, // M: Contact No*
    { wch: 18 }, // N: Suppliers
    { wch: 14 }, // O: Issued Date *
    { wch: 24 }, // P: Accessories
    { wch: 12 }, // Q: Status Items
    { wch: 20 }, // R: Remark
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'PDA Batch');
  XLSX.writeFile(wb, 'PROTON_PDA_Batch_Template.xlsx');
}
