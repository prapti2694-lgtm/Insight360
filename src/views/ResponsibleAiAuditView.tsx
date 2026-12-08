import React from 'react';
import { BiasAuditItem, EmployeeAnalysis, FairnessAggregateGroup } from '../types/hr';
import { AlertCircle, Shield } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  biasAudit: BiasAuditItem[];
  fairnessGroups: FairnessAggregateGroup[];
  onSelectEmployee: (id: string) => void;
  onUpdateBiasItem: (employeeId: string, itemId: string, updated: BiasAuditItem) => void;
}

export const ResponsibleAiAuditView: React.FC<Props> = ({
  employee,
  allEmployees,
  biasAudit,
  fairnessGroups,
  onSelectEmployee,
  onUpdateBiasItem,
}) => {
  if (!employee) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee to run the 8-Point Responsible AI & Bias Verification Audit.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            AI Verification & Responsible AI Audit — {employee.employeeName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Important: Automated bias checks are screening indicators requiring human judgment—never proof that bias has occurred.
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

      {/* 8-Point Bias Screening Checklist */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">8-Point Appraisal Verification Checklist</h3>
        <div className="space-y-4">
          {biasAudit.map((item) => {
            const riskClass =
              item.riskLevel === 'High'
                ? 'text-red-700 font-semibold'
                : item.riskLevel === 'Medium'
                  ? 'text-amber-700 font-semibold'
                  : 'text-emerald-700 font-medium';
            return (
              <div key={item.id} className="p-4 border border-slate-200 rounded-md space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-sm font-semibold text-slate-900">{item.checkName}</span>
                    <span aria-hidden="true">·</span>
                    <span className={riskClass}>Risk Level: {item.riskLevel}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['Accept', 'Reject', 'Edit', 'Needs Review'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() =>
                          onUpdateBiasItem(employee.employeeId, item.id, {
                            ...item,
                            humanStatus: st,
                          })
                        }
                        className={`px-2.5 py-1 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                          item.humanStatus === st
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
                  <div>
                    <p>
                      <strong className="text-slate-900">Evaluated Statement:</strong> {item.statementEvaluated}
                    </p>
                    <p className="mt-1">
                      <strong className="text-slate-900">Screening Indicator:</strong> {item.potentialIssue}
                    </p>
                  </div>
                  <div>
                    <p>
                      <strong className="text-slate-900">Supporting Evidence:</strong> {item.supportingEvidence}
                    </p>
                    <p className="mt-1">
                      <strong className="text-slate-900">Recommended Correction:</strong> {item.recommendedCorrection}
                    </p>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Optional HR / Manager audit note..."
                  value={item.reviewerNote}
                  onChange={(e) =>
                    onUpdateBiasItem(employee.employeeId, item.id, {
                      ...item,
                      reviewerNote: e.target.value,
                    })
                  }
                  className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50 focus:bg-white"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Fairness & Responsible HR Analytics */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start gap-2.5 mb-4">
          <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Fairness & Responsible HR Analytics (Aggregate Cohort Monitoring)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Reports aggregate performance across voluntary organizational cohorts (Tenure Band & Work Location) with a strict minimum group-size safeguard (n &ge; 3). Groups below 3 are suppressed to protect privacy. Demographic fields are never inferred and never used to determine individual ratings.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Dimension</th>
                <th className="py-2 px-3 font-medium">Aggregate Group</th>
                <th className="py-2 px-3 font-medium text-right">Employees (N)</th>
                <th className="py-2 px-3 font-medium text-right">Avg External Score</th>
                <th className="py-2 pl-3 font-medium text-right">Avg Self Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fairnessGroups.map((g) => (
                <tr key={`${g.dimension}-${g.groupLabel}`}>
                  <td className="py-2.5 pr-3 text-slate-600">{g.dimension}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{g.groupLabel}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.employeeCount}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {g.suppressedForPrivacy ? (
                      <span className="text-slate-400 italic">Suppressed (n &lt; 3)</span>
                    ) : (
                      g.avgExternalRating?.toFixed(2) ?? '—'
                    )}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                    {g.suppressedForPrivacy ? (
                      <span className="text-slate-400 italic">Suppressed (n &lt; 3)</span>
                    ) : (
                      g.avgSelfRating?.toFixed(2) ?? '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>
            Observed group differences indicate areas for process and calibration investigation only; they do not constitute proof of unfair treatment or discrimination.
          </span>
        </div>
      </div>
    </div>
  );
};
