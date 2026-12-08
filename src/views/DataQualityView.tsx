import React from 'react';
import {
  ColumnMapping,
  DataQualityReport,
} from '../types/hr';
import { REQUIRED_SCHEMA_FIELDS } from '../engine/validationEngine';
import { exportRejectedRecordsCsv } from '../engine/exportEngine';
import { AlertTriangle, CheckCircle2, Download, Upload } from 'lucide-react';

interface Props {
  dataMode: 'synthetic' | 'csv';
  qualityReport: DataQualityReport;
  csvHeaders: string[];
  columnMapping: ColumnMapping | null;
  parseErrors: string[];
  onSwitchToSynthetic: () => void;
  onDownloadSampleCsv: () => void;
  onUploadCsvFile: (file: File) => void;
  onUpdateColumnMapping: (mapping: ColumnMapping) => void;
}

export const DataQualityView: React.FC<Props> = ({
  dataMode,
  qualityReport,
  csvHeaders,
  columnMapping,
  parseErrors,
  onSwitchToSynthetic,
  onDownloadSampleCsv,
  onUploadCsvFile,
  onUpdateColumnMapping,
}) => {
  return (
    <div className="space-y-6">
      {/* Data Input Mode Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Data Input, Schema Mapping & Quality Engine</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every uploaded or synthetic record passes deterministic validation before analytics. Changes are logged transparently and never applied silently.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onSwitchToSynthetic}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${
                dataMode === 'synthetic'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Mode A: Synthetic Dataset
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" /> Mode B: Upload Custom CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCsvFile(file);
                }}
              />
            </label>

            <button
              onClick={onDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Download Sample CSV
            </button>
          </div>
        </div>

        {/* Custom CSV Column Mapping UI */}
        {dataMode === 'csv' && columnMapping && csvHeaders.length > 0 && (
          <div className="pt-4">
            <h3 className="text-xs font-semibold text-slate-800 mb-2">
              Custom CSV Column Mapping ({csvHeaders.length} columns detected)
            </h3>
            {parseErrors.length > 0 && (
              <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                CSV Parse Notices: {parseErrors.slice(0, 3).join(' · ')}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {REQUIRED_SCHEMA_FIELDS.map((field) => {
                const currentVal = columnMapping[field.key];
                const isMissingRequired = field.required && !currentVal;
                return (
                  <div key={field.key}>
                    <label className="block text-slate-600 mb-1">
                      {field.label} {field.required && <span className="text-red-600">*</span>}
                    </label>
                    <select
                      value={currentVal}
                      onChange={(e) =>
                        onUpdateColumnMapping({
                          ...columnMapping,
                          [field.key]: e.target.value,
                        })
                      }
                      className={`w-full border rounded px-2 py-1.5 bg-white text-slate-900 ${
                        isMissingRequired ? 'border-red-400' : 'border-slate-300'
                      }`}
                    >
                      <option value="">— Unmapped —</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Data Quality Score & KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Data Quality Score</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {qualityReport.qualityScore} <span className="text-xs font-normal text-slate-400">/ 100</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Records</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{qualityReport.totalRecords}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Valid Records</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{qualityReport.validRecords}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Rejected Records</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {qualityReport.rejectedRecordsCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Duplicate Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{qualityReport.duplicatePct}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Comment Completeness</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {qualityReport.commentCompletenessPct}%
          </p>
        </div>
      </div>

      {/* Transparent Formula Breakdown & Cleaning Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Transparent Data Quality Score Formula</h3>
          <div className="space-y-3">
            {qualityReport.scoreBreakdown.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{b.label}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {b.score} / {b.weight}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                  <div className="h-full bg-blue-600" style={{ width: `${(b.score / b.weight) * 100}%` }} />
                </div>
                <p className="text-[11px] text-slate-500">{b.detail}</p>
              </div>
            ))}
          </div>

          {qualityReport.warnings.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-amber-800">Active Data Quality Warnings</p>
              {qualityReport.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 p-2.5 rounded border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Transparent Data Cleaning Summary</h3>
          {qualityReport.cleaningLog.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 p-3 bg-emerald-50 border border-emerald-200 rounded">
              <CheckCircle2 className="w-4 h-4" />
              <span>All rows passed validation cleanly with zero modifications required.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {qualityReport.cleaningLog.map((entry, idx) => (
                <div key={idx} className="p-3 border border-slate-200 rounded text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-900">{entry.rule}</span>
                    <span className="font-mono tabular-nums text-slate-600">{entry.affectedCount} row(s)</span>
                  </div>
                  <p className="text-slate-600">{entry.actionTaken}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rejected Records Inspector */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Rejected Records Audit Log</h3>
            <p className="text-xs text-slate-500">
              Rows quarantined during validation so invalid ratings or duplicates do not distort 360° scores.
            </p>
          </div>
          {qualityReport.rejectedRecords.length > 0 && (
            <button
              onClick={() => exportRejectedRecordsCsv(qualityReport.rejectedRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Download Rejected CSV
            </button>
          )}
        </div>

        {qualityReport.rejectedRecords.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">Zero rejected records in the current dataset.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Row #</th>
                  <th className="py-2 px-3 font-medium">Employee</th>
                  <th className="py-2 px-3 font-medium">Reviewer ID</th>
                  <th className="py-2 px-3 font-medium">Competency</th>
                  <th className="py-2 px-3 font-medium text-right">Raw Rating</th>
                  <th className="py-2 pl-3 font-medium">Validation Failure Reason(s)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {qualityReport.rejectedRecords.map((r) => (
                  <tr key={`${r.rowIndex}-${r.reviewerId}`} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-mono tabular-nums text-slate-600">{r.rowIndex}</td>
                    <td className="py-2 px-3 text-slate-900">
                      {r.employeeName} <span className="font-mono text-slate-400">({r.employeeId})</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-700">{r.reviewerId}</td>
                    <td className="py-2 px-3 text-slate-700">{r.competencyName}</td>
                    <td className="py-2 px-3 text-right font-mono text-red-700">{r.rawRating || 'EMPTY'}</td>
                    <td className="py-2 pl-3 text-red-800">{r.reasons.join('; ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
