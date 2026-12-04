import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BatchUnitRow,
  CustodianFormData,
  DEPARTMENT_PRESETS,
  FormFieldKey,
  mergeBatchRowWithDefaults,
} from '../types/form';
import {
  APPROVAL_TARGET_FIELDS,
  ImportTargetField,
  ParsedExcelWorkbook,
  UNIT_TARGET_FIELDS,
} from '../utils/excelImport';
import { DocumentPreview } from './DocumentPreview';

interface ReviewWorkspaceProps {
  fileName: string;
  workbook: ParsedExcelWorkbook | null;
  selectedSheetIndex: number;
  hasHeaderRow: boolean;
  columnMapping: ImportTargetField[];
  rows: BatchUnitRow[];
  sharedOverrides: CustodianFormData;
  isExporting: boolean;
  onSelectSheet: (index: number) => void;
  onToggleHasHeader: (hasHeader: boolean) => void;
  onChangeColumnMapping: (mapping: ImportTargetField[]) => void;
  onChangeSharedOverride: <K extends FormFieldKey>(
    field: K,
    value: CustodianFormData[K]
  ) => void;
  onClearSharedOverrides: () => void;
  onRemoveRow: (id: string) => void;
  onReplaceFile: (file: File) => void;
  onResetSession: () => void;
  onDownloadCombinedPdf: (mergedItems: CustodianFormData[]) => void;
}

export function ReviewWorkspace({
  fileName,
  workbook,
  selectedSheetIndex,
  hasHeaderRow,
  columnMapping,
  rows,
  sharedOverrides,
  isExporting,
  onSelectSheet,
  onToggleHasHeader,
  onChangeColumnMapping,
  onChangeSharedOverride,
  onClearSharedOverrides,
  onRemoveRow,
  onReplaceFile,
  onResetSession,
  onDownloadCombinedPdf,
}: ReviewWorkspaceProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSharedPanel, setShowSharedPanel] = useState(false);
  const [showMappingPanel, setShowMappingPanel] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');
  const [mobilePane, setMobilePane] = useState<'list' | 'preview'>('list');
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const mergedItems = useMemo(
    () => rows.map((row) => mergeBatchRowWithDefaults(sharedOverrides, row)),
    [rows, sharedOverrides]
  );

  useEffect(() => {
    if (selectedIndex >= rows.length && rows.length > 0) {
      setSelectedIndex(rows.length - 1);
    }
  }, [rows.length, selectedIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(rows.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rows.length]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows
      .map((row, index) => ({ row, merged: mergedItems[index], index }))
      .filter(({ merged }) => {
        if (!q) return true;
        return [
          merged.pdaName,
          merged.userId,
          merged.serialNo,
          merged.macAddress,
          merged.name,
          merged.staffNo,
          merged.model,
          merged.department,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [rows, mergedItems, searchQuery]);

  const missingStats = useMemo(() => {
    let missingAny = 0;
    for (const item of mergedItems) {
      if (
        !item.model.trim() ||
        !item.issuedDate.trim() ||
        !item.serialNo.trim() ||
        !item.contactNo.trim()
      ) {
        missingAny++;
      }
    }
    return missingAny;
  }, [mergedItems]);

  const activeSharedCount = useMemo(() => {
    const keys: FormFieldKey[] = [
      'department',
      'section',
      'costCenter',
      'suppliers',
      'contactNo',
      'certifiedByName',
      'issuedByName',
      'approvedByName',
    ];
    return keys.filter((k) => Boolean(String(sharedOverrides[k] ?? '').trim())).length;
  }, [sharedOverrides]);

  const activeMerged = mergedItems[selectedIndex] ?? mergedItems[0];
  const activeSheet = workbook?.sheets[selectedSheetIndex] ?? null;

  const getRowMissingLabels = (item: CustodianFormData): string[] => {
    const missing: string[] = [];
    if (!item.model.trim()) missing.push('Model');
    if (!item.serialNo.trim()) missing.push('Serial No');
    if (!item.issuedDate.trim()) missing.push('Issued Date');
    if (!item.contactNo.trim()) missing.push('Contact No');
    return missing;
  };

  const sharedInputCls =
    'w-full h-9 px-2.5 text-xs bg-white border border-[#D9DCE2] rounded-md text-[#111317] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111317] focus:ring-1 focus:ring-[#111317] transition-colors';

  return (
    <div className="flex-1 flex flex-col">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".xlsx,.xls,.ods,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onReplaceFile(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Mobile Pane Switcher */}
      <div className="no-print lg:hidden bg-white border-b border-[#E4E6EB] px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-0.5 bg-[#F0F1F4] rounded-md">
          <button
            type="button"
            onClick={() => setMobilePane('list')}
            className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
              mobilePane === 'list' ? 'bg-white text-[#111317] shadow-xs' : 'text-[#6B7280]'
            }`}
          >
            Unit List ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
              mobilePane === 'preview' ? 'bg-white text-[#111317] shadow-xs' : 'text-[#6B7280]'
            }`}
          >
            A4 Preview
          </button>
        </div>

        <button
          type="button"
          onClick={() => replaceInputRef.current?.click()}
          className="text-xs font-medium text-[#4B5563] hover:text-[#111317] cursor-pointer"
        >
          Replace File
        </button>
      </div>

      {/* Main Split Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100vh-56px)] lg:overflow-hidden">
        {/* Left Pane: File Controls, Optional Shared Fill, and Clickable Unit List */}
        <motion.aside
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className={`no-print lg:col-span-5 bg-white lg:border-r border-[#E4E6EB] flex flex-col overflow-hidden ${
            mobilePane === 'list' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* File Summary Header */}
          <div className="px-6 py-4 border-b border-[#E4E6EB] space-y-2.5 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p
                  className="text-sm font-semibold text-[#111317] font-mono truncate"
                  title={fileName}
                >
                  {fileName}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]">
                  <span className="font-medium text-[#111317] tabular-nums">
                    {rows.length} {rows.length === 1 ? 'unit' : 'units'} ready
                  </span>
                  {missingStats > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C8102E] tabular-nums">
                        {missingStats} with blank required fields
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111317] bg-[#F4F5F7] hover:bg-[#E8EAEE] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={onResetSession}
                  title="Return to Start Screen"
                  className="p-1.5 text-[#6B7280] hover:text-[#111317] rounded-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Multi-sheet selector & optional column mapping trigger */}
            {workbook && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                {workbook.sheets.length > 1 ? (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5563]">
                    <span>Sheet:</span>
                    <select
                      value={selectedSheetIndex}
                      onChange={(e) => {
                        onSelectSheet(Number(e.target.value));
                        setSelectedIndex(0);
                      }}
                      className="h-7 px-2 text-xs bg-[#F4F5F7] border border-[#D9DCE2] rounded text-[#111317] focus:outline-none focus:border-[#111317] cursor-pointer"
                    >
                      {workbook.sheets.map((s, idx) => (
                        <option key={s.name} value={idx}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className="text-[11px] text-[#6B7280]">
                    Sheet: {activeSheet?.name || 'Sheet1'}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setShowMappingPanel((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#111317] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{showMappingPanel ? 'Hide Column Mapping' : 'Adjust Column Mapping'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Optional Column Mapping Drawer */}
          {showMappingPanel && activeSheet && (
            <div className="px-6 py-3.5 border-b border-[#E4E6EB] bg-[#F8F9FB] space-y-3 shrink-0 max-h-[260px] overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111317]">Excel Column Mapping</span>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasHeaderRow}
                    onChange={(e) => onToggleHasHeader(e.target.checked)}
                    className="rounded border-[#CBD0D8] accent-[#111317]"
                  />
                  <span>First row is header</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeSheet.headers.map((headerLabel, colIdx) => (
                  <div
                    key={`${activeSheet.name}-map-${colIdx}`}
                    className="flex items-center justify-between gap-2 bg-white border border-[#E4E6EB] rounded px-2.5 py-1.5"
                  >
                    <span
                      className="text-xs text-[#374151] truncate max-w-[115px]"
                      title={headerLabel}
                    >
                      {headerLabel}
                    </span>
                    <select
                      value={columnMapping[colIdx] ?? 'ignore'}
                      onChange={(e) => {
                        const next = [...columnMapping];
                        next[colIdx] = e.target.value as ImportTargetField;
                        onChangeColumnMapping(next);
                      }}
                      className="h-7 px-1.5 text-xs bg-[#F8F9FB] border border-[#D9DCE2] rounded text-[#111317] focus:outline-none focus:border-[#111317] max-w-[140px] cursor-pointer"
                    >
                      <option value="ignore">Ignore</option>
                      <optgroup label="Form Columns (A–R)">
                        {UNIT_TARGET_FIELDS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Approval Sign-Offs">
                        {APPROVAL_TARGET_FIELDS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Collapsible Fill Blank Shared Fields Panel */}
          <div className="border-b border-[#E4E6EB] shrink-0">
            <button
              type="button"
              onClick={() => setShowSharedPanel((v) => !v)}
              className="w-full px-6 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8F9FB] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#111317]">
                  Fill Blank Shared Fields &amp; Approvers
                </span>
                <span className="text-xs text-[#6B7280] ml-1.5">
                  {activeSharedCount > 0
                    ? `· ${activeSharedCount} set`
                    : '· Optional (applies to empty cells)'}
                </span>
              </div>
              {showSharedPanel ? (
                <ChevronUp className="w-4 h-4 text-[#6B7280] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
              )}
            </button>

            {showSharedPanel && (
              <div className="px-6 pb-4 pt-2 bg-[#F8F9FB] space-y-3 border-t border-[#ECEEF2]">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Department
                    </label>
                    <input
                      list="shared-dept-options"
                      type="text"
                      value={sharedOverrides.department}
                      onChange={(e) => onChangeSharedOverride('department', e.target.value)}
                      placeholder="e.g. Manufacturing"
                      className={sharedInputCls}
                    />
                    <datalist id="shared-dept-options">
                      {DEPARTMENT_PRESETS.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">Section</label>
                    <input
                      type="text"
                      value={sharedOverrides.section}
                      onChange={(e) => onChangeSharedOverride('section', e.target.value)}
                      placeholder="e.g. Final Assembly"
                      className={sharedInputCls}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Cost Center
                    </label>
                    <input
                      type="text"
                      value={sharedOverrides.costCenter}
                      onChange={(e) => onChangeSharedOverride('costCenter', e.target.value)}
                      placeholder="e.g. CC-2105-TM"
                      className={`${sharedInputCls} font-mono tabular-nums`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Contact No *
                    </label>
                    <input
                      type="tel"
                      value={sharedOverrides.contactNo}
                      onChange={(e) => onChangeSharedOverride('contactNo', e.target.value)}
                      placeholder="Shared phone / ext"
                      className={`${sharedInputCls} font-mono tabular-nums`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Suppliers
                    </label>
                    <input
                      type="text"
                      value={sharedOverrides.suppliers}
                      onChange={(e) => onChangeSharedOverride('suppliers', e.target.value)}
                      placeholder="Vendor name"
                      className={sharedInputCls}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Certified By (Senior Mgr)
                    </label>
                    <input
                      type="text"
                      value={sharedOverrides.certifiedByName}
                      onChange={(e) => onChangeSharedOverride('certifiedByName', e.target.value)}
                      placeholder="Senior Manager name"
                      className={sharedInputCls}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Issued By (GICT)
                    </label>
                    <input
                      type="text"
                      value={sharedOverrides.issuedByName}
                      onChange={(e) => onChangeSharedOverride('issuedByName', e.target.value)}
                      placeholder="GICT Officer name"
                      className={sharedInputCls}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4B5563]">
                      Approved By (GICT)
                    </label>
                    <input
                      type="text"
                      value={sharedOverrides.approvedByName}
                      onChange={(e) => onChangeSharedOverride('approvedByName', e.target.value)}
                      placeholder="GICT Approver name"
                      className={sharedInputCls}
                    />
                  </div>
                </div>

                {activeSharedCount > 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onClearSharedOverrides}
                      className="text-xs font-medium text-[#6B7280] hover:text-[#C8102E] cursor-pointer"
                    >
                      Clear shared overrides
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Search Bar (shown when batch has more than 5 units) */}
          {rows.length > 5 && (
            <div className="px-6 py-2.5 border-b border-[#ECEEF2] shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter units by PDA name, serial no, MAC, or staff..."
                  className="w-full h-8 pl-8 pr-3 text-xs bg-[#F8F9FB] border border-[#E4E6EB] rounded-md text-[#111317] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none focus:border-[#111317]"
                />
              </div>
            </div>
          )}

          {/* Scrollable Interactive Unit List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#ECEEF2]">
            {filteredEntries.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-[#6B7280]">
                No matching units for “{searchQuery}”.
              </div>
            ) : (
              filteredEntries.map(({ row, merged, index }) => {
                const isSelected = index === selectedIndex;
                const missing = getRowMissingLabels(merged);
                const primaryLabel =
                  merged.pdaName || merged.userId || merged.serialNo || `Unit ${index + 1}`;
                const metaParts = [merged.serialNo, merged.model, merged.macAddress].filter(
                  Boolean
                );

                return (
                  <div
                    key={row.id}
                    onClick={() => {
                      setSelectedIndex(index);
                      setMobilePane('preview');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedIndex(index);
                      }
                    }}
                    className={`px-6 py-3.5 flex items-start justify-between gap-3 cursor-pointer transition-colors duration-100 ${
                      isSelected ? 'bg-[#F4F5F7]' : 'bg-white hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`text-xs font-mono tabular-nums pt-0.5 w-6 shrink-0 ${
                          isSelected ? 'font-bold text-[#C8102E]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span
                            className={`text-sm font-mono truncate ${
                              isSelected
                                ? 'font-semibold text-[#111317]'
                                : 'font-medium text-[#2D323A]'
                            }`}
                          >
                            {primaryLabel}
                          </span>
                          {merged.name && (
                            <span className="text-xs text-[#6B7280] truncate">
                              · {merged.name}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#6B7280] font-mono tabular-nums truncate">
                          {metaParts.join(' · ') || 'No device identifiers'}
                        </p>

                        {missing.length > 0 && (
                          <p className="text-[11px] text-[#C8102E]">
                            Blank: {missing.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveRow(row.id);
                      }}
                      title="Exclude this unit from PDF"
                      aria-label={`Remove ${primaryLabel}`}
                      className="p-1.5 text-[#CBD0D8] hover:text-[#C8102E] rounded transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky PROTON Crimson Primary Export Footer */}
          <div className="px-6 py-4 border-t border-[#E4E6EB] bg-[#F8F9FB] space-y-2.5 shrink-0">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>Single print-ready file</span>
              <span className="font-mono tabular-nums font-medium text-[#111317]">
                {mergedItems.length} A4 {mergedItems.length === 1 ? 'page' : 'pages'}
              </span>
            </div>

            <button
              type="button"
              disabled={isExporting || mergedItems.length === 0}
              onClick={() => onDownloadCombinedPdf(mergedItems)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#C8102E] hover:bg-[#A60D26] disabled:opacity-50 rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                Download Combined PDF ({mergedItems.length}{' '}
                {mergedItems.length === 1 ? 'Page' : 'Pages'})
              </span>
            </button>
          </div>
        </motion.aside>

        {/* Right Pane: Live A4 Preview */}
        <section
          className={`lg:col-span-7 proton-drafting-desk flex flex-col overflow-hidden ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Clean Light Corporate Pager & Zoom Bar */}
          <div className="no-print px-6 py-3 border-b border-[#D9DCE2] bg-white/95 backdrop-blur-xs flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#111317] tabular-nums">
                Page {rows.length > 0 ? selectedIndex + 1 : 0} of {rows.length}
              </span>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={selectedIndex <= 0}
                  onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous page"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#111317] bg-[#F4F5F7] hover:bg-[#E4E6EB] disabled:opacity-35 disabled:cursor-not-allowed rounded transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={selectedIndex >= rows.length - 1}
                  onClick={() => setSelectedIndex((i) => Math.min(rows.length - 1, i + 1))}
                  aria-label="Next page"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#111317] bg-[#F4F5F7] hover:bg-[#E4E6EB] disabled:opacity-35 disabled:cursor-not-allowed rounded transition-colors cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 p-0.5 bg-[#F0F1F4] rounded-md">
                <button
                  type="button"
                  onClick={() => setZoomMode('fit')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    zoomMode === 'fit'
                      ? 'bg-[#111317] text-white'
                      : 'text-[#4B5563] hover:text-[#111317]'
                  }`}
                >
                  Fit Width
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode('actual')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    zoomMode === 'actual'
                      ? 'bg-[#111317] text-white'
                      : 'text-[#4B5563] hover:text-[#111317]'
                  }`}
                >
                  100%
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print currently previewed page"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111317] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Page</span>
              </button>
            </div>
          </div>

          {/* Live Illuminated A4 Sheet */}
          <div className="flex-1 overflow-hidden">
            {activeMerged && (
              <DocumentPreview data={activeMerged} zoomMode={zoomMode} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
