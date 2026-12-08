export type ReviewerType = 'Self' | 'Peer' | 'Manager' | 'Direct Report';

export type CompetencyCategory = 'Leadership' | 'Execution' | 'Collaboration';

export type EvidenceStrength =
  | 'Strong Evidence'
  | 'Moderate Evidence'
  | 'Weak Evidence'
  | 'Insufficient Evidence';

export type HumanVerificationStatus =
  | 'Pending'
  | 'Accepted'
  | 'Edited'
  | 'Rejected'
  | 'Needs Discussion';

export type ApprovalStatus =
  | 'Draft'
  | 'Pending Verification'
  | 'Approved'
  | 'Rejected'
  | 'Requires Further Review';

export type IdpStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Delayed';

export type LearningCategory =
  | '70% Experiential'
  | '20% Social'
  | '10% Formal';

export type MilestonePhase = 'Days 1-30: Foundation' | 'Days 31-60: Application' | 'Days 61-90: Evaluation';

export interface RawFeedbackRow {
  rowIndex: number;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  reviewerId: string;
  reviewerType: string;
  appraisalPeriod: string;
  competencyCategory: string;
  competencyName: string;
  competencyRating: string | number;
  feedbackComment: string;
  feedbackDate: string;
  experienceYears: string | number;
  annualCtcInr: string | number;
  developmentPriority: string;
  workLocation?: string;
}

export interface FeedbackRecord {
  id: string;
  rowIndex: number;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  reviewerId: string;
  reviewerType: ReviewerType;
  appraisalPeriod: string;
  competencyCategory: CompetencyCategory;
  competencyName: string;
  competencyRating: number;
  feedbackComment: string;
  feedbackDate: string;
  experienceYears: number;
  annualCtcInr: number;
  developmentPriority: 'High' | 'Medium' | 'Low';
  workLocation: string;
  hasMissingComment: boolean;
}

export interface RejectedRecord {
  rowIndex: number;
  employeeId: string;
  employeeName: string;
  reviewerId: string;
  competencyName: string;
  rawRating: string;
  reasons: string[];
  rawRow: RawFeedbackRow;
}

export interface CleaningLogEntry {
  rule: string;
  affectedCount: number;
  actionTaken: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface DataQualityReport {
  totalRecords: number;
  validRecords: number;
  rejectedRecordsCount: number;
  missingDataPct: number;
  duplicatePct: number;
  commentCompletenessPct: number;
  coverageAdequacyPct: number;
  qualityScore: number;
  scoreBreakdown: {
    label: string;
    weight: number;
    score: number;
    detail: string;
  }[];
  warnings: string[];
  cleaningLog: CleaningLogEntry[];
  rejectedRecords: RejectedRecord[];
  isSufficientForStrongConclusions: boolean;
}

export interface CompetencyGapMetrics {
  competencyName: string;
  competencyCategory: CompetencyCategory;
  selfAvg: number | null;
  peerAvg: number | null;
  managerAvg: number | null;
  directReportAvg: number | null;
  externalAvg: number | null;
  overallScore: number;
  selfVsPeerGap: number | null;
  selfVsManagerGap: number | null;
  selfVsExternalGap: number | null;
  peerVsManagerGap: number | null;
  reviewerAgreement: number; // 0 to 100%
  ratingSpread: number;
  responseCount: number;
  externalResponseCount: number;
  commentCount: number;
  coveragePct: number;
  classification: 'Blind Spot' | 'Hidden Strength' | 'Consistent Strength' | 'Development Opportunity' | 'Rating Disagreement' | 'Aligned';
  priorityTier: 'Critical' | 'Moderate' | 'Strength';
  evidenceStrength: EvidenceStrength;
  confidencePct: number;
}

export interface VerbatimEvidenceItem {
  recordId: string;
  reviewerId: string;
  reviewerType: ReviewerType;
  competencyName: string;
  appraisalPeriod: string;
  feedbackDate: string;
  rating: number;
  comment: string;
  sentiment: 'Positive' | 'Constructive' | 'Neutral' | 'Missing';
}

export interface ContradictoryEvidenceItem {
  description: string;
  alternativeInterpretation: string;
  records: VerbatimEvidenceItem[];
}

export interface EvidenceObservation {
  id: string;
  employeeId: string;
  employeeName: string;
  competencyName: string;
  competencyCategory: CompetencyCategory;
  observationType: 'Strength' | 'Development Opportunity' | 'Rating Disagreement' | 'Blind Spot' | 'Hidden Strength';
  aiObservation: string;
  numericalEvidence: {
    selfRating: number | null;
    peerAvg: number | null;
    managerRating: number | null;
    directReportAvg: number | null;
    externalAvg: number | null;
    selfToExternalGap: number | null;
    supportingResponses: number;
    externalResponses: number;
    reviewerAgreementPct: number;
  };
  verbatimEvidence: VerbatimEvidenceItem[];
  evidenceStrength: EvidenceStrength;
  evidenceStrengthReason: string;
  contradictoryEvidence: ContradictoryEvidenceItem | null;
  confidencePct: number;
  limitations: string[];
  xaiExplanation: {
    whyGenerated: string;
    influencingRatings: string;
    supportingCommentCount: number;
    contradictionStatus: string;
    additionalInfoRequired: string;
  };
  isSupported: boolean;
  humanVerification: {
    status: HumanVerificationStatus;
    editedObservation?: string;
    managerNotes: string;
    checklist: {
      reviewedPeerComments: boolean;
      reviewedManagerObservations: boolean;
      checkedFullPeriod: boolean;
      discussedWithEmployee: boolean;
    };
  };
}

export interface CompetencyTrend {
  competencyName: string;
  previousPeriod: string;
  currentPeriod: string;
  previousScore: number;
  currentScore: number;
  delta: number;
  status: 'Improving' | 'Declining' | 'Stable';
  suddenChange: boolean;
}

export interface EmployeeTrendAnalysis {
  hasHistoricalData: boolean;
  periodsAvailable: string[];
  previousPeriodOverall: number | null;
  currentPeriodOverall: number | null;
  overallDelta: number | null;
  competencyTrends: CompetencyTrend[];
  message: string;
}

export interface ReviewerReliabilityMetric {
  reviewerId: string;
  reviewerType: ReviewerType;
  responsesSubmitted: number;
  avgRatingGiven: number;
  ratingStdDev: number;
  missingComments: number;
  extremeRatingsCount: number;
  patternIndicator: 'Balanced Spread' | 'Potential Leniency Pattern (Review)' | 'Potential Severity Pattern (Review)' | 'Low Variance Pattern (Review)';
  note: string;
}

export interface DepartmentCalibrationMetric {
  department: string;
  employeeCount: number;
  recordCount: number;
  avgExternalRating: number;
  avgSelfRating: number;
  ratingStdDev: number;
  calibrationSignal: 'Aligned with Org Mean' | 'Above Org Mean (+0.35)' | 'Below Org Mean (-0.35)';
}

export interface FairnessAggregateGroup {
  dimension: 'Tenure Band' | 'Work Location';
  groupLabel: string;
  employeeCount: number;
  avgExternalRating: number | null;
  avgSelfRating: number | null;
  suppressedForPrivacy: boolean;
}

export interface AnalyticalPerformanceSummary {
  employeeId: string;
  modeLabel: string;
  overallOverview: string;
  keyStrengths: string[];
  developmentOpportunities: string[];
  selfVsExternalNarrative: string;
  feedbackThemes: { theme: string; mentions: number; exampleQuote: string }[];
  evidenceSupportedObservations: string[];
  clarificationAreas: string[];
  suggestedNextSteps: string[];
}

export interface BiasAuditItem {
  id: string;
  checkName:
    | 'Recency Bias'
    | 'Halo Effect'
    | 'Horn Effect'
    | 'Subjective Personality Labels'
    | 'Confirmation Bias'
    | 'Unsupported Claims'
    | 'Reviewer Imbalance'
    | 'Missing Context';
  statementEvaluated: string;
  potentialIssue: string;
  supportingEvidence: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  recommendedCorrection: string;
  humanStatus: 'Pending' | 'Accept' | 'Reject' | 'Edit' | 'Needs Review';
  reviewerNote: string;
}

export interface IdpItem {
  id: string;
  employeeId: string;
  competency: string;
  identifiedGap: string;
  supportingEvidenceRef: string;
  developmentObjective: string;
  recommendedAction: string;
  learningCategory: LearningCategory;
  milestonePhase: MilestonePhase;
  responsiblePerson: string;
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate: string;
  successMeasurement: string;
  expectedOutcome: string;
  status: IdpStatus;
  progressPct: number;
  plannedProgressPct: number;
  reviewComments: string;
  isProvisional: boolean;
}

export interface ManagerApprovalRecord {
  employeeId: string;
  managerName: string;
  appraisalDecision: string;
  managerComments: string;
  approvalStatus: ApprovalStatus;
  reviewDate: string;
  verificationChecklist: {
    dataQualityVerified: boolean;
    ratingCalculationsVerified: boolean;
    supportingFeedbackReviewed: boolean;
    contradictoryEvidenceExamined: boolean;
    evidenceStrengthChecked: boolean;
    observationsApproved: boolean;
    biasScreeningCompleted: boolean;
    idpReviewed: boolean;
  };
}

export interface EmployeeAnalysis {
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  experienceYears: number;
  annualCtcInr: number;
  workLocation: string;
  developmentPriority: 'High' | 'Medium' | 'Low';
  overallExternalScore: number;
  overallSelfScore: number | null;
  overallGap: number | null;
  feedbackCoveragePct: number;
  totalFeedbackCount: number;
  competencyMetrics: CompetencyGapMetrics[];
  trendAnalysis: EmployeeTrendAnalysis;
  observations: EvidenceObservation[];
  analyticalSummary: AnalyticalPerformanceSummary;
  biasAudit: BiasAuditItem[];
  records: FeedbackRecord[];
}

export interface FilterState {
  employeeId: string;
  department: string;
  designation: string;
  competency: string;
  reviewerType: string;
  appraisalPeriod: string;
}

export interface ColumnMapping {
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  reviewerId: string;
  reviewerType: string;
  appraisalPeriod: string;
  competencyCategory: string;
  competencyName: string;
  competencyRating: string;
  feedbackComment: string;
  feedbackDate: string;
  experienceYears: string;
  annualCtcInr: string;
  developmentPriority: string;
  workLocation: string;
}
