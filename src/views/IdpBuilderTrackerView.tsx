import React, { useState } from 'react';
import { EmployeeAnalysis, IdpItem, IdpStatus, MilestonePhase } from '../types/hr';
import { exportIdpCsv } from '../engine/exportEngine';
import { AlertTriangle, Download, Plus } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  idpItems: IdpItem[];
  onSelectEmployee: (id: string) => void;
  onUpdateIdpItem: (employeeId: string, itemId: string, updated: IdpItem) => void;
  onAddIdpItem: (employeeId: string, item: IdpItem) => void;
}

const PHASES: MilestonePhase[] = [
  'Days 1-30: Foundation',
  'Days 31-60: Application',
  'Days 61-90: Evaluation',
];

export const IdpBuilderTrackerView: React.FC<Props> = ({
  employee,
  allEmployees,
  idpItems,
  onSelectEmployee,
  onUpdateIdpItem,
  onAddIdpItem,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'builder' | 'tracker'>('builder');
  const [phaseFilter, setPhaseFilter] = useState<string>('ALL');

  if (!employee) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee to configure and track their 90-Day Individual Development Plan.
      </div>
    );
  }

  const overallCompletion =
    idpItems.length > 0
      ? Math.round(idpItems.reduce((acc, i) => acc + i.progressPct, 0) / idpItems.length)
      : 0;
  const completedCount = idpItems.filter((i) => i.status === 'Completed').length;
  const provisionalCount = idpItems.filter((i) => i.isProvisional).length;

  const visibleItems =
    phaseFilter === 'ALL' ? idpItems : idpItems.filter((i) => i.milestonePhase === phaseFilter);

  const handleAddActivity = () => {
    const newItem: IdpItem = {
      id: `IDP-${employee.employeeId}-CUSTOM-${Date.now()}`,
      employeeId: employee.employeeId,
      competency: employee.competencyMetrics[0]?.competencyName ?? 'Strategic Alignment',
      identifiedGap: 'Manager-identified development priority',
      supportingEvidenceRef: 'Manager Calibration Input',
      developmentObjective: 'Strengthen observable execution through structured peer feedback.',
      recommendedAction: 'Lead one cross-functional retrospective and document key lessons learned.',
      learningCategory: '70% Experiential',
      milestonePhase: 'Days 31-60: Application',
      responsiblePerson: `${employee.employeeName} & Manager`,
      startDate: '2026-05-01',
      targetCompletionDate: '2026-05-30',
      actualCompletionDate: '',
      successMeasurement: 'Documented retrospective + peer pulse check >= 4/5.',
      expectedOutcome: 'Demonstrated consistency across team handoffs.',
      status: 'Not Started',
      progressPct: 0,
      plannedProgressPct: 50,
      reviewComments: '',
      isProvisional: false,
    };
    onAddIdpItem(employee.employeeId, newItem);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            90-Day Individual Development Plan (70-20-10) — {employee.employeeName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            70% Experiential · 20% Social · 10% Formal · Overall Completion:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{overallCompletion}%</strong> ({completedCount}/
            {idpItems.length} milestones completed)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              onClick={() => setActiveSubTab('builder')}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                activeSubTab === 'builder' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              70-20-10 Plan Builder
            </button>
            <button
              onClick={() => setActiveSubTab('tracker')}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                activeSubTab === 'tracker' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Progress Tracker
            </button>
          </div>

          <button
            onClick={handleAddActivity}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Activity
          </button>

          <button
            onClick={() => exportIdpCsv(employee.employeeName, idpItems)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> Export IDP CSV
          </button>
        </div>
      </div>

      {provisionalCount > 0 && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong>{provisionalCount}</strong> IDP milestone(s) are marked <strong>Provisional</strong> because the underlying competency gap has Weak or Insufficient Evidence. Confirm supporting examples before finalizing.
          </span>
        </div>
      )}

      {/* Milestone Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setPhaseFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${
            phaseFilter === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Phases ({idpItems.length})
        </button>
        {PHASES.map((p) => {
          const cnt = idpItems.filter((i) => i.milestonePhase === p).length;
          return (
            <button
              key={p}
              onClick={() => setPhaseFilter(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${
                phaseFilter === p
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {p} ({cnt})
            </button>
          );
        })}
      </div>

      {activeSubTab === 'builder' ? (
        <div className="space-y-4">
          {visibleItems.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{item.competency}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700 font-medium">{item.learningCategory}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-600">{item.milestonePhase}</span>
                  {item.isProvisional && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-semibold">Provisional (Weak/Insufficient Evidence)</span>
                    </>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-500">{item.supportingEvidenceRef}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">Recommended Development Action</label>
                  <textarea
                    rows={2}
                    value={item.recommendedAction}
                    onChange={(e) =>
                      onUpdateIdpItem(employee.employeeId, item.id, {
                        ...item,
                        recommendedAction: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">Success Measurement & Outcome</label>
                  <textarea
                    rows={2}
                    value={item.successMeasurement}
                    onChange={(e) =>
                      onUpdateIdpItem(employee.employeeId, item.id, {
                        ...item,
                        successMeasurement: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-1">
                <div>
                  <label className="block text-slate-500 mb-1">Identified Gap</label>
                  <p className="text-slate-800">{item.identifiedGap}</p>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Responsible Person</label>
                  <input
                    type="text"
                    value={item.responsiblePerson}
                    onChange={(e) =>
                      onUpdateIdpItem(employee.employeeId, item.id, {
                        ...item,
                        responsiblePerson: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded px-2 py-1 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={item.startDate}
                    onChange={(e) =>
                      onUpdateIdpItem(employee.employeeId, item.id, {
                        ...item,
                        startDate: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded px-2 py-1 font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    value={item.targetCompletionDate}
                    onChange={(e) =>
                      onUpdateIdpItem(employee.employeeId, item.id, {
                        ...item,
                        targetCompletionDate: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded px-2 py-1 font-mono text-slate-800"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Interactive IDP Progress Tracker</h3>
              <p className="text-xs text-slate-500">
                Update activity status, completion percentage, actual dates, and manager review comments (persisted in browser session).
              </p>
            </div>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
              Overall: {overallCompletion}%
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Competency & Phase</th>
                  <th className="py-2 px-2 font-medium">Status</th>
                  <th className="py-2 px-2 font-medium text-right">Actual %</th>
                  <th className="py-2 px-2 font-medium text-right">Planned %</th>
                  <th className="py-2 px-2 font-medium">Actual Date</th>
                  <th className="py-2 pl-2 font-medium">Review Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-slate-900">{item.competency}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.milestonePhase} · {item.learningCategory}
                      </p>
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        value={item.status}
                        onChange={(e) => {
                          const newStatus = e.target.value as IdpStatus;
                          onUpdateIdpItem(employee.employeeId, item.id, {
                            ...item,
                            status: newStatus,
                            progressPct: newStatus === 'Completed' ? 100 : item.progressPct,
                          });
                        }}
                        className="border border-slate-300 rounded px-2 py-1 bg-white text-slate-800"
                      >
                        <option value="Not Started">Not Started</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Delayed">Delayed</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.progressPct}
                        onChange={(e) =>
                          onUpdateIdpItem(employee.employeeId, item.id, {
                            ...item,
                            progressPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-16 border border-slate-300 rounded px-2 py-1 text-right font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {item.plannedProgressPct}%
                    </td>
                    <td className="py-2.5 px-2">
                      <input
                        type="date"
                        value={item.actualCompletionDate}
                        onChange={(e) =>
                          onUpdateIdpItem(employee.employeeId, item.id, {
                            ...item,
                            actualCompletionDate: e.target.value,
                          })
                        }
                        className="border border-slate-300 rounded px-2 py-1 font-mono text-slate-800"
                      />
                    </td>
                    <td className="py-2.5 pl-2">
                      <input
                        type="text"
                        placeholder="Add progress note..."
                        value={item.reviewComments}
                        onChange={(e) =>
                          onUpdateIdpItem(employee.employeeId, item.id, {
                            ...item,
                            reviewComments: e.target.value,
                          })
                        }
                        className="w-full min-w-[180px] border border-slate-200 rounded px-2 py-1 text-slate-800"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
