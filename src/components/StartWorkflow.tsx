import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, FileDown, FileSpreadsheet, Loader2, Upload } from 'lucide-react';

interface StartWorkflowProps {
  isParsing: boolean;
  errorMessage: string | null;
  onDownloadTemplate: () => void;
  onSelectFile: (file: File) => void;
  onLoadSampleBatch: () => void;
}

export function StartWorkflow({
  isParsing,
  errorMessage,
  onDownloadTemplate,
  onSelectFile,
  onLoadSampleBatch,
}: StartWorkflowProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl space-y-8"
      >
        {/* Centered PROTON Corporate Header */}
        <div className="text-center space-y-3.5">
          {!logoError && (
            <div className="flex justify-center">
              <img
                src="/assets/proton-logo.jpg"
                alt="PROTON Holdings Berhad"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-14 w-auto object-contain mix-blend-multiply"
              />
            </div>
          )}

          <p className="text-xs font-medium tracking-wide text-[#6B7280]">
            PROTON Holdings Berhad · Company No: 623177-A
          </p>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111317] font-display leading-[1.15] text-balance">
            Custodian of Company Asset
          </h1>

          <p className="text-sm sm:text-[15px] text-[#4B5563] max-w-lg mx-auto leading-relaxed">
            Upload your filled 18-column PDA Excel workbook to auto-fill every official form and
            download a single print-ready multi-page PDF.
          </p>
        </div>

        {/* Single Centered Upload Card */}
        <section className="bg-white border border-[#E4E6EB] rounded-xl shadow-[0_8px_28px_rgba(17,19,23,0.05)] p-6 sm:p-8 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-mono text-[#C8102E] font-semibold">02. Upload Excel</p>
              <h2 className="text-lg font-semibold text-[#111317] font-display">
                Drop Your Filled Batch Sheet
              </h2>
            </div>
            <span className="text-xs text-[#6B7280] font-mono hidden sm:inline">
              Columns A–R
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.ods,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !isParsing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isParsing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`group rounded-lg border border-dashed px-6 py-10 flex flex-col items-center justify-center text-center transition-all duration-150 cursor-pointer ${
              isDragOver
                ? 'border-[#C8102E] bg-[#C8102E]/[0.03]'
                : 'border-[#CBD0D8] bg-[#F8F9FB] hover:border-[#111317] hover:bg-[#F4F5F7]'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 transition-colors duration-150 ${
                isDragOver
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-[#111317] text-white group-hover:bg-[#C8102E]'
              }`}
            >
              {isParsing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-5 h-5" />
              )}
            </div>

            <p className="text-sm font-semibold text-[#111317] font-display">
              {isParsing ? 'Reading Excel workbook...' : 'Drop Excel file here, or click to browse'}
            </p>
            <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
              Supports <span className="font-mono text-[#111317]">.xlsx</span>,{' '}
              <span className="font-mono text-[#111317]">.xls</span>,{' '}
              <span className="font-mono text-[#111317]">.ods</span>, and{' '}
              <span className="font-mono text-[#111317]">.csv</span>
            </p>

            <span className="mt-5 inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#111317] group-hover:bg-[#C8102E] rounded-md transition-colors duration-150">
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Excel File</span>
            </span>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-md border border-[#C8102E]/30 bg-[#C8102E]/5 text-xs font-medium text-[#991B1B]"
            >
              {errorMessage}
            </div>
          )}

          {/* Quiet Secondary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#ECEEF2] text-xs">
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="inline-flex items-center gap-1.5 pt-2 font-medium text-[#4B5563] hover:text-[#111317] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download 18-column .xlsx template</span>
            </button>

            <button
              type="button"
              onClick={onLoadSampleBatch}
              className="inline-flex items-center gap-1 pt-2 font-semibold text-[#C8102E] hover:text-[#A60D26] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Preview sample batch</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Clean Unboxed Spec Strip */}
        <div className="grid grid-cols-3 gap-4 px-2 text-center">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#111317] font-mono tabular-nums">18 Columns</p>
            <p className="text-[11px] text-[#6B7280]">Auto-mapped A–R</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#111317] font-mono">Original PDF</p>
            <p className="text-[11px] text-[#6B7280]">Exact A4 alignment</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#111317] font-mono">1 Print Job</p>
            <p className="text-[11px] text-[#6B7280]">Merged multi-page</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
