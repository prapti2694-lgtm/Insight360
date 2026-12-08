import React, { useState } from 'react';
import {
  DataQualityReport,
  EmployeeAnalysis,
  EvidenceObservation,
  HumanVerificationStatus,
} from '../types/hr';
import { AlertTriangle, Check, ChevronDown, ChevronUp, Edit3, HelpCircle, X } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  observations: EvidenceObservation[];
  qualityReport: DataQualityReport;
  onSelectEmployee: (id: string) => void;
  onUpdateObservation: (employeeId: string, obsId: string, updated: EvidenceObservation) => void;
}

const SEVEN_STAGES = [
  { stage: 'Stage 1', title: 'Data Validation', desc: 'Schema, duplicates & 1–5 bounds' },
  { stage: 'Stage 2', title: 'Feedback Analysis', desc: 'Self vs Peer vs Manager math' },
  { stage: 'Stage 3', title: 'Pattern Detection', desc: 'Blind spots, gaps & spreads' },
  { stage: 'Stage 4', title: 'Evidence Extraction', desc: 'Verbatim comments & counts' },
  { stage: 'Stage 5', title: 'Insight Generation', desc: 'Rule-based synthesis only' },
  { stage: 'Stage 6', title: 'Verification & Audit', desc: 'Strength, contradictions & bias' },
  { stage: 'Stage 7', title: 'Manager Approval', desc: 'Human review & sign-off' },
];

export const EvidenceChainView: React.FC<Props> = ({
  employee,
  allEmployees,
  observations,
  qualityReport,
  onSelectEmployee,
  onUpdateObservation,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [expandedXai, setExpandedXai] = useState<Record<string, boolean>>({});

  if (!employee) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee to inspect the 7-stage Evidence-to-Conclusion Verification Chain.
      </div>
    );
  }

  const verifiedCount = observations.filter(
    (o) => o.humanVerification.status === 'Accepted' || o.humanVerification.status === 'Edited'
  ).length;
  const unsupportedCount = observations.filter((o) => !o.isSupported).length;

  const setStatus = (obs: EvidenceObservation, status: HumanVerificationStatus, editedText?: string) => {
    onUpdateObservation(employee.employeeId, obs.id, {
      ...obs,
      humanVerification: {
        ...obs.humanVerification,
        status,
        editedObservation: editedText !== undefined ? editedText : obs.humanVerification.editedObservation,
      },
    });
  };

  const toggleChecklist = (
    obs: EvidenceObservation,
    key: keyof EvidenceObservation['humanVerification']['checklist']
  ) => {
    onUpdateObservation(employee.employeeId, obs.id, {
      ...obs,
      humanVerification: {
        ...obs.humanVerification,
        checklist: {
          ...obs.humanVerification.checklist,
          [key]: !obs.humanVerification.checklist[key],
        },
      },
    });
  };

  const updateNote = (obs: EvidenceObservation, note: string) => {
    onUpdateObservation(employee.employeeId, obs.id, {
      ...obs,
      humanVerification: {
        ...obs.humanVerification,
        managerNotes: note,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* 7-Stage Pipeline Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              7-Stage Evidence-to-Conclusion Verification Chain
            </h2>
            <p className="text-xs text-slate-500">
              AI organizes ratings and verbatim evidence; no conclusion becomes final until a human manager verifies its evidence and bias audit.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={employee.employeeId}
              onChange={(e) => onSelectEmployee(e.target.value)}
              className="text-xs border border-slate-300 rounded-md px-3 py-1.5 bg-white text-slate-900 font-medium"
            >
              {allEmployees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeName} ({emp.employeeId})
                </option>
              ))}
            </select>
            <span className="text-xs font-mono tabular-nums text-slate-700">
              Verified: {verifiedCount}/{observations.length}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {SEVEN_STAGES.map((s, idx) => {
            const isComplete =
              idx === 0
                ? qualityReport.validRecords > 0
                : idx < 6
                  ? observations.length > 0
                  : verifiedCount === observations.length && observations.length > 0;
            return (
              <div
                key={s.stage}
                className={`p-2.5 rounded border text-xs ${
                  isComplete ? 'border-slate-300 bg-slate-50 text-slate-900' : 'border-blue-200 bg-blue-50/40 text-slate-800'
                }`}
              >
                <p className="font-mono text-[10px] text-slate-500">{s.stage}</p>
                <p className="font-semibold text-slate-900 mt-0.5 leading-tight">{s.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{s.desc}</p>
              </div>
            );
          })}
        </div>

        {unsupportedCount > 0 && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>{unsupportedCount}</strong> observation(s) lack sufficient external ratings or written commentary and are flagged as unsupported for final appraisal conclusions until verified.
            </span>
          </div>
        )}
      </div>

      {/* Observation Verification Cards */}
      <div className="space-y-5">
        {observations.map((obs) => {
          const strengthColor =
            obs.evidenceStrength === 'Strong Evidence'
              ? 'text-emerald-700'
              : obs.evidenceStrength === 'Moderate Evidence'
                ? 'text-blue-700'
                : obs.evidenceStrength === 'Weak Evidence'
                  ? 'text-amber-700'
                  : 'text-red-700';

          const isXaiOpen = Boolean(expandedXai[obs.id]);

          return (
            <div key={obs.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              {/* Top Row: Competency & Status */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>{obs.competencyCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>{obs.observationType}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${strengthColor}`}>
                      {obs.evidenceStrength} ({obs.confidencePct}% confidence)
                    </span>
                    {!obs.isSupported && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 font-semibold">Unsupported Claim Flag</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{obs.competencyName}</h3>
                </div>

                <div className="text-xs font-medium text-slate-700">
                  Manager Status:{' '}
                  <span
                    className={`font-semibold ${
                      obs.humanVerification.status === 'Accepted' || obs.humanVerification.status === 'Edited'
                        ? 'text-emerald-700'
                        : obs.humanVerification.status === 'Rejected'
                          ? 'text-red-700'
                          : obs.humanVerification.status === 'Needs Discussion'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                    }`}
                  >
                    {obs.humanVerification.status}
                  </span>
                </div>
              </div>

              {/* A. AI Observation */}
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">A. Rule-Based Analytical Observation</p>
                {editingId === obs.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={3}
                      className="w-full text-sm border border-slate-300 rounded-md p-2.5 text-slate-900"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setStatus(obs, 'Edited', editDraft);
                          setEditingId(null);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800"
                      >
                        Save Revised Observation
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {obs.humanVerification.editedObservation || obs.aiObservation}
                  </p>
                )}
              </div>

              {/* B. Numerical Evidence */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 py-3 border-y border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500 block">Self Rating</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.selfRating ?? '—'} / 5
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Peer Avg</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.peerAvg ?? '—'} / 5
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Manager Rating</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.managerRating ?? '—'} / 5
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Direct Report</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.directReportAvg ?? '—'} / 5
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Self−Ext Gap</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.selfToExternalGap !== null
                      ? `${obs.numericalEvidence.selfToExternalGap >= 0 ? '+' : ''}${obs.numericalEvidence.selfToExternalGap}`
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Agreement</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.reviewerAgreementPct}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Responses</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {obs.numericalEvidence.supportingResponses} ({obs.numericalEvidence.externalResponses} ext)
                  </span>
                </div>
              </div>

              {/* C. Verbatim Feedback Evidence + E. Contradictory Evidence */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    C. Verbatim Feedback Evidence (Original Wording Preserved)
                  </p>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {obs.verbatimEvidence.map((v) => (
                      <div key={v.recordId} className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span>
                            <strong className="text-slate-800">{v.reviewerType}</strong> ({v.reviewerId}) · {v.appraisalPeriod}
                          </span>
                          <span className="font-mono tabular-nums">
                            {v.rating}/5 · {v.feedbackDate}
                          </span>
                        </div>
                        <p className={v.comment ? 'text-slate-800' : 'text-amber-700 italic'}>
                          {v.comment ? `"${v.comment}"` : '— No written comment provided by reviewer —'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">D. Evidence Strength & Limitations</p>
                    <p className="text-xs text-slate-700 mb-1.5">{obs.evidenceStrengthReason}</p>
                    <ul className="list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                      {obs.limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>

                  {obs.contradictoryEvidence && (
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded text-xs">
                      <p className="font-semibold text-amber-900 mb-1">E. Contradictory Evidence & Alternative View</p>
                      <p className="text-amber-900">{obs.contradictoryEvidence.description}</p>
                      <p className="text-amber-800 mt-1">
                        Alternative interpretation: {obs.contradictoryEvidence.alternativeInterpretation}
                      </p>
                    </div>
                  )}

                  {/* F. Explainable AI (XAI) Toggle */}
                  <div>
                    <button
                      onClick={() => setExpandedXai((prev) => ({ ...prev, [obs.id]: !isXaiOpen }))}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
                    >
                      {isXaiOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      Explainable AI (XAI): Why was this observation generated?
                    </button>
                    {isXaiOpen && (
                      <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1 text-slate-700">
                        <p>
                          <strong>Trigger Rule:</strong> {obs.xaiExplanation.whyGenerated}
                        </p>
                        <p>
                          <strong>Influencing Ratings:</strong>{' '}
                          <span className="font-mono">{obs.xaiExplanation.influencingRatings}</span>
                        </p>
                        <p>
                          <strong>Supporting Comments:</strong> {obs.xaiExplanation.supportingCommentCount} external comment(s)
                        </p>
                        <p>
                          <strong>Contradiction Check:</strong> {obs.xaiExplanation.contradictionStatus}
                        </p>
                        <p>
                          <strong>Additional Info Needed:</strong> {obs.xaiExplanation.additionalInfoRequired}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* G. Human Manager Verification */}
              <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={obs.humanVerification.checklist.reviewedPeerComments}
                      onChange={() => toggleChecklist(obs, 'reviewedPeerComments')}
                      className="accent-blue-600"
                    />
                    Reviewed supporting peer comments
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={obs.humanVerification.checklist.reviewedManagerObservations}
                      onChange={() => toggleChecklist(obs, 'reviewedManagerObservations')}
                      className="accent-blue-600"
                    />
                    Reviewed manager observations
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={obs.humanVerification.checklist.checkedFullPeriod}
                      onChange={() => toggleChecklist(obs, 'checkedFullPeriod')}
                      className="accent-blue-600"
                    />
                    Checked full appraisal period
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={obs.humanVerification.checklist.discussedWithEmployee}
                      onChange={() => toggleChecklist(obs, 'discussedWithEmployee')}
                      className="accent-blue-600"
                    />
                    Discussed gap/strength with employee
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setStatus(obs, 'Accepted')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                      obs.humanVerification.status === 'Accepted'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(obs.id);
                      setEditDraft(obs.humanVerification.editedObservation || obs.aiObservation);
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                      obs.humanVerification.status === 'Edited'
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => setStatus(obs, 'Needs Discussion')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                      obs.humanVerification.status === 'Needs Discussion'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> Needs Discussion
                  </button>
                  <button
                    onClick={() => setStatus(obs, 'Rejected')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                      obs.humanVerification.status === 'Rejected'
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Manager verification comment (retained in final report)..."
                  value={obs.humanVerification.managerNotes}
                  onChange={(e) => updateNote(obs, e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded px-3 py-2 text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
