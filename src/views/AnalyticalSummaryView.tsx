import React from 'react';
import { EmployeeAnalysis, EvidenceObservation } from '../types/hr';
import { ShieldCheck } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  observations: EvidenceObservation[];
  onSelectEmployee: (id: string) => void;
}

export const AnalyticalSummaryView: React.FC<Props> = ({
  employee,
  allEmployees,
  observations,
  onSelectEmployee,
}) => {
  if (!employee) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee to view the Rule-Based Analytical Performance Summary.
      </div>
    );
  }

  const s = employee.analyticalSummary;
  const approvedObservations = observations.filter(
    (o) =>
      o.humanVerification.status === 'Accepted' ||
      o.humanVerification.status === 'Edited' ||
      (o.humanVerification.status === 'Pending' && o.isSupported)
  );
  const excludedCount = observations.length - approvedObservations.length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-blue-700 font-medium mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>{s.modeLabel}</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Constructive Performance Summary — {employee.employeeName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Behavioral synthesis strictly grounded in verified numerical metrics and keyword themes. Subjective personality labels are prohibited.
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-1">1. Overall Performance Overview</h3>
            <p className="text-sm text-slate-800 leading-relaxed">{s.overallOverview}</p>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">2. Key Strengths (Evidence-Backed)</h3>
            <ul className="list-disc pl-4 space-y-1 text-sm text-slate-800">
              {s.keyStrengths.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">3. Development Opportunities</h3>
            <ul className="list-disc pl-4 space-y-1 text-sm text-slate-800">
              {s.developmentOpportunities.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1">4. Self-Assessment vs External Assessment</h3>
            <p className="text-sm text-slate-800 leading-relaxed">{s.selfVsExternalNarrative}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2">5. Peer & Manager Feedback Themes (Verbatim Quotes)</h3>
            {s.feedbackThemes.length > 0 ? (
              <div className="space-y-2.5">
                {s.feedbackThemes.map((t) => (
                  <div key={t.theme} className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-900">{t.theme}</span>
                      <span className="font-mono text-slate-500">{t.mentions} mention(s)</span>
                    </div>
                    <p className="text-slate-700 italic">"{t.exampleQuote}"</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Insufficient verbatim comments to extract recurring behavioral themes.</p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
              6. Evidence-Supported Observations ({approvedObservations.length} active · {excludedCount} excluded/unsupported)
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-800">
              {approvedObservations.map((o) => (
                <li key={o.id} className="p-2 bg-slate-50 rounded border border-slate-100">
                  <strong className="text-slate-900">
                    {o.competencyName} ({o.evidenceStrength} · {o.humanVerification.status}):
                  </strong>{' '}
                  {o.humanVerification.editedObservation || o.aiObservation}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">7. Areas Requiring Manager Clarification</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-amber-900">
              {s.clarificationAreas.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">8. Suggested Next Steps</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
              {s.suggestedNextSteps.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
