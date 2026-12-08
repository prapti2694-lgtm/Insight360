import Papa from 'papaparse';
import {
  CleaningLogEntry,
  ColumnMapping,
  CompetencyCategory,
  DataQualityReport,
  FeedbackRecord,
  RawFeedbackRow,
  RejectedRecord,
  ReviewerType,
} from '../types/hr';

export const REQUIRED_SCHEMA_FIELDS: { key: keyof ColumnMapping; label: string; required: boolean }[] = [
  { key: 'employeeId', label: 'Employee ID', required: true },
  { key: 'employeeName', label: 'Employee Name', required: true },
  { key: 'department', label: 'Department', required: true },
  { key: 'designation', label: 'Designation', required: false },
  { key: 'reviewerId', label: 'Reviewer ID', required: true },
  { key: 'reviewerType', label: 'Reviewer Type', required: true },
  { key: 'appraisalPeriod', label: 'Appraisal Period', required: true },
  { key: 'competencyCategory', label: 'Competency Category', required: false },
  { key: 'competencyName', label: 'Competency Name', required: true },
  { key: 'competencyRating', label: 'Competency Rating', required: true },
  { key: 'feedbackComment', label: 'Feedback Comment', required: false },
  { key: 'feedbackDate', label: 'Feedback Date', required: false },
  { key: 'experienceYears', label: 'Employee Experience (years)', required: false },
  { key: 'annualCtcInr', label: 'Annual CTC (INR)', required: false },
  { key: 'developmentPriority', label: 'Development Priority', required: false },
  { key: 'workLocation', label: 'Work Location', required: false },
];

const HEADER_ALIASES: Record<keyof ColumnMapping, string[]> = {
  employeeId: ['employee id', 'emp id', 'emp_id', 'employeeid', 'id'],
  employeeName: ['employee name', 'emp name', 'name', 'employee_name'],
  department: ['department', 'dept', 'function'],
  designation: ['designation', 'role', 'title', 'job title'],
  reviewerId: ['reviewer id', 'reviewer_id', 'rater id'],
  reviewerType: ['reviewer type', 'reviewer_type', 'source', 'rater type'],
  appraisalPeriod: ['appraisal period', 'period', 'cycle', 'review cycle'],
  competencyCategory: ['competency category', 'category', 'pillar'],
  competencyName: ['competency name', 'competency', 'skill'],
  competencyRating: ['competency rating', 'rating', 'score'],
  feedbackComment: ['feedback comment', 'comment', 'comments', 'feedback'],
  feedbackDate: ['feedback date', 'date', 'submitted date'],
  experienceYears: ['employee experience (years)', 'experience', 'tenure', 'years'],
  annualCtcInr: ['annual ctc (inr)', 'ctc', 'annual ctc', 'salary'],
  developmentPriority: ['development priority', 'priority'],
  workLocation: ['work location', 'location', 'city', 'office'],
};

export function inferColumnMapping(headers: string[]): ColumnMapping {
  const normalized = headers.map((h) => ({ raw: h, norm: h.trim().toLowerCase() }));
  const result = {} as ColumnMapping;

  (Object.keys(HEADER_ALIASES) as (keyof ColumnMapping)[]).forEach((field) => {
    const aliases = HEADER_ALIASES[field];
    const match =
      normalized.find((h) => aliases.includes(h.norm)) ||
      normalized.find((h) => aliases.some((a) => h.norm.includes(a)));
    result[field] = match ? match.raw : '';
  });

  return result;
}

export function parseCsvText(csvText: string): {
  headers: string[];
  rows: Record<string, string>[];
  parseErrors: string[];
} {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const parseErrors = parsed.errors.map((e) => `Row ${e.row ?? '?'}: ${e.message}`);
  return {
    headers,
    rows: parsed.data || [],
    parseErrors,
  };
}

export function mapCsvRowsToRaw(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): RawFeedbackRow[] {
  return rows.map((r, idx) => ({
    rowIndex: idx + 1,
    employeeId: (r[mapping.employeeId] ?? '').trim(),
    employeeName: (r[mapping.employeeName] ?? '').trim(),
    department: (r[mapping.department] ?? '').trim(),
    designation: (r[mapping.designation] ?? 'Specialist').trim() || 'Specialist',
    reviewerId: (r[mapping.reviewerId] ?? '').trim(),
    reviewerType: (r[mapping.reviewerType] ?? '').trim(),
    appraisalPeriod: (r[mapping.appraisalPeriod] ?? '').trim(),
    competencyCategory: (r[mapping.competencyCategory] ?? '').trim(),
    competencyName: (r[mapping.competencyName] ?? '').trim(),
    competencyRating: r[mapping.competencyRating] ?? '',
    feedbackComment: (r[mapping.feedbackComment] ?? '').trim(),
    feedbackDate: (r[mapping.feedbackDate] ?? '').trim(),
    experienceYears: r[mapping.experienceYears] ?? '4',
    annualCtcInr: r[mapping.annualCtcInr] ?? '1500000',
    developmentPriority: (r[mapping.developmentPriority] ?? 'Medium').trim() || 'Medium',
    workLocation: (r[mapping.workLocation] ?? 'Unspecified').trim() || 'Unspecified',
  }));
}

function normalizeReviewerType(raw: string): ReviewerType | null {
  const val = raw.trim().toLowerCase();
  if (val === 'self') return 'Self';
  if (val === 'peer') return 'Peer';
  if (val === 'manager' || val === 'reporting manager') return 'Manager';
  if (val === 'direct report' || val === 'direct-report' || val === 'subordinate') {
    return 'Direct Report';
  }
  return null;
}

function inferCompetencyCategory(rawCat: string, compName: string): CompetencyCategory {
  const c = rawCat.trim().toLowerCase();
  if (c === 'leadership') return 'Leadership';
  if (c === 'execution') return 'Execution';
  if (c === 'collaboration') return 'Collaboration';

  const n = compName.toLowerCase();
  if (n.includes('leader') || n.includes('strategic') || n.includes('coach')) return 'Leadership';
  if (n.includes('collab') || n.includes('stakeholder') || n.includes('conflict') || n.includes('team')) {
    return 'Collaboration';
  }
  return 'Execution';
}

export function validateAndCleanDataset(rawRows: RawFeedbackRow[]): {
  validRecords: FeedbackRecord[];
  qualityReport: DataQualityReport;
} {
  const totalRecords = rawRows.length;
  const rejectedRecords: RejectedRecord[] = [];
  const validRecords: FeedbackRecord[] = [];
  const cleaningLog: CleaningLogEntry[] = [];
  const warnings: string[] = [];

  if (totalRecords === 0) {
    return {
      validRecords: [],
      qualityReport: {
        totalRecords: 0,
        validRecords: 0,
        rejectedRecordsCount: 0,
        missingDataPct: 0,
        duplicatePct: 0,
        commentCompletenessPct: 0,
        coverageAdequacyPct: 0,
        qualityScore: 0,
        scoreBreakdown: [],
        warnings: ['No records found in dataset. Load the synthetic dataset or upload a valid CSV file.'],
        cleaningLog: [],
        rejectedRecords: [],
        isSufficientForStrongConclusions: false,
      },
    };
  }

  // Track canonical employee names by Employee ID
  const empNameRegistry = new Map<string, string>();
  let inconsistentNameCount = 0;
  let missingValuesCount = 0;
  let duplicateCount = 0;
  let invalidRatingCount = 0;
  let missingReviewerTypeCount = 0;
  let missingCommentCount = 0;
  let invalidDateCount = 0;

  const seenCompositeKeys = new Set<string>();

  for (const row of rawRows) {
    const reasons: string[] = [];
    const empId = String(row.employeeId ?? '').trim();
    let empName = String(row.employeeName ?? '').trim();
    const dept = String(row.department ?? '').trim();
    const revId = String(row.reviewerId ?? '').trim();
    const revTypeNorm = normalizeReviewerType(String(row.reviewerType ?? ''));
    const period = String(row.appraisalPeriod ?? '').trim();
    const compName = String(row.competencyName ?? '').trim();

    if (!empId) {
      reasons.push('Missing Employee ID');
      missingValuesCount++;
    }
    if (!empName) {
      reasons.push('Missing Employee Name');
      missingValuesCount++;
    }
    if (!dept) {
      reasons.push('Missing Department');
      missingValuesCount++;
    }
    if (!revId) {
      reasons.push('Missing Reviewer ID');
      missingValuesCount++;
    }
    if (!revTypeNorm) {
      reasons.push(`Invalid or missing Reviewer Type ("${row.reviewerType}")`);
      missingReviewerTypeCount++;
    }
    if (!period) {
      reasons.push('Missing Appraisal Period');
      missingValuesCount++;
    }
    if (!compName) {
      reasons.push('Missing Competency Name');
      missingValuesCount++;
    }

    const numericRating = Number(row.competencyRating);
    if (
      row.competencyRating === '' ||
      row.competencyRating === null ||
      Number.isNaN(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      reasons.push(`Invalid Competency Rating ("${row.competencyRating}") — must be 1 to 5`);
      invalidRatingCount++;
    }

    // Check duplicate composite key
    const compositeKey = `${empId}|${revId}|${revTypeNorm ?? row.reviewerType}|${period}|${compName}`.toLowerCase();
    if (empId && revId && period && compName && seenCompositeKeys.has(compositeKey)) {
      reasons.push('Duplicate feedback record (same employee, reviewer, period, and competency)');
      duplicateCount++;
    }

    if (reasons.length > 0) {
      rejectedRecords.push({
        rowIndex: row.rowIndex,
        employeeId: empId || 'MISSING',
        employeeName: empName || 'MISSING',
        reviewerId: revId || 'MISSING',
        competencyName: compName || 'MISSING',
        rawRating: String(row.competencyRating ?? ''),
        reasons,
        rawRow: row,
      });
      continue;
    }

    seenCompositeKeys.add(compositeKey);

    // Check inconsistent Employee Name for existing ID (transparently normalize rather than silently ignoring)
    const registeredName = empNameRegistry.get(empId);
    if (!registeredName) {
      empNameRegistry.set(empId, empName);
    } else if (registeredName !== empName) {
      inconsistentNameCount++;
      empName = registeredName; // Harmonize to canonical name and record in cleaning log
    }

    const comment = String(row.feedbackComment ?? '').trim();
    const hasMissingComment = comment.length === 0;
    if (hasMissingComment) missingCommentCount++;

    let feedbackDate = String(row.feedbackDate ?? '').trim();
    if (!feedbackDate || Number.isNaN(Date.parse(feedbackDate))) {
      invalidDateCount++;
      feedbackDate = '2026-03-01';
    }

    const expRaw = Number(row.experienceYears);
    const experienceYears = Number.isNaN(expRaw) || expRaw < 0 ? 4 : expRaw;

    const ctcRaw = Number(row.annualCtcInr);
    const annualCtcInr = Number.isNaN(ctcRaw) || ctcRaw <= 0 ? 1500000 : ctcRaw;

    const prioRaw = String(row.developmentPriority ?? '').trim().toLowerCase();
    const developmentPriority: 'High' | 'Medium' | 'Low' =
      prioRaw === 'high' ? 'High' : prioRaw === 'low' ? 'Low' : 'Medium';

    validRecords.push({
      id: `REC-${row.rowIndex}-${empId}-${revId}`,
      rowIndex: row.rowIndex,
      employeeId: empId,
      employeeName: empName,
      department: dept,
      designation: String(row.designation ?? 'Specialist').trim() || 'Specialist',
      reviewerId: revId,
      reviewerType: revTypeNorm!,
      appraisalPeriod: period,
      competencyCategory: inferCompetencyCategory(String(row.competencyCategory ?? ''), compName),
      competencyName: compName,
      competencyRating: Math.round(numericRating * 10) / 10,
      feedbackComment: comment,
      feedbackDate,
      experienceYears,
      annualCtcInr,
      developmentPriority,
      workLocation: String(row.workLocation ?? 'Unspecified').trim() || 'Unspecified',
      hasMissingComment,
    });
  }

  // Build transparent cleaning log
  if (duplicateCount > 0) {
    cleaningLog.push({
      rule: 'Duplicate Record Detection',
      affectedCount: duplicateCount,
      actionTaken: `Quarantined ${duplicateCount} duplicate feedback row(s) to Rejected Records so reviewer averages are not double-counted.`,
      severity: 'warning',
    });
  }
  if (invalidRatingCount > 0) {
    cleaningLog.push({
      rule: 'Competency Rating Range Check (1–5)',
      affectedCount: invalidRatingCount,
      actionTaken: `Rejected ${invalidRatingCount} row(s) with non-numeric or out-of-bounds ratings.`,
      severity: 'critical',
    });
  }
  if (missingReviewerTypeCount > 0) {
    cleaningLog.push({
      rule: 'Reviewer Type Validation',
      affectedCount: missingReviewerTypeCount,
      actionTaken: `Rejected ${missingReviewerTypeCount} row(s) missing a valid Self / Peer / Manager / Direct Report classification.`,
      severity: 'critical',
    });
  }
  if (inconsistentNameCount > 0) {
    cleaningLog.push({
      rule: 'Employee Identifier Harmonization',
      affectedCount: inconsistentNameCount,
      actionTaken: `Detected ${inconsistentNameCount} name spelling mismatch(es) for an existing Employee ID and harmonized to canonical name.`,
      severity: 'info',
    });
  }
  if (missingCommentCount > 0) {
    cleaningLog.push({
      rule: 'Feedback Comment Completeness Check',
      affectedCount: missingCommentCount,
      actionTaken: `Preserved ${missingCommentCount} valid numerical rating(s) with blank comments; flagged them as missing textual evidence in the Evidence Engine.`,
      severity: 'warning',
    });
  }
  if (invalidDateCount > 0) {
    cleaningLog.push({
      rule: 'Feedback Date Format Check',
      affectedCount: invalidDateCount,
      actionTaken: `Assigned fallback appraisal cycle date (2026-03-01) to ${invalidDateCount} row(s) with missing or unparseable dates.`,
      severity: 'info',
    });
  }

  // Coverage adequacy check across employees
  const empExternalReviewers = new Map<string, Set<string>>();
  for (const r of validRecords) {
    if (r.reviewerType !== 'Self') {
      if (!empExternalReviewers.has(r.employeeId)) {
        empExternalReviewers.set(r.employeeId, new Set());
      }
      empExternalReviewers.get(r.employeeId)!.add(r.reviewerId);
    }
  }
  const lowCoverageEmployees: string[] = [];
  let adequateEmployees = 0;
  empExternalReviewers.forEach((revSet, empId) => {
    if (revSet.size >= 3) {
      adequateEmployees++;
    } else {
      lowCoverageEmployees.push(`${empId} (${revSet.size} external reviewers)`);
    }
  });

  const totalEmps = Math.max(1, empExternalReviewers.size);
  const coverageAdequacyPct = Math.round((adequateEmployees / totalEmps) * 1000) / 10;

  const validRatio = validRecords.length / totalRecords;
  const duplicatePct = Math.round((duplicateCount / totalRecords) * 1000) / 10;
  const missingDataPct =
    Math.round(((missingValuesCount + invalidRatingCount + missingReviewerTypeCount) / totalRecords) * 1000) / 10;
  const commentCompletenessPct =
    validRecords.length > 0
      ? Math.round(((validRecords.length - missingCommentCount) / validRecords.length) * 1000) / 10
      : 0;

  // Transparent 0-100 Quality Score formula
  // 40% Record Validity + 25% Comment Completeness + 20% Duplicate-Free Integrity + 15% Coverage Adequacy
  const validityComponent = validRatio * 40;
  const commentComponent = (commentCompletenessPct / 100) * 25;
  const dupComponent = Math.max(0, 1 - duplicateCount / Math.max(1, totalRecords)) * 20;
  const coverageComponent = (coverageAdequacyPct / 100) * 15;
  const qualityScore = Math.round((validityComponent + commentComponent + dupComponent + coverageComponent) * 10) / 10;

  const scoreBreakdown = [
    {
      label: 'Schema & Rating Validity',
      weight: 40,
      score: Math.round(validityComponent * 10) / 10,
      detail: `${validRecords.length}/${totalRecords} records passed mandatory fields & 1–5 scale validation.`,
    },
    {
      label: 'Feedback Comment Completeness',
      weight: 25,
      score: Math.round(commentComponent * 10) / 10,
      detail: `${commentCompletenessPct}% of valid ratings include verbatim written feedback.`,
    },
    {
      label: 'Duplicate-Free Integrity',
      weight: 20,
      score: Math.round(dupComponent * 10) / 10,
      detail: `${duplicateCount} duplicate records detected and isolated.`,
    },
    {
      label: '360° External Reviewer Coverage',
      weight: 15,
      score: Math.round(coverageComponent * 10) / 10,
      detail: `${adequateEmployees}/${totalEmps} employees have >= 3 independent external reviewers.`,
    },
  ];

  if (lowCoverageEmployees.length > 0) {
    warnings.push(
      `Insufficient 360° external reviewer coverage (<3 reviewers) detected for: ${lowCoverageEmployees.join(', ')}. Strong appraisal conclusions are restricted for those employees.`
    );
  }
  if (commentCompletenessPct < 80) {
    warnings.push(
      `Feedback comment completeness is ${commentCompletenessPct}%. Ratings without verbatim examples lower Evidence Strength to Moderate or Weak.`
    );
  }
  if (rejectedRecords.length > 0) {
    warnings.push(
      `${rejectedRecords.length} record(s) failed validation and were excluded from analytics. Inspect or download the Rejected Records log for auditability.`
    );
  }

  return {
    validRecords,
    qualityReport: {
      totalRecords,
      validRecords: validRecords.length,
      rejectedRecordsCount: rejectedRecords.length,
      missingDataPct,
      duplicatePct,
      commentCompletenessPct,
      coverageAdequacyPct,
      qualityScore,
      scoreBreakdown,
      warnings,
      cleaningLog,
      rejectedRecords,
      isSufficientForStrongConclusions: qualityScore >= 70 && validRecords.length >= 5,
    },
  };
}
