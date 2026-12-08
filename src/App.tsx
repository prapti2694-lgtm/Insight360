import React, { useEffect, useMemo, useState } from 'react';
import {
  BiasAuditItem,
  ColumnMapping,
  EvidenceObservation,
  FilterState,
  IdpItem,
  ManagerApprovalRecord,
  RawFeedbackRow,
} from './types/hr';
import { generateSyntheticData, rawRowsToCsv } from './engine/syntheticData';
import {
  inferColumnMapping,
  mapCsvRowsToRaw,
  parseCsvText,
  validateAndCleanDataset,
} from './engine/validationEngine';
import {
  analyzeDepartmentCalibration,
  analyzeFairnessMetrics,
  analyzeReviewerReliability,
  calculateCompetencyGapMetrics,
  filterRecords,
} from './engine/analyticsEngine';
import { buildAllEmployeeAnalyses, generateIdpForEmployee } from './engine/evidenceAndIdpEngine';
import { downloadTextCsv, exportEmployeeReportPdf } from './engine/exportEngine';
import { ExecutiveDashboardView } from './views/ExecutiveDashboardView';
import { EmployeeProfileView } from './views/EmployeeProfileView';
import { EvidenceChainView } from './views/EvidenceChainView';
import { AnalyticalSummaryView } from './views/AnalyticalSummaryView';
import { IdpBuilderTrackerView } from './views/IdpBuilderTrackerView';
import { ResponsibleAiAuditView } from './views/ResponsibleAiAuditView';
import { ManagerApprovalView } from './views/ManagerApprovalView';
import { DataQualityView } from './views/DataQualityView';
import {
  BarChart3,
  CheckSquare,
  Database,
  Download,
  FileText,
  GitBranch,
  ListChecks,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';

type NavTab =
  | 'dashboard'
  | 'profile'
  | 'evidence'
  | 'summary'
  | 'idp'
  | 'audit'
  | 'approval'
  | 'data';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Executive Dashboard', icon: BarChart3 },
  { id: 'profile', label: 'Employee 360 & Trends', icon: UserCheck },
  { id: 'evidence', label: '7-Stage Evidence Chain', icon: GitBranch },
  { id: 'summary', label: 'Analytical Summary', icon: Sparkles },
  { id: 'idp', label: '90-Day IDP & Tracker', icon: ListChecks },
  { id: 'audit', label: 'Responsible AI Audit', icon: ShieldCheck },
  { id: 'approval', label: 'Manager Approval & Export', icon: CheckSquare },
  { id: 'data', label: 'Data Quality & Upload', icon: Database },
];

const DEFAULT_FILTERS: FilterState = {
  employeeId: 'ALL',
  department: 'ALL',
  designation: 'ALL',
  competency: 'ALL',
  reviewerType: 'ALL',
  appraisalPeriod: 'ALL',
};

const STORAGE_KEY = 'hr07_capstone_session_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Data Input State
  const [dataMode, setDataMode] = useState<'synthetic' | 'csv'>('synthetic');
  const [syntheticRows] = useState<RawFeedbackRow[]>(() => generateSyntheticData());
  const [csvRawParsed, setCsvRawParsed] = useState<{
    headers: string[];
    rows: Record<string, string>[];
    parseErrors: string[];
  } | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping | null>(null);

  const activeRawRows = useMemo(() => {
    if (dataMode === 'csv' && csvRawParsed && columnMapping) {
      return mapCsvRowsToRaw(csvRawParsed.rows, columnMapping);
    }
    return syntheticRows;
  }, [dataMode, csvRawParsed, columnMapping, syntheticRows]);

  // Validation & Quality Engine
  const { validRecords, qualityReport } = useMemo(
    () => validateAndCleanDataset(activeRawRows),
    [activeRawRows]
  );

  // Global Filters
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const filteredRecords = useMemo(() => filterRecords(validRecords, filters), [validRecords, filters]);

  // Filter Option Lists
  const filterOptions = useMemo(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr)).sort();
    return {
      employees: uniq(validRecords.map((r) => `${r.employeeId}::${r.employeeName}`)),
      departments: uniq(validRecords.map((r) => r.department)),
      designations: uniq(validRecords.map((r) => r.designation)),
      competencies: uniq(validRecords.map((r) => r.competencyName)),
      reviewerTypes: ['Self', 'Peer', 'Manager', 'Direct Report'],
      periods: uniq(validRecords.map((r) => r.appraisalPeriod)),
    };
  }, [validRecords]);

  // Core Analytics
  const orgCompetencyMetrics = useMemo(
    () => calculateCompetencyGapMetrics(filteredRecords),
    [filteredRecords]
  );
  const employees = useMemo(
    () => buildAllEmployeeAnalyses(filteredRecords, qualityReport),
    [filteredRecords, qualityReport]
  );
  const reviewerReliability = useMemo(
    () => analyzeReviewerReliability(filteredRecords),
    [filteredRecords]
  );
  const departmentCalibration = useMemo(
    () => analyzeDepartmentCalibration(filteredRecords),
    [filteredRecords]
  );
  const fairnessGroups = useMemo(() => analyzeFairnessMetrics(validRecords), [validRecords]);

  // Selected Employee
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('EMP-101');
  const selectedEmployee = useMemo(
    () => employees.find((e) => e.employeeId === selectedEmployeeId) ?? employees[0] ?? null,
    [employees, selectedEmployeeId]
  );

  // Session Editable State (Observations verification, Bias Audit, IDP Items, Manager Approvals)
  const [observationsMap, setObservationsMap] = useState<Record<string, EvidenceObservation[]>>({});
  const [biasAuditMap, setBiasAuditMap] = useState<Record<string, BiasAuditItem[]>>({});
  const [idpMap, setIdpMap] = useState<Record<string, IdpItem[]>>({});
  const [approvalsMap, setApprovalsMap] = useState<Record<string, ManagerApprovalRecord>>({});

  // Restore saved session state once on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.observationsMap) setObservationsMap(parsed.observationsMap);
        if (parsed.biasAuditMap) setBiasAuditMap(parsed.biasAuditMap);
        if (parsed.idpMap) setIdpMap(parsed.idpMap);
        if (parsed.approvalsMap) setApprovalsMap(parsed.approvalsMap);
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // Persist session edits
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ observationsMap, biasAuditMap, idpMap, approvalsMap })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [observationsMap, biasAuditMap, idpMap, approvalsMap]);

  // Helper getters that merge freshly computed baselines with human edits
  const getEmployeeObservations = (empId: string): EvidenceObservation[] => {
    const base = employees.find((e) => e.employeeId === empId)?.observations ?? [];
    const saved = observationsMap[empId];
    if (!saved) return base;
    return base.map((b) => saved.find((s) => s.id === b.id) ?? b);
  };

  const getEmployeeBiasAudit = (empId: string): BiasAuditItem[] => {
    const base = employees.find((e) => e.employeeId === empId)?.biasAudit ?? [];
    const saved = biasAuditMap[empId];
    if (!saved) return base;
    return base.map((b) => saved.find((s) => s.id === b.id) ?? b);
  };

  const getEmployeeIdp = (empId: string): IdpItem[] => {
    if (idpMap[empId]) return idpMap[empId];
    const emp = employees.find((e) => e.employeeId === empId);
    if (!emp) return [];
    return generateIdpForEmployee(emp.employeeId, emp.employeeName, emp.competencyMetrics, emp.observations);
  };

  const getEmployeeApproval = (empId: string): ManagerApprovalRecord => {
    if (approvalsMap[empId]) return approvalsMap[empId];
    return {
      employeeId: empId,
      managerName: '',
      appraisalDecision: '',
      managerComments: '',
      approvalStatus: 'Draft',
      reviewDate: new Date().toISOString().slice(0, 10),
      verificationChecklist: {
        dataQualityVerified: false,
        ratingCalculationsVerified: false,
        supportingFeedbackReviewed: false,
        contradictoryEvidenceExamined: false,
        evidenceStrengthChecked: false,
        observationsApproved: false,
        biasScreeningCompleted: false,
        idpReviewed: false,
      },
    };
  };

  // Handlers
  const handleUpdateObservation = (empId: string, obsId: string, updated: EvidenceObservation) => {
    const current = getEmployeeObservations(empId);
    setObservationsMap((prev) => ({
      ...prev,
      [empId]: current.map((o) => (o.id === obsId ? updated : o)),
    }));
  };

  const handleUpdateBiasItem = (empId: string, itemId: string, updated: BiasAuditItem) => {
    const current = getEmployeeBiasAudit(empId);
    setBiasAuditMap((prev) => ({
      ...prev,
      [empId]: current.map((b) => (b.id === itemId ? updated : b)),
    }));
  };

  const handleUpdateIdpItem = (empId: string, itemId: string, updated: IdpItem) => {
    const current = getEmployeeIdp(empId);
    setIdpMap((prev) => ({
      ...prev,
      [empId]: current.map((i) => (i.id === itemId ? updated : i)),
    }));
  };

  const handleAddIdpItem = (empId: string, newItem: IdpItem) => {
    const current = getEmployeeIdp(empId);
    setIdpMap((prev) => ({
      ...prev,
      [empId]: [newItem, ...current],
    }));
  };

  const handleUpdateApproval = (empId: string, updated: ManagerApprovalRecord) => {
    setApprovalsMap((prev) => ({
      ...prev,
      [empId]: updated,
    }));
  };

  const handleUploadCsvFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseCsvText(text);
      const inferred = inferColumnMapping(parsed.headers);
      setCsvRawParsed(parsed);
      setColumnMapping(inferred);
      setDataMode('csv');
      setFilters(DEFAULT_FILTERS);
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleCsv = () => {
    downloadTextCsv(rawRowsToCsv(syntheticRows), 'hr07_sample_360_feedback_dataset.csv');
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab)!;

  const fullIdpByEmployee = useMemo(() => {
    const map: Record<string, IdpItem[]> = {};
    for (const e of employees) {
      map[e.employeeId] = getEmployeeIdp(e.employeeId);
    }
    return map;
  }, [employees, idpMap]);

  const fullApprovalsByEmployee = useMemo(() => {
    const map: Record<string, ManagerApprovalRecord> = {};
    for (const e of employees) {
      map[e.employeeId] = getEmployeeApproval(e.employeeId);
    }
    return map;
  }, [employees, approvalsMap]);

  const observationsMapMerged = useMemo(() => {
    const map: Record<string, EvidenceObservation[]> = {};
    for (const e of employees) {
      map[e.employeeId] = getEmployeeObservations(e.employeeId);
    }
    return map;
  }, [employees, observationsMap]);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 block">
              HR-07 Synthesizer
            </span>
            <span className="text-[11px] text-slate-500">Evidence-Based 360° Analytics</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-3 space-y-0.5 border-b border-slate-200">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Global Reactive Filters */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800">Dataset & Filters</span>
            <button
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Active Source:</span>
              <span className="font-medium text-slate-800">
                {dataMode === 'synthetic' ? 'Synthetic (180+)' : 'Custom CSV'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Quality Score:</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {qualityReport.qualityScore}/100
              </span>
            </div>
            <button
              onClick={handleDownloadSampleCsv}
              className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3 h-3" /> Sample CSV
            </button>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Employee</label>
            <select
              value={filters.employeeId}
              onChange={(e) => {
                const val = e.target.value;
                setFilters((f) => ({ ...f, employeeId: val }));
                if (val !== 'ALL') setSelectedEmployeeId(val);
              }}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Employees ({filterOptions.employees.length})</option>
              {filterOptions.employees.map((item) => {
                const [id, name] = item.split('::');
                return (
                  <option key={id} value={id}>
                    {name} ({id})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Department</label>
            <select
              value={filters.department}
              onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Departments</option>
              {filterOptions.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Designation</label>
            <select
              value={filters.designation}
              onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Designations</option>
              {filterOptions.designations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Competency</label>
            <select
              value={filters.competency}
              onChange={(e) => setFilters((f) => ({ ...f, competency: e.target.value }))}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Competencies</option>
              {filterOptions.competencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Reviewer Type</label>
            <select
              value={filters.reviewerType}
              onChange={(e) => setFilters((f) => ({ ...f, reviewerType: e.target.value }))}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Reviewer Types</option>
              {filterOptions.reviewerTypes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Appraisal Period</label>
            <select
              value={filters.appraisalPeriod}
              onChange={(e) => setFilters((f) => ({ ...f, appraisalPeriod: e.target.value }))}
              className="w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-800"
            >
              <option value="ALL">All Periods</option>
              {filterOptions.periods.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Bar Contract */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded border border-slate-200 text-slate-700"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>HR-07 Performance Management</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">{activeNavMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {selectedEmployee && (
              <button
                onClick={() =>
                  exportEmployeeReportPdf(
                    selectedEmployee,
                    getEmployeeObservations(selectedEmployee.employeeId),
                    getEmployeeIdp(selectedEmployee.employeeId),
                    getEmployeeApproval(selectedEmployee.employeeId),
                    qualityReport
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" /> Export {selectedEmployee.employeeId} PDF
              </button>
            )}
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <ExecutiveDashboardView
              filteredRecords={filteredRecords}
              orgCompetencyMetrics={orgCompetencyMetrics}
              employees={employees}
              selectedEmployee={selectedEmployee}
              observationsMap={observationsMapMerged}
              departmentCalibration={departmentCalibration}
              qualityReport={qualityReport}
              onSelectEmployee={setSelectedEmployeeId}
              onNavigateTab={(tab) => setActiveTab(tab as NavTab)}
            />
          )}

          {activeTab === 'profile' && (
            <EmployeeProfileView
              employee={selectedEmployee}
              allEmployees={employees}
              reviewerReliability={reviewerReliability}
              onSelectEmployee={setSelectedEmployeeId}
            />
          )}

          {activeTab === 'evidence' && (
            <EvidenceChainView
              employee={selectedEmployee}
              allEmployees={employees}
              observations={selectedEmployee ? getEmployeeObservations(selectedEmployee.employeeId) : []}
              qualityReport={qualityReport}
              onSelectEmployee={setSelectedEmployeeId}
              onUpdateObservation={handleUpdateObservation}
            />
          )}

          {activeTab === 'summary' && (
            <AnalyticalSummaryView
              employee={selectedEmployee}
              allEmployees={employees}
              observations={selectedEmployee ? getEmployeeObservations(selectedEmployee.employeeId) : []}
              onSelectEmployee={setSelectedEmployeeId}
            />
          )}

          {activeTab === 'idp' && (
            <IdpBuilderTrackerView
              employee={selectedEmployee}
              allEmployees={employees}
              idpItems={selectedEmployee ? getEmployeeIdp(selectedEmployee.employeeId) : []}
              onSelectEmployee={setSelectedEmployeeId}
              onUpdateIdpItem={handleUpdateIdpItem}
              onAddIdpItem={handleAddIdpItem}
            />
          )}

          {activeTab === 'audit' && (
            <ResponsibleAiAuditView
              employee={selectedEmployee}
              allEmployees={employees}
              biasAudit={selectedEmployee ? getEmployeeBiasAudit(selectedEmployee.employeeId) : []}
              fairnessGroups={fairnessGroups}
              onSelectEmployee={setSelectedEmployeeId}
              onUpdateBiasItem={handleUpdateBiasItem}
            />
          )}

          {activeTab === 'approval' && (
            <ManagerApprovalView
              employee={selectedEmployee}
              allEmployees={employees}
              observations={selectedEmployee ? getEmployeeObservations(selectedEmployee.employeeId) : []}
              idpItems={selectedEmployee ? getEmployeeIdp(selectedEmployee.employeeId) : []}
              approval={selectedEmployee ? getEmployeeApproval(selectedEmployee.employeeId) : null}
              allApprovals={fullApprovalsByEmployee}
              idpByEmployee={fullIdpByEmployee}
              qualityReport={qualityReport}
              onSelectEmployee={setSelectedEmployeeId}
              onUpdateApproval={handleUpdateApproval}
            />
          )}

          {activeTab === 'data' && (
            <DataQualityView
              dataMode={dataMode}
              qualityReport={qualityReport}
              csvHeaders={csvRawParsed?.headers ?? []}
              columnMapping={columnMapping}
              parseErrors={csvRawParsed?.parseErrors ?? []}
              onSwitchToSynthetic={() => {
                setDataMode('synthetic');
                setFilters(DEFAULT_FILTERS);
              }}
              onDownloadSampleCsv={handleDownloadSampleCsv}
              onUploadCsvFile={handleUploadCsvFile}
              onUpdateColumnMapping={setColumnMapping}
            />
          )}
        </main>

        {/* Quiet Academic Footer */}
        <footer className="px-6 py-4 border-t border-slate-200 bg-white text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            HR-07: 360-Degree Performance Feedback Synthesizer & Evidence Engine · PGDM HR Capstone (Performance Management)
          </span>
          <span>
            Synthetic records are illustrative only · Analytical synthesis runs locally via deterministic HR rules without external AI keys
          </span>
        </footer>
      </div>
    </div>
  );
}
