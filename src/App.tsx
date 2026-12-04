import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, FileDown, Loader2 } from 'lucide-react';
import { ReviewWorkspace } from './components/ReviewWorkspace';
import { StartWorkflow } from './components/StartWorkflow';
import {
  BatchUnitRow,
  CustodianFormData,
  FormFieldKey,
  createSampleBatchRows,
  mergeBatchRowWithDefaults,
} from './types/form';
import {
  ImportTargetField,
  ParsedExcelWorkbook,
  buildBatchImportResult,
  downloadExcelBatchTemplate,
  parseExcelWorkbookFile,
} from './utils/excelImport';
import { downloadBatchPdf } from './utils/pdfExporter';

function createBlankSharedOverrides(): CustodianFormData {
  return {
    macAddress: '',
    pdaName: '',
    assetDesc: '',
    suppliers: '',
    model: '',
    issuedDate: '',
    serialNo: '',
    accessories: '',
    statusItem: '',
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
    custodianSignDate: '',
    custodianSignature: '',
    certifiedByName: '',
    certifiedByDate: '',
    certifiedBySignature: '',
    issuedByName: '',
    issuedByDate: '',
    issuedBySignature: '',
    approvedByName: '',
    approvedByDate: '',
    approvedBySignature: '',
  };
}

export default function App() {
  const [workbook, setWorkbook] = useState<ParsedExcelWorkbook | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [selectedSheetIndex, setSelectedSheetIndex] = useState(0);
  const [hasHeaderRow, setHasHeaderRow] = useState(true);
  const [columnMapping, setColumnMapping] = useState<ImportTargetField[]>([]);
  const [rows, setRows] = useState<BatchUnitRow[]>([]);
  const [sharedOverrides, setSharedOverrides] = useState<CustodianFormData>(() =>
    createBlankSharedOverrides()
  );

  const [isParsing, setIsParsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'neutral' | 'error' } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showNotice = (text: string, tone: 'neutral' | 'error' = 'neutral') => {
    setNotice({ text, tone });
  };

  const hasLoadedBatch = rows.length > 0;

  const rebuildRowsFromSheet = (
    wb: ParsedExcelWorkbook,
    sheetIndex: number,
    mapping: ImportTargetField[],
    headerFlag: boolean
  ) => {
    const sheet = wb.sheets[sheetIndex];
    if (!sheet) return;
    const { unitRows, sharedUpdates } = buildBatchImportResult(sheet, mapping, headerFlag);
    setRows(unitRows);

    // Apply approval columns (Certified By, Issued By, Approved By) automatically if present in Excel
    const approvalUpdates: Partial<CustodianFormData> = {};
    if (sharedUpdates.certifiedByName) approvalUpdates.certifiedByName = sharedUpdates.certifiedByName;
    if (sharedUpdates.issuedByName) approvalUpdates.issuedByName = sharedUpdates.issuedByName;
    if (sharedUpdates.approvedByName) approvalUpdates.approvedByName = sharedUpdates.approvedByName;
    if (Object.keys(approvalUpdates).length > 0) {
      setSharedOverrides((prev) => ({ ...prev, ...approvalUpdates }));
    }
  };

  const handleSelectExcelFile = async (file: File) => {
    setIsParsing(true);
    setUploadError(null);
    try {
      const parsed = await parseExcelWorkbookFile(file);
      const firstSheet = parsed.sheets[0];
      const { unitRows, sharedUpdates } = buildBatchImportResult(
        firstSheet,
        firstSheet.suggestedMapping,
        firstSheet.hasHeaderRow
      );

      if (unitRows.length === 0) {
        setUploadError(
          'No device rows were found in this workbook. Make sure the sheet contains data below the header row.'
        );
        return;
      }

      setWorkbook(parsed);
      setFileName(parsed.fileName);
      setSelectedSheetIndex(0);
      setHasHeaderRow(firstSheet.hasHeaderRow);
      setColumnMapping(firstSheet.suggestedMapping);
      setRows(unitRows);

      const nextShared = createBlankSharedOverrides();
      if (sharedUpdates.certifiedByName) nextShared.certifiedByName = sharedUpdates.certifiedByName;
      if (sharedUpdates.issuedByName) nextShared.issuedByName = sharedUpdates.issuedByName;
      if (sharedUpdates.approvedByName) nextShared.approvedByName = sharedUpdates.approvedByName;
      setSharedOverrides(nextShared);

      showNotice(
        `Loaded ${unitRows.length} ${unitRows.length === 1 ? 'unit' : 'units'} from ${parsed.fileName}.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to read that file. Please upload .xlsx, .xls, or .csv.';
      setUploadError(msg);
      showNotice(msg, 'error');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSelectSheet = (sheetIdx: number) => {
    if (!workbook || !workbook.sheets[sheetIdx]) return;
    const sheet = workbook.sheets[sheetIdx];
    setSelectedSheetIndex(sheetIdx);
    setHasHeaderRow(sheet.hasHeaderRow);
    setColumnMapping(sheet.suggestedMapping);
    rebuildRowsFromSheet(workbook, sheetIdx, sheet.suggestedMapping, sheet.hasHeaderRow);
  };

  const handleToggleHasHeader = (nextHasHeader: boolean) => {
    setHasHeaderRow(nextHasHeader);
    if (workbook) {
      rebuildRowsFromSheet(workbook, selectedSheetIndex, columnMapping, nextHasHeader);
    }
  };

  const handleChangeColumnMapping = (nextMapping: ImportTargetField[]) => {
    setColumnMapping(nextMapping);
    if (workbook) {
      rebuildRowsFromSheet(workbook, selectedSheetIndex, nextMapping, hasHeaderRow);
    }
  };

  const handleLoadSampleBatch = () => {
    setWorkbook(null);
    setFileName('PROTON_PDA_Sample_Batch.xlsx');
    setRows(createSampleBatchRows());
    setSharedOverrides(createBlankSharedOverrides());
    setUploadError(null);
    showNotice('Loaded 3-unit sample batch for preview.');
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (next.length === 0) {
        setWorkbook(null);
        setFileName('');
      }
      return next;
    });
  };

  const handleResetSession = () => {
    setWorkbook(null);
    setFileName('');
    setRows([]);
    setSharedOverrides(createBlankSharedOverrides());
    setUploadError(null);
  };

  const handleDownloadTemplate = () => {
    downloadExcelBatchTemplate();
    showNotice('Downloaded PROTON_PDA_Batch_Template.xlsx.');
  };

  const mergedItems = useMemo(
    () => rows.map((row) => mergeBatchRowWithDefaults(sharedOverrides, row)),
    [rows, sharedOverrides]
  );

  const handleDownloadCombinedPdf = async (items: CustodianFormData[] = mergedItems) => {
    if (items.length === 0) return;
    setIsExporting(true);
    try {
      const baseSlug = fileName.replace(/\.[^/.]+$/, '') || 'Batch';
      const outputName = await downloadBatchPdf(items, baseSlug);
      showNotice(
        `Downloaded ${outputName} (${items.length} ${items.length === 1 ? 'page' : 'pages'}).`
      );
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to generate combined PDF.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleChangeSharedOverride = <K extends FormFieldKey>(
    field: K,
    value: CustodianFormData[K]
  ) => {
    setSharedOverrides((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111317]">
      {/* Top Bar: PROTON Corporate Obsidian 3-Zone Header */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#111317] text-white border-b border-white/10 px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Corporate Wordmark */}
        <button
          type="button"
          onClick={hasLoadedBatch ? handleResetSession : undefined}
          className={`text-base font-bold tracking-[0.04em] text-white font-display whitespace-nowrap shrink-0 ${
            hasLoadedBatch ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          PROTON <span className="font-medium tracking-normal text-[#A1A7B3]">Asset Desk</span>
        </button>

        {/* Zone 2: Minimalist 3-Step Workflow Rail */}
        <div className="hidden md:flex items-center gap-5 h-full text-xs whitespace-nowrap">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="h-full inline-flex items-center border-b-2 border-transparent text-[#A1A7B3] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            01. Export Template
          </button>
          <span className="text-white/20" aria-hidden="true">
            /
          </span>
          <span
            className={`h-full inline-flex items-center border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              !hasLoadedBatch
                ? 'border-[#C8102E] font-medium text-white'
                : 'border-transparent text-[#8B92A0]'
            }`}
          >
            02. Upload Excel
          </span>
          <span className="text-white/20" aria-hidden="true">
            /
          </span>
          <span
            className={`h-full inline-flex items-center border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              hasLoadedBatch
                ? 'border-[#C8102E] font-medium text-white'
                : 'border-transparent text-[#6B7280]'
            }`}
          >
            03. Review &amp; Download
          </span>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {hasLoadedBatch ? (
            <button
              type="button"
              disabled={isExporting}
              onClick={() => handleDownloadCombinedPdf(mergedItems)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A60D26] disabled:opacity-50 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                Download PDF ({mergedItems.length}{' '}
                {mergedItems.length === 1 ? 'Page' : 'Pages'})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#111317] bg-white hover:bg-[#E4E6EB] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download Template</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {!hasLoadedBatch ? (
          <StartWorkflow
            isParsing={isParsing}
            errorMessage={uploadError}
            onDownloadTemplate={handleDownloadTemplate}
            onSelectFile={handleSelectExcelFile}
            onLoadSampleBatch={handleLoadSampleBatch}
          />
        ) : (
          <ReviewWorkspace
            fileName={fileName}
            workbook={workbook}
            selectedSheetIndex={selectedSheetIndex}
            hasHeaderRow={hasHeaderRow}
            columnMapping={columnMapping}
            rows={rows}
            sharedOverrides={sharedOverrides}
            isExporting={isExporting}
            onSelectSheet={handleSelectSheet}
            onToggleHasHeader={handleToggleHasHeader}
            onChangeColumnMapping={handleChangeColumnMapping}
            onChangeSharedOverride={handleChangeSharedOverride}
            onClearSharedOverrides={() => setSharedOverrides(createBlankSharedOverrides())}
            onRemoveRow={handleRemoveRow}
            onReplaceFile={handleSelectExcelFile}
            onResetSession={handleResetSession}
            onDownloadCombinedPdf={handleDownloadCombinedPdf}
          />
        )}
      </main>

      {/* Brief Confirmation Toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-lg shadow-xl border text-xs font-medium flex items-center gap-2.5 ${
            notice.tone === 'error'
              ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
              : 'bg-[#111317] text-white border-white/15'
          }`}
        >
          {notice.tone === 'neutral' && <Check className="w-4 h-4 text-[#C8102E] shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}
    </div>
  );
}
