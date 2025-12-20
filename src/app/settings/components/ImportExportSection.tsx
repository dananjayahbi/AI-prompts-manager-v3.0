'use client';

import { RefObject } from 'react';
import { FileJson, Download, Upload, Check, AlertCircle } from 'lucide-react';

interface ImportResult {
  success: boolean;
  message: string;
}

interface ImportExportSectionProps {
  isExporting: boolean;
  isImporting: boolean;
  importResult: ImportResult | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleExport: () => void;
  handleImportClick: () => void;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ImportExportSection({
  isExporting,
  isImporting,
  importResult,
  fileInputRef,
  handleExport,
  handleImportClick,
  handleFileChange,
}: ImportExportSectionProps) {
  return (
    <div className="bg-secondary-bg rounded-xl p-6 border border-border">
      <div className="flex items-center gap-3 mb-4">
        <FileJson className="w-5 h-5 text-accent" />
        <h2 className="text-lg font-semibold text-text-primary">Import / Export</h2>
      </div>
      
      <p className="text-sm text-text-secondary mb-6">
        Backup all your projects, prompts, and settings to a JSON file, or restore from a previous backup.
      </p>

      <div className="flex flex-wrap gap-4">
        {/* Export Button */}
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="btn btn-primary flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          {isExporting ? 'Exporting...' : 'Export All Data'}
        </button>

        {/* Import Button */}
        <button
          onClick={handleImportClick}
          disabled={isImporting}
          className="btn btn-secondary flex items-center gap-2"
        >
          <Upload className="w-4 h-4" />
          {isImporting ? 'Importing...' : 'Import from File'}
        </button>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Import Result Message */}
      {importResult && (
        <div className={`mt-4 p-4 rounded-lg flex items-start gap-3 ${
          importResult.success 
            ? 'bg-green-500/10 border border-green-500/30' 
            : 'bg-red-500/10 border border-red-500/30'
        }`}>
          {importResult.success ? (
            <Check className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          )}
          <p className={`text-sm ${importResult.success ? 'text-green-300' : 'text-red-300'}`}>
            {importResult.message}
          </p>
        </div>
      )}

      <p className="text-xs text-text-muted mt-4">
        Note: Importing will merge data with existing entries. Projects with the same name will be updated.
      </p>
    </div>
  );
}
