import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import {
  createExcelTemplateBuffer,
  parseExcelWorkbook,
  type ParsedExcelImport,
} from '../../lib/excel/importExcel';
import { formatINR } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';

export function ExcelImportModal() {
  const { importModalOpen, setImportModalOpen, importExcelData } = useLogistics();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedExcelImport | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [dragging, setDragging] = useState(false);

  const resetState = () => {
    setFileName(null);
    setParsed(null);
    setParseError(null);
    setImportMode('merge');
    setDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    setImportModalOpen(false);
    resetState();
  };

  const processFile = async (file: File) => {
    setParseError(null);
    setFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseExcelWorkbook(buffer);
      setParsed(result);
      if (
        result.products.length === 0 &&
        result.transactions.length === 0 &&
        result.warranties.length === 0
      ) {
        setParseError(
          result.warnings[0] ??
            'Could not find product, sales, purchase, or warranty columns in this Excel file.',
        );
      }
    } catch {
      setParsed(null);
      setParseError('Could not read this file. Please upload a valid .xlsx, .xls, or .csv file.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDownloadTemplate = () => {
    const bytes = createExcelTemplateBuffer();
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Stock_Manager_Excel_Template.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const hasImportableRows = Boolean(
    parsed &&
      (parsed.products.length > 0 ||
        parsed.transactions.length > 0 ||
        parsed.warranties.length > 0),
  );

  const handleConfirmImport = () => {
    if (!parsed || !hasImportableRows) return;
    importExcelData(parsed, importMode);
    handleClose();
  };

  return (
    <AnimatePresence>
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Import Data from Excel"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#111827] dark:text-slate-100">
                    Import Data from Excel
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Upload your Excel sheet (.xlsx, .xls, or .csv) to load products, sales, purchases, and warranties
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close import modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Upload Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  'rounded-2xl border-2 border-dashed p-6 text-center transition-colors',
                  dragging
                    ? 'border-[#2563EB] bg-[#EFF6FF]/60 dark:bg-blue-950/30'
                    : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/40',
                )}
              >
                <input
                  ref={fileInputRef}
                  id="excel-file-upload"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <Upload className="w-8 h-8 text-[#2563EB] mx-auto mb-2.5" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#111827] dark:text-slate-100">
                  {fileName ? `Selected: ${fileName}` : 'Drop your Excel sheet here, or browse'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                  Supports .xlsx, .xls, and .csv files with Products, Sales/Purchases, or Warranty columns
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <label
                    htmlFor="excel-file-upload"
                    className="h-[38px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{fileName ? 'Choose Another File' : 'Choose Excel File'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="h-[38px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-[#111827] dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                    <span>Download Excel Template</span>
                  </button>
                </div>
              </div>

              {/* Error Banner */}
              {parseError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-[#DC2626] dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Parsed Preview */}
              {parsed && hasImportableRows && (
                <div className="space-y-4">
                  {/* Detected Counts */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                      <p className="text-[11px] font-medium text-[#64748B]">Products Found</p>
                      <p className="text-xl font-bold font-mono-tabular text-[#172554] dark:text-blue-300 mt-0.5">
                        {parsed.products.length}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                      <p className="text-[11px] font-medium text-[#64748B]">Sales &amp; Purchases</p>
                      <p className="text-xl font-bold font-mono-tabular text-[#2563EB] mt-0.5">
                        {parsed.transactions.length}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                      <p className="text-[11px] font-medium text-[#64748B]">Warranties</p>
                      <p className="text-xl font-bold font-mono-tabular text-[#16A34A] mt-0.5">
                        {parsed.warranties.length}
                      </p>
                    </div>
                  </div>

                  {/* Preview List */}
                  {parsed.products.length > 0 && (
                    <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
                      <div className="px-3.5 py-2 bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-[#64748B]">
                        <span>Preview of Products Ready to Load</span>
                        <span>Showing {Math.min(4, parsed.products.length)} of {parsed.products.length}</span>
                      </div>
                      <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {parsed.products.slice(0, 4).map((p, idx) => (
                          <div
                            key={`${p.sku}-${idx}`}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111827] dark:text-slate-100 truncate">
                                {p.name}
                              </p>
                              <p className="text-[11px] font-mono-tabular text-[#64748B]">
                                {p.sku} · {p.bottlesPerCase} btl/cs
                              </p>
                            </div>
                            <div className="text-right font-mono-tabular shrink-0">
                              <p className="font-semibold text-[#172554] dark:text-blue-300">
                                {p.openingCases} cs {p.openingLoose} btl
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                Sell {formatINR(p.sellingCaseRate)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Import Mode */}
                  <div>
                    <p className="text-xs font-medium text-[#111827] dark:text-slate-200 mb-2">
                      How should this Excel data be loaded?
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setImportMode('merge')}
                        className={cn(
                          'p-3 rounded-xl border text-left transition-colors',
                          importMode === 'merge'
                            ? 'border-[#2563EB] bg-[#EFF6FF]/60 dark:bg-blue-950/30'
                            : 'border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800',
                        )}
                      >
                        <p className="text-xs font-semibold text-[#111827] dark:text-slate-100">
                          Add to Existing Data
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Keep items you already added and merge Excel rows
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportMode('replace')}
                        className={cn(
                          'p-3 rounded-xl border text-left transition-colors',
                          importMode === 'replace'
                            ? 'border-[#2563EB] bg-[#EFF6FF]/60 dark:bg-blue-950/30'
                            : 'border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800',
                        )}
                      >
                        <p className="text-xs font-semibold text-[#111827] dark:text-slate-100">
                          Replace All Current Data
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Start fresh using only the rows from this Excel file
                        </p>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleClose}
                className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#64748B] hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!hasImportableRows}
                onClick={handleConfirmImport}
                className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Import &amp; View on Dashboard</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
