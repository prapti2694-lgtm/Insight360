import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DataQualityReport,
  EmployeeAnalysis,
  EvidenceObservation,
  IdpItem,
  ManagerApprovalRecord,
  RejectedRecord,
} from '../types/hr';

function triggerDownload(content: string | Blob, filename: string, mimeType: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsv(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadTextCsv(csv: string, filename: string) {
  triggerDownload(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportRejectedRecordsCsv(rejected: RejectedRecord[]) {
  const headers = ['Row Index', 'Employee ID', 'Employee Name', 'Reviewer ID', 'Competency', 'Raw Rating', 'Rejection Reasons'];
  const rows = rejected.map((r) => [
    r.rowIndex,
    r.employeeId,
    r.employeeName,
    r.reviewerId,
    r.competencyName,
    r.rawRating,
    r.reasons.join(' | '),
  ]);
  const csv = [headers.join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');
  downloadTextCsv(csv, 'hr07_rejected_records.csv');
}

export function exportIdpCsv(employeeName: string, idpItems: IdpItem[]) {
  const headers = [
    'ID',
    'Employee ID',
    'Competency',
    'Milestone Phase',
    'Learning Category',
    'Provisional',
    'Identified Gap',
    'Evidence Reference',
    'Development Objective',
    'Recommended Action',
    'Responsible Person',
    'Start Date',
    'Target Date',
    'Actual Completion Date',
    'Status',
    'Progress %',
    'Planned %',
    'Success Measurement',
    'Review Comments',
  ];
  const rows = idpItems.map((i) => [
    i.id,
    i.employeeId,
    i.competency,
    i.milestonePhase,
    i.learningCategory,
    i.isProvisional ? 'Yes (Provisional)' : 'No',
    i.identifiedGap,
    i.supportingEvidenceRef,
    i.developmentObjective,
    i.recommendedAction,
    i.responsiblePerson,
    i.startDate,
    i.targetCompletionDate,
    i.actualCompletionDate,
    i.status,
    i.progressPct,
    i.plannedProgressPct,
    i.successMeasurement,
    i.reviewComments,
  ]);
  const csv = [headers.join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');
  downloadTextCsv(csv, `hr07_idp_${employeeName.toLowerCase().replace(/\s+/g, '_')}.csv`);
}

export function exportEmployeeReportCsv(
  employee: EmployeeAnalysis,
  observations: EvidenceObservation[],
  idpItems: IdpItem[],
  approval: ManagerApprovalRecord
) {
  const headers = [
    'Section',
    'Competency / Item',
    'Metric / Classification',
    'Value / Score',
    'Evidence Strength',
    'Human Verification / Approval',
    'Details / Verbatim Reference',
  ];
  const rows: string[][] = [
    [
      'Employee Profile',
      `${employee.employeeName} (${employee.employeeId})`,
      `${employee.department} · ${employee.designation}`,
      `External Avg: ${employee.overallExternalScore}/5 | Self Avg: ${employee.overallSelfScore ?? 'N/A'}/5`,
      `Coverage: ${employee.feedbackCoveragePct}%`,
      approval.approvalStatus,
      `Manager: ${approval.managerName || 'Pending'} | Review Date: ${approval.reviewDate}`,
    ],
  ];

  for (const m of employee.competencyMetrics) {
    rows.push([
      'Competency Gap',
      m.competencyName,
      m.classification,
      `Ext: ${m.externalAvg ?? '—'} | Self: ${m.selfAvg ?? '—'} | Gap: ${m.selfVsExternalGap ?? '—'}`,
      m.evidenceStrength,
      `${m.confidencePct}% confidence`,
      `Agreement: ${m.reviewerAgreement}% | Priority: ${m.priorityTier}`,
    ]);
  }

  for (const o of observations) {
    const firstQuote = o.verbatimEvidence.find((v) => v.reviewerType !== 'Self' && v.comment)?.comment || 'No external comment recorded';
    rows.push([
      'Verified Observation',
      o.competencyName,
      o.observationType,
      `Ext ${o.numericalEvidence.externalAvg ?? '—'}/5`,
      o.evidenceStrength,
      o.humanVerification.status,
      `${o.humanVerification.editedObservation || o.aiObservation} || Quote: "${firstQuote}"`,
    ]);
  }

  for (const i of idpItems) {
    rows.push([
      '90-Day IDP',
      `${i.competency} (${i.milestonePhase})`,
      i.learningCategory,
      `${i.progressPct}% (${i.status})`,
      i.isProvisional ? 'Provisional' : 'Verified Gap',
      i.responsiblePerson,
      i.recommendedAction,
    ]);
  }

  rows.push([
    'Manager Decision',
    'Final Appraisal Sign-off',
    approval.appraisalDecision || 'Pending Decision',
    approval.approvalStatus,
    'Human Verified',
    approval.managerName || 'Unassigned',
    approval.managerComments || 'No manager comments entered.',
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  downloadTextCsv(csv, `hr07_appraisal_report_${employee.employeeId}.csv`);
}

export function exportEmployeeReportPdf(
  employee: EmployeeAnalysis,
  observations: EvidenceObservation[],
  idpItems: IdpItem[],
  approval: ManagerApprovalRecord,
  qualityReport: DataQualityReport
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 72, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('HR-07: Evidence-Based 360-Degree Appraisal Report', 40, 32);
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${employee.employeeName} (${employee.employeeId})  |  ${employee.department}  |  ${employee.designation}  |  Data Quality: ${qualityReport.qualityScore}/100`,
    40,
    52
  );

  // Summary KPIs
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('1. Performance & Coverage Summary (Rule-Based Analytical Synthesis)', 40, 96);
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const overviewLines = doc.splitTextToSize(employee.analyticalSummary.overallOverview, pageWidth - 80);
  doc.text(overviewLines, 40, 114);

  let yPos = 114 + overviewLines.length * 13 + 10;

  // Competency Ratings Table
  autoTable(doc, {
    startY: yPos,
    head: [['Competency', 'Self', 'Peer', 'Mgr', 'Ext Avg', 'Gap', 'Classification', 'Evidence Strength']],
    body: employee.competencyMetrics.map((m) => [
      m.competencyName,
      m.selfAvg ?? '—',
      m.peerAvg ?? '—',
      m.managerAvg ?? '—',
      m.externalAvg ?? '—',
      m.selfVsExternalGap ?? '—',
      m.classification,
      m.evidenceStrength,
    ]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [30, 64, 175] },
    margin: { left: 40, right: 40 },
  });

  yPos = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // Evidence Verification Table
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Verified Observations & Verbatim Evidence', 40, yPos);

  autoTable(doc, {
    startY: yPos + 8,
    head: [['Competency', 'Observation (Human-Verified / Proposed)', 'Strength', 'Status', 'Sample External Quote']],
    body: observations.map((o) => {
      const quote =
        o.verbatimEvidence.find((v) => v.reviewerType !== 'Self' && v.comment)?.comment ||
        'No external comment provided';
      return [
        o.competencyName,
        o.humanVerification.editedObservation || o.aiObservation,
        o.evidenceStrength,
        o.humanVerification.status,
        quote,
      ];
    }),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: [15, 23, 42] },
    columnStyles: {
      1: { cellWidth: 165 },
      4: { cellWidth: 135 },
    },
    margin: { left: 40, right: 40 },
  });

  yPos = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  if (yPos > 680) {
    doc.addPage();
    yPos = 48;
  }

  // 90-Day IDP Table
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. 90-Day Individual Development Plan (70-20-10 Model)', 40, yPos);

  autoTable(doc, {
    startY: yPos + 8,
    head: [['Phase', '70-20-10', 'Competency', 'Recommended Action', 'Owner', 'Status / %']],
    body: idpItems.map((i) => [
      i.milestonePhase,
      i.learningCategory,
      `${i.competency}${i.isProvisional ? ' (Provisional)' : ''}`,
      i.recommendedAction,
      i.responsiblePerson,
      `${i.status} (${i.progressPct}%)`,
    ]),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: [30, 64, 175] },
    columnStyles: {
      3: { cellWidth: 170 },
    },
    margin: { left: 40, right: 40 },
  });

  yPos = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  if (yPos > 710) {
    doc.addPage();
    yPos = 48;
  }

  // Manager Approval Section
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Human Manager Approval & Governance Sign-off', 40, yPos);
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Approval Status: ${approval.approvalStatus}   |   Manager: ${approval.managerName || 'Not yet signed'}   |   Review Date: ${approval.reviewDate}`, 40, yPos + 16);
  doc.text(`Appraisal Decision: ${approval.appraisalDecision || 'Pending Final Manager Decision'}`, 40, yPos + 31);
  const mgrCommentLines = doc.splitTextToSize(
    `Manager Notes: ${approval.managerComments || 'None recorded.'}`,
    pageWidth - 80
  );
  doc.text(mgrCommentLines, 40, yPos + 46);

  doc.save(`HR07_Appraisal_${employee.employeeId}_${employee.employeeName.replace(/\s+/g, '_')}.pdf`);
}

export function exportAllAnalysisData(
  qualityReport: DataQualityReport,
  employees: EmployeeAnalysis[],
  idpByEmployee: Record<string, IdpItem[]>,
  approvals: Record<string, ManagerApprovalRecord>
) {
  const bundle = {
    exportedAt: new Date().toISOString(),
    project: 'HR-07: 360-Degree Performance Feedback Synthesizer & Evidence Engine',
    synthesisMode: 'Rule-Based Analytical Synthesis (No External LLM)',
    dataQualityReport: {
      totalRecords: qualityReport.totalRecords,
      validRecords: qualityReport.validRecords,
      rejectedRecordsCount: qualityReport.rejectedRecordsCount,
      qualityScore: qualityReport.qualityScore,
      warnings: qualityReport.warnings,
      cleaningLog: qualityReport.cleaningLog,
    },
    employees: employees.map((e) => ({
      employeeId: e.employeeId,
      employeeName: e.employeeName,
      department: e.department,
      designation: e.designation,
      overallExternalScore: e.overallExternalScore,
      overallSelfScore: e.overallSelfScore,
      feedbackCoveragePct: e.feedbackCoveragePct,
      competencyMetrics: e.competencyMetrics,
      trendAnalysis: e.trendAnalysis,
      observations: e.observations.map((o) => ({
        id: o.id,
        competencyName: o.competencyName,
        evidenceStrength: o.evidenceStrength,
        confidencePct: o.confidencePct,
        humanVerification: o.humanVerification,
        aiObservation: o.aiObservation,
      })),
      biasAudit: e.biasAudit,
      idp: idpByEmployee[e.employeeId] ?? [],
      managerApproval: approvals[e.employeeId] ?? null,
    })),
  };

  triggerDownload(
    JSON.stringify(bundle, null, 2),
    'hr07_complete_analysis_bundle.json',
    'application/json;charset=utf-8;'
  );
}
