import React from 'react';
import {
  ApprovalStatus,
  DataQualityReport,
  EmployeeAnalysis,
  EvidenceObservation,
  IdpItem,
  ManagerApprovalRecord,
} from '../types/hr';
import {
  exportAllAnalysisData,
  exportEmployeeReportCsv,
  exportEmployeeReportPdf,
} from '../engine/exportEngine';
import { AlertTriangle, CheckCircle2, Download, FileText } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  observations: EvidenceObservation[];
  idpItems: IdpItem[];
  approval: ManagerApprovalRecord | null;
  allApprovals: Record<string, ManagerApprovalRecord>;
  idpByEmployee: Record<string, IdpItem[]>;
  qualityReport: DataQualityReport;
  onSelectEmployee: (id: string) => void;
  onUpdateApproval: (employeeId: string, updated: ManagerApprovalRecord) => void;
}

const VERIFICATION_ITEMS: {
  key: keyof ManagerApprovalRecord['verificationChecklist'];
  label: string;
}[] = [
  { key: 'dataQualityVerified', label: 'Data quality score and rejected records reviewed' },
  { key: 'ratingCalculationsVerified', label: '360° rating averages and self-to-external gaps verified' },
  { key: 'supportingFeedbackReviewed', label: 'Verbatim peer, manager, and direct report comments examined' },
  { key: 'contradictoryEvidenceExamined', label: 'Contradictory evidence and alternative views considered' },
  { key: 'evidenceStrengthChecked', label: 'Evidence strength ratings (Strong/Moderate/Weak/Insufficient) checked' },
  { key: 'observationsApproved', label: 'Individual competency observations accepted, edited, or rejected' },
  { key: 'biasScreeningCompleted', label: '8-point Responsible AI bias screening checklist completed' },
  { key: 'idpReviewed', label: '90-day 70-20-10 development plan activities & provisional flags reviewed' },
];

export const ManagerApprovalView: React.FC<Props> = ({
  employee,
  allEmployees,
  observations,
  idpItems,
  approval,
  allApprovals,
  idpByEmployee,
  qualityReport,
  onSelectEmployee,
  onUpdateApproval,
}) => {
  if (!employee || !approval) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee to review Manager Approval & generate official PDF/CSV Appraisal Reports.
      </div>
    );
  }

  const allChecked = Object.values(approval.verificationChecklist).every(Boolean);
  const canApprove = allChecked && approval.managerName.trim().length > 0;

  const toggleCheck = (key: keyof ManagerApprovalRecord['verificationChecklist']) => {
    onUpdateApproval(employee.employeeId, {
      ...approval,
      verificationChecklist: {
        ...approval.verificationChecklist,
        [key]: !approval.verificationChecklist[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Human Manager Decision, Approval & Report Export — {employee.employeeName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            AI never independently finalizes appraisals, promotions, compensation, or employment decisions. Human verification is mandatory prior to approval.
          </p>
        </div>
        <select
          value={employee.employeeId}
          onChange={(e) => onSelectEmployee(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900 font-medium"
        >
          {allEmployees.map((emp) => (
            <option key={emp.employeeId} value={emp.employeeId}>
              {emp.employeeName} ({emp.employeeId})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Verification Gate */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Pre-Approval Governance Checklist</h3>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {Object.values(approval.verificationChecklist).filter(Boolean).length}/8 Verified
            </span>
          </div>

          <div className="space-y-2.5">
            {VERIFICATION_ITEMS.map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-2.5 p-2.5 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
              >
                <input
                  type="checkbox"
                  checked={approval.verificationChecklist[item.key]}
                  onChange={() => toggleCheck(item.key)}
                  className="mt-0.5 accent-blue-600"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Manager Sign-Off Form */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Manager Sign-Off & Appraisal Decision</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Approving Manager Name *</label>
              <input
                type="text"
                placeholder="e.g., Rajeshwar Rao (VP Product)"
                value={approval.managerName}
                onChange={(e) =>
                  onUpdateApproval(employee.employeeId, {
                    ...approval,
                    managerName: e.target.value,
                  })
                }
                className="w-full border border-slate-300 rounded px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-medium mb-1">Review Date</label>
              <input
                type="date"
                value={approval.reviewDate}
                onChange={(e) =>
                  onUpdateApproval(employee.employeeId, {
                    ...approval,
                    reviewDate: e.target.value,
                  })
                }
                className="w-full border border-slate-300 rounded px-3 py-2 font-mono text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Appraisal Decision</label>
              <select
                value={approval.appraisalDecision}
                onChange={(e) =>
                  onUpdateApproval(employee.employeeId, {
                    ...approval,
                    appraisalDecision: e.target.value,
                  })
                }
                className="w-full border border-slate-300 rounded px-3 py-2 bg-white text-slate-900"
              >
                <option value="">Select decision...</option>
                <option value="Exceeds Expectations — Fast-Track Growth">Exceeds Expectations — Fast-Track Growth</option>
                <option value="Meets Expectations — Targeted 90-Day IDP">Meets Expectations — Targeted 90-Day IDP</option>
                <option value="Developing — Coaching & Mid-Cycle Calibration">Developing — Coaching & Mid-Cycle Calibration</option>
                <option value="Deferred — Additional 360 Evidence Required">Deferred — Additional 360 Evidence Required</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 font-medium mb-1">Approval Status</label>
              <select
                value={approval.approvalStatus}
                onChange={(e) => {
                  const next = e.target.value as ApprovalStatus;
                  if (next === 'Approved' && !canApprove) return;
                  onUpdateApproval(employee.employeeId, {
                    ...approval,
                    approvalStatus: next,
                  });
                }}
                className="w-full border border-slate-300 rounded px-3 py-2 bg-white text-slate-900 font-medium"
              >
                <option value="Draft">Draft</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Requires Further Review">Requires Further Review</option>
                <option value="Approved" disabled={!canApprove}>
                  Approved {!canApprove ? '(Complete 8/8 checks & Name first)' : ''}
                </option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-slate-600 font-medium mb-1">Manager Final Comments</label>
            <textarea
              rows={3}
              placeholder="Document final rationale, calibration context, and follow-up commitments..."
              value={approval.managerComments}
              onChange={(e) =>
                onUpdateApproval(employee.employeeId, {
                  ...approval,
                  managerComments: e.target.value,
                })
              }
              className="w-full border border-slate-300 rounded p-2.5 text-slate-900"
            />
          </div>

          {!canApprove ? (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Complete all 8 verification checks and enter Manager Name to unlock "Approved" status.</span>
            </div>
          ) : (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>All verification gates satisfied. Appraisal record is ready for final sign-off and export.</span>
            </div>
          )}
        </div>
      </div>

      {/* Automated Appraisal Report & Export Hub */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Automated Employee-Wise Appraisal Report & Exports</h3>
            <p className="text-xs text-slate-500">
              Includes profile, competency ratings, gap analysis, verified verbatim evidence, bias audit, 90-day IDP, and manager sign-off.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() =>
                exportEmployeeReportPdf(employee, observations, idpItems, approval, qualityReport)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" /> Export Employee PDF
            </button>
            <button
              onClick={() => exportEmployeeReportCsv(employee, observations, idpItems, approval)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Export Employee CSV
            </button>
            <button
              onClick={() => exportAllAnalysisData(qualityReport, allEmployees, idpByEmployee, allApprovals)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Download All Analysis Data (JSON)
            </button>
          </div>
        </div>

        {/* Clean Report Preview */}
        <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded">
            <p className="font-semibold text-slate-900 mb-1">Appraisal Snapshot</p>
            <p className="text-slate-600">
              External Avg: <strong className="font-mono text-slate-900">{employee.overallExternalScore}/5</strong> · Self:{' '}
              <strong className="font-mono text-slate-900">{employee.overallSelfScore ?? 'N/A'}/5</strong>
            </p>
            <p className="text-slate-600 mt-1">
              Status: <strong className="text-slate-900">{approval.approvalStatus}</strong>
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded">
            <p className="font-semibold text-slate-900 mb-1">Evidence Audit</p>
            <p className="text-slate-600">
              Accepted/Edited Observations:{' '}
              <strong className="font-mono text-slate-900">
                {observations.filter((o) => o.humanVerification.status === 'Accepted' || o.humanVerification.status === 'Edited').length}/
                {observations.length}
              </strong>
            </p>
            <p className="text-slate-600 mt-1">
              Data Quality Score: <strong className="font-mono text-slate-900">{qualityReport.qualityScore}/100</strong>
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded">
            <p className="font-semibold text-slate-900 mb-1">90-Day IDP Summary</p>
            <p className="text-slate-600">
              Milestones Defined: <strong className="font-mono text-slate-900">{idpItems.length}</strong> (70-20-10 split)
            </p>
            <p className="text-slate-600 mt-1">
              Provisional Items: <strong className="font-mono text-slate-900">{idpItems.filter((i) => i.isProvisional).length}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
