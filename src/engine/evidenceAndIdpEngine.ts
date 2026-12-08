import {
  AnalyticalPerformanceSummary,
  BiasAuditItem,
  CompetencyGapMetrics,
  ContradictoryEvidenceItem,
  DataQualityReport,
  EmployeeAnalysis,
  EvidenceObservation,
  FeedbackRecord,
  IdpItem,
  VerbatimEvidenceItem,
} from '../types/hr';
import {
  analyzePerformanceTrends,
  calculateCompetencyGapMetrics,
  mean,
  round2,
  stdDev,
} from './analyticsEngine';

const PROHIBITED_PERSONALITY_TERMS = [
  'lazy',
  'arrogant',
  'weak personality',
  'not leadership material',
  'bad attitude',
  'toxic',
  'incompetent',
  'selfish',
];

function classifyCommentSentiment(comment: string, rating: number): VerbatimEvidenceItem['sentiment'] {
  if (!comment || comment.trim().length === 0) return 'Missing';
  const lower = comment.toLowerCase();
  const constructiveKeywords = [
    'needs to',
    'uneven',
    'slipped',
    'missed',
    'terse',
    'late',
    'could involve',
    'without sufficient',
    'unable to assess',
    'slowed',
    'sharper',
  ];
  const positiveKeywords = [
    'delivered',
    'ahead of',
    'automated',
    'facilitated',
    'solicits',
    'mentored',
    'stepped in',
    'calmly',
    'transparently',
    'proactively',
    'translated',
    'zero post-release',
  ];

  if (constructiveKeywords.some((k) => lower.includes(k)) || rating <= 2) return 'Constructive';
  if (positiveKeywords.some((k) => lower.includes(k)) || rating >= 4) return 'Positive';
  return 'Neutral';
}

export function extractEvidenceObservations(
  employeeId: string,
  employeeName: string,
  empRecords: FeedbackRecord[],
  compMetrics: CompetencyGapMetrics[],
  qualityReport: DataQualityReport
): EvidenceObservation[] {
  return compMetrics.map((m) => {
    const compRecords = empRecords.filter((r) => r.competencyName === m.competencyName);
    const verbatimEvidence: VerbatimEvidenceItem[] = compRecords.map((r) => ({
      recordId: r.id,
      reviewerId: r.reviewerId,
      reviewerType: r.reviewerType,
      competencyName: r.competencyName,
      appraisalPeriod: r.appraisalPeriod,
      feedbackDate: r.feedbackDate,
      rating: r.competencyRating,
      comment: r.feedbackComment,
      sentiment: classifyCommentSentiment(r.feedbackComment, r.competencyRating),
    }));

    const externalVerbatim = verbatimEvidence.filter((v) => v.reviewerType !== 'Self');
    const externalWithComments = externalVerbatim.filter((v) => v.sentiment !== 'Missing');

    // Determine observation type & non-judgmental analytical framing
    let observationType: EvidenceObservation['observationType'] = 'Strength';
    let aiObservation = '';

    if (m.classification === 'Blind Spot') {
      observationType = 'Blind Spot';
      aiObservation = `There may be a perception gap between ${employeeName}'s self-assessment (${m.selfAvg}/5) and external colleague ratings (${m.externalAvg}/5) in ${m.competencyName}. Rather than concluding poor capability, this ${m.selfVsExternalGap}-point difference indicates a need to align expectations and observable examples.`;
    } else if (m.classification === 'Hidden Strength') {
      observationType = 'Hidden Strength';
      aiObservation = `External reviewers rated ${employeeName} higher (${m.externalAvg}/5) than self-assessment (${m.selfAvg}/5) in ${m.competencyName}, suggesting an under-recognized strength that may benefit from greater visibility and confidence.`;
    } else if (m.classification === 'Rating Disagreement') {
      observationType = 'Rating Disagreement';
      aiObservation = `Reviewer perspectives diverge noticeably on ${m.competencyName} (rating spread: ${m.ratingSpread} points, agreement: ${m.reviewerAgreement}%). Context-specific factors across stakeholder groups should be reviewed before drawing a single conclusion.`;
    } else if (m.classification === 'Development Opportunity') {
      observationType = 'Development Opportunity';
      aiObservation = `External ratings average ${m.externalAvg}/5 for ${m.competencyName} across ${m.externalResponseCount} external response(s), pointing to a targeted development opportunity grounded in workflow behaviors.`;
    } else if (m.classification === 'Consistent Strength') {
      observationType = 'Strength';
      aiObservation = `Across ${m.externalResponseCount} external responses, ${employeeName} demonstrates consistent strength in ${m.competencyName} (external avg ${m.externalAvg}/5, ${m.reviewerAgreement}% reviewer agreement).`;
    } else {
      observationType = m.overallScore >= 3.6 ? 'Strength' : 'Development Opportunity';
      aiObservation = `Ratings for ${m.competencyName} average ${m.overallScore}/5 with moderate alignment across sources; review supporting examples to confirm priority level.`;
    }

    // Detect contradictory evidence
    let contradictoryEvidence: ContradictoryEvidenceItem | null = null;
    const positiveExt = externalVerbatim.filter((v) => v.rating >= 4 || v.sentiment === 'Positive');
    const lowerExt = externalVerbatim.filter((v) => v.rating <= 3 || v.sentiment === 'Constructive');

    if (positiveExt.length > 0 && lowerExt.length > 0) {
      const spread = Math.max(...externalVerbatim.map((v) => v.rating)) - Math.min(...externalVerbatim.map((v) => v.rating));
      if (spread >= 1.5 || m.classification === 'Rating Disagreement') {
        contradictoryEvidence = {
          description: `${positiveExt.length} external response(s) scored >=4 while ${lowerExt.length} response(s) scored <=3 or raised constructive points.`,
          alternativeInterpretation:
            'Performance may vary by project context, stakeholder interface, or workload phase rather than representing a uniform competency trait.',
          records: [...positiveExt.slice(0, 2), ...lowerExt.slice(0, 2)],
        };
      }
    } else if (m.classification === 'Blind Spot' && externalWithComments.length === 0) {
      contradictoryEvidence = {
        description: `Self-rating is ${m.selfAvg}/5 with a descriptive self-example, whereas external ratings (${m.externalAvg}/5) lack written comments.`,
        alternativeInterpretation:
          'Lower numerical ratings without written commentary could reflect calibration differences or uncommunicated expectations rather than verified performance gaps.',
        records: verbatimEvidence.filter((v) => v.reviewerType === 'Self').slice(0, 1),
      };
    }

    // Limitations & reasons
    const limitations: string[] = [];
    if (m.externalResponseCount < 3) {
      limitations.push(`Only ${m.externalResponseCount} external rating(s) recorded; minimum 3 recommended for reliable triangulation.`);
    }
    if (externalWithComments.length === 0) {
      limitations.push('No external verbatim comments accompany the numerical ratings—cause of the score cannot be verified from text.');
    } else if (externalWithComments.length < externalVerbatim.length) {
      limitations.push(
        `${externalVerbatim.length - externalWithComments.length} of ${externalVerbatim.length} external rating(s) omitted written examples.`
      );
    }
    if (m.directReportAvg === null) {
      limitations.push('Direct Report perspective is absent for this competency.');
    }
    if (!qualityReport.isSufficientForStrongConclusions) {
      limitations.push('Overall dataset quality score is below 70; strong automated conclusions are restricted.');
    }

    // Downgrade strength if overall dataset quality is insufficient
    let effectiveStrength = m.evidenceStrength;
    if (!qualityReport.isSufficientForStrongConclusions && effectiveStrength === 'Strong Evidence') {
      effectiveStrength = 'Moderate Evidence';
    }

    const evidenceStrengthReason =
      effectiveStrength === 'Strong Evidence'
        ? `${m.externalResponseCount} independent external ratings, ${externalWithComments.length} verbatim comments, and ${m.reviewerAgreement}% reviewer agreement.`
        : effectiveStrength === 'Moderate Evidence'
          ? `Measurable rating signal (${m.externalResponseCount} external responses, ${externalWithComments.length} external comments), though additional qualitative examples or broader rater agreement would strengthen verification.`
          : effectiveStrength === 'Weak Evidence'
            ? `Limited comment backing (${externalWithComments.length} external comments) or high variance (${m.reviewerAgreement}% agreement) makes this observation illustrative only.`
            : `Insufficient independent external ratings (${m.externalResponseCount}) or missing qualitative comments to support a verified conclusion.`;

    const isSupported =
      effectiveStrength !== 'Insufficient Evidence' &&
      (externalWithComments.length >= 1 || m.externalResponseCount >= 3);

    return {
      id: `OBS-${employeeId}-${m.competencyName.replace(/\s+/g, '-')}`,
      employeeId,
      employeeName,
      competencyName: m.competencyName,
      competencyCategory: m.competencyCategory,
      observationType,
      aiObservation,
      numericalEvidence: {
        selfRating: m.selfAvg,
        peerAvg: m.peerAvg,
        managerRating: m.managerAvg,
        directReportAvg: m.directReportAvg,
        externalAvg: m.externalAvg,
        selfToExternalGap: m.selfVsExternalGap,
        supportingResponses: m.responseCount,
        externalResponses: m.externalResponseCount,
        reviewerAgreementPct: m.reviewerAgreement,
      },
      verbatimEvidence,
      evidenceStrength: effectiveStrength,
      evidenceStrengthReason,
      contradictoryEvidence,
      confidencePct: m.confidencePct,
      limitations:
        limitations.length > 0
          ? limitations
          : ['No critical evidence gaps detected; verify alignment with full-period deliverables during manager review.'],
      xaiExplanation: {
        whyGenerated: `Triggered by ${m.classification} rule (External Avg: ${m.externalAvg ?? 'N/A'}, Self Avg: ${m.selfAvg ?? 'N/A'}, Spread: ${m.ratingSpread}).`,
        influencingRatings: `Self=${m.selfAvg ?? '—'}, Peer=${m.peerAvg ?? '—'}, Manager=${m.managerAvg ?? '—'}, Direct Report=${m.directReportAvg ?? '—'}`,
        supportingCommentCount: externalWithComments.length,
        contradictionStatus: contradictoryEvidence
          ? 'Divergent ratings or missing external commentary flagged for balanced review.'
          : 'No sharp internal contradiction detected across available sources.',
        additionalInfoRequired:
          externalWithComments.length === 0
            ? 'Collect specific behavioral examples from Peer and Manager reviewers.'
            : m.reviewerAgreement < 70
              ? 'Hold calibration discussion to clarify contextual differences across raters.'
              : 'Confirm consistency across full appraisal period milestones.',
      },
      isSupported,
      humanVerification: {
        status: 'Pending',
        managerNotes: '',
        checklist: {
          reviewedPeerComments: false,
          reviewedManagerObservations: false,
          checkedFullPeriod: false,
          discussedWithEmployee: false,
        },
      },
    };
  });
}

export function generateAnalyticalSummary(
  employeeId: string,
  employeeName: string,
  department: string,
  designation: string,
  compMetrics: CompetencyGapMetrics[],
  observations: EvidenceObservation[],
  empRecords: FeedbackRecord[]
): AnalyticalPerformanceSummary {
  const extScores = empRecords.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating);
  const selfScores = empRecords.filter((r) => r.reviewerType === 'Self').map((r) => r.competencyRating);
  const overallExt = extScores.length > 0 ? round2(mean(extScores)) : 0;
  const overallSelf = selfScores.length > 0 ? round2(mean(selfScores)) : null;

  const strengths = compMetrics
    .filter((m) => m.overallScore >= 4.0 || m.classification === 'Hidden Strength')
    .map((m) => `${m.competencyName} (${m.overallScore}/5 external avg, ${m.evidenceStrength})`);

  const devAreas = compMetrics
    .filter((m) => m.overallScore < 3.6 || m.classification === 'Blind Spot')
    .map((m) => `${m.competencyName} (${m.overallScore}/5 external avg, classification: ${m.classification})`);

  const gapText =
    overallSelf !== null
      ? overallSelf - overallExt >= 0.5
        ? `Self-ratings average ${overallSelf}/5 compared to ${overallExt}/5 from external reviewers (+${round2(overallSelf - overallExt)} gap), indicating areas where self-perception exceeds external observation.`
        : overallExt - overallSelf >= 0.5
          ? `External reviewers rated ${employeeName} higher (${overallExt}/5) than self-assessment (${overallSelf}/5), suggesting understated strengths.`
          : `Self-assessment (${overallSelf}/5) and external assessment (${overallExt}/5) are closely aligned within +/- 0.5 points.`
      : `Self-assessment records were not present in the current filter; external ratings average ${overallExt}/5.`;

  // Keyword-based theme extraction from actual comments
  const themeDefs: { theme: string; keywords: string[] }[] = [
    { theme: 'Delivery & Execution Reliability', keywords: ['delivered', 'sla', 'defects', 'sprint', 'milestone', 'tracker', 'turnaround'] },
    { theme: 'Stakeholder Alignment & Handoffs', keywords: ['stakeholder', 'cross-team', 'handoffs', 'sales', 'finance', 'discovery', 'alignment'] },
    { theme: 'Coaching & Delegation', keywords: ['coach', 'mentored', 'delegation', 'autonomy', 'junior', 'onboarding'] },
    { theme: 'Data & Analytical Framing', keywords: ['data', 'analytical', 'cohort', 'margin', 'reconciliation', 'mis', 'risk summaries'] },
  ];

  const externalComments = empRecords.filter((r) => r.reviewerType !== 'Self' && !r.hasMissingComment);
  const feedbackThemes = themeDefs
    .map((td) => {
      const matched = externalComments.filter((r) =>
        td.keywords.some((kw) => r.feedbackComment.toLowerCase().includes(kw))
      );
      return {
        theme: td.theme,
        mentions: matched.length,
        exampleQuote: matched[0]?.feedbackComment ?? '',
      };
    })
    .filter((t) => t.mentions > 0);

  const evidenceSupportedObservations = observations
    .filter((o) => o.isSupported)
    .map((o) => `[${o.evidenceStrength}] ${o.competencyName}: ${o.aiObservation}`);

  const clarificationAreas = observations
    .filter((o) => !o.isSupported || o.contradictoryEvidence !== null || o.evidenceStrength === 'Weak Evidence')
    .map(
      (o) =>
        `${o.competencyName}: ${
          o.contradictoryEvidence
            ? o.contradictoryEvidence.description
            : 'Requires additional written behavioral examples before finalizing.'
        }`
    );

  const suggestedNextSteps = [
    'Review each observation and verbatim quote in the 7-Stage Evidence Verification tab before confirming ratings.',
    clarificationAreas.length > 0
      ? `Hold a structured 1:1 calibration conversation regarding ${clarificationAreas.length} flagged clarification area(s).`
      : 'Confirm 90-day 70-20-10 development milestones aligned to top priority competencies.',
    'Complete the Manager Approval checklist to lock the final human-verified appraisal record.',
  ];

  // Safety check ensuring zero prohibited personality labels appear in generated text
  const sanitize = (txt: string): string => {
    let out = txt;
    for (const bad of PROHIBITED_PERSONALITY_TERMS) {
      const re = new RegExp(bad, 'gi');
      out = out.replace(re, 'observable workplace behavior');
    }
    return out;
  };

  return {
    employeeId,
    modeLabel: 'Rule-Based Analytical Synthesis (Local Statistical & Keyword Engine — No External LLM Connected)',
    overallOverview: sanitize(
      `${employeeName} (${designation}, ${department}) achieved an external 360° average of ${overallExt}/5 across ${extScores.length} external ratings. This synthesis strictly summarizes observed rating patterns and verbatim feedback without personality inference.`
    ),
    keyStrengths:
      strengths.length > 0
        ? strengths.map(sanitize)
        : ['No competency crossed the >= 4.0 strength threshold in the current filtered slice; review individual observations.'],
    developmentOpportunities:
      devAreas.length > 0
        ? devAreas.map(sanitize)
        : ['All evaluated competencies scored >= 3.6; focus on stretch growth and sustaining cross-functional impact.'],
    selfVsExternalNarrative: sanitize(gapText),
    feedbackThemes,
    evidenceSupportedObservations:
      evidenceSupportedObservations.length > 0
        ? evidenceSupportedObservations.map(sanitize)
        : ['No observations met minimum evidence thresholds; collect additional peer/manager comments.'],
    clarificationAreas:
      clarificationAreas.length > 0
        ? clarificationAreas.map(sanitize)
        : ['No major evidence contradictions or missing comment gaps flagged.'],
    suggestedNextSteps,
  };
}

export function auditAppraisalBias(
  employeeId: string,
  empRecords: FeedbackRecord[],
  compMetrics: CompetencyGapMetrics[],
  observations: EvidenceObservation[],
  summary: AnalyticalPerformanceSummary
): BiasAuditItem[] {
  const extRecords = empRecords.filter((r) => r.reviewerType !== 'Self');
  const dates = extRecords.map((r) => Date.parse(r.feedbackDate)).filter((d) => !Number.isNaN(d));
  const latestDate = dates.length > 0 ? Math.max(...dates) : 0;
  const recentWindowMs = 1000 * 60 * 60 * 24 * 21;
  const recentRecords = extRecords.filter((r) => Date.parse(r.feedbackDate) >= latestDate - recentWindowMs);
  const olderRecords = extRecords.filter((r) => Date.parse(r.feedbackDate) < latestDate - recentWindowMs);

  // 1. Recency Bias
  const recentMean = recentRecords.length > 0 ? mean(recentRecords.map((r) => r.competencyRating)) : 0;
  const olderMean = olderRecords.length > 0 ? mean(olderRecords.map((r) => r.competencyRating)) : recentMean;
  const recencyDiff = round2(Math.abs(recentMean - olderMean));
  const recencyRisk: BiasAuditItem['riskLevel'] =
    olderRecords.length === 0 ? 'Medium' : recencyDiff >= 0.7 ? 'High' : 'Low';

  // 2. Halo Effect
  const compAverages = compMetrics.map((m) => m.overallScore);
  const compSd = stdDev(compAverages);
  const highOverall = compAverages.length > 0 && mean(compAverages) >= 4.2 && compSd <= 0.25;
  const haloRisk: BiasAuditItem['riskLevel'] = highOverall ? 'Medium' : 'Low';

  // 3. Horn Effect
  const lowOverall = compAverages.length > 0 && mean(compAverages) <= 2.9 && compSd <= 0.35;
  const hornRisk: BiasAuditItem['riskLevel'] = lowOverall ? 'Medium' : 'Low';

  // 4. Subjective Personality Labels
  const allText = [summary.overallOverview, ...summary.keyStrengths, ...summary.developmentOpportunities].join(' ').toLowerCase();
  const foundLabels = PROHIBITED_PERSONALITY_TERMS.filter((t) => allText.includes(t));
  const labelRisk: BiasAuditItem['riskLevel'] = foundLabels.length > 0 ? 'High' : 'Low';

  // 5. Confirmation Bias
  const hasContradictions = observations.some((o) => o.contradictoryEvidence !== null);
  const confirmationRisk: BiasAuditItem['riskLevel'] = hasContradictions ? 'Medium' : 'Low';

  // 6. Unsupported Claims
  const unsupportedObs = observations.filter((o) => !o.isSupported);
  const unsupportedRisk: BiasAuditItem['riskLevel'] =
    unsupportedObs.length >= 2 ? 'High' : unsupportedObs.length === 1 ? 'Medium' : 'Low';

  // 7. Reviewer Imbalance
  const peerCount = extRecords.filter((r) => r.reviewerType === 'Peer').length;
  const mgrCount = extRecords.filter((r) => r.reviewerType === 'Manager').length;
  const drCount = extRecords.filter((r) => r.reviewerType === 'Direct Report').length;
  const imbalanceRisk: BiasAuditItem['riskLevel'] =
    mgrCount === 0 || peerCount === 0 ? 'High' : drCount === 0 ? 'Medium' : 'Low';

  // 8. Missing Context
  const missingCommentsCount = extRecords.filter((r) => r.hasMissingComment).length;
  const missingPct = extRecords.length > 0 ? Math.round((missingCommentsCount / extRecords.length) * 100) : 100;
  const missingRisk: BiasAuditItem['riskLevel'] =
    missingPct >= 40 ? 'High' : missingPct >= 15 ? 'Medium' : 'Low';

  return [
    {
      id: `BIAS-${employeeId}-recency`,
      checkName: 'Recency Bias',
      statementEvaluated: summary.overallOverview,
      potentialIssue:
        olderRecords.length === 0
          ? 'All feedback timestamps fall within a single 3-week window.'
          : recencyDiff >= 0.7
            ? `Recent feedback (${round2(recentMean)}/5) diverges by ${recencyDiff} pts from earlier feedback (${round2(olderMean)}/5).`
            : 'Recent and earlier cycle ratings remain consistent.',
      supportingEvidence: `${recentRecords.length} recent vs ${olderRecords.length} earlier external records.`,
      riskLevel: recencyRisk,
      recommendedCorrection: 'Verify deliverables across the entire appraisal period rather than weighting final-month events.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-halo`,
      checkName: 'Halo Effect',
      statementEvaluated: summary.keyStrengths.join('; '),
      potentialIssue: highOverall
        ? `Very low variance across distinct competencies (SD=${round2(compSd)}) with uniformly high scores.`
        : 'Competency scores show meaningful differentiation across Leadership, Execution, and Collaboration.',
      supportingEvidence: `Cross-competency standard deviation: ${round2(compSd)}.`,
      riskLevel: haloRisk,
      recommendedCorrection: 'Confirm each high-rated competency has distinct, role-specific behavioral examples.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-horn`,
      checkName: 'Horn Effect',
      statementEvaluated: summary.developmentOpportunities.join('; '),
      potentialIssue: lowOverall
        ? `Uniformly low ratings (SD=${round2(compSd)}) risk masking isolated competency strengths.`
        : 'No uniform downward spillover detected across competencies.',
      supportingEvidence: `Competency range: ${compAverages.length ? Math.min(...compAverages) : 0} to ${compAverages.length ? Math.max(...compAverages) : 0}.`,
      riskLevel: hornRisk,
      recommendedCorrection: 'Isolate specific underperforming workflows rather than generalizing across unrelated competencies.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-labels`,
      checkName: 'Subjective Personality Labels',
      statementEvaluated: 'All generated analytical summary narratives.',
      potentialIssue:
        foundLabels.length > 0
          ? `Detected prohibited personality terms: ${foundLabels.join(', ')}.`
          : 'Zero subjective personality labels detected; text stays anchored to observable behaviors.',
      supportingEvidence: 'Automated scan against restricted HR personality-judgment lexicon.',
      riskLevel: labelRisk,
      recommendedCorrection: 'Replace any trait attributions with observable work actions and measurable outcomes.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-confirmation`,
      checkName: 'Confirmation Bias',
      statementEvaluated: 'Evidence selection balance across positive and constructive quotes.',
      potentialIssue: hasContradictions
        ? 'Contradictory rater perspectives exist; ensure both supportive and critical viewpoints remain visible.'
        : 'Available evidence shows consistent directional alignment.',
      supportingEvidence: `${observations.filter((o) => o.contradictoryEvidence !== null).length} competency(ies) surfaced contradictory evidence.`,
      riskLevel: confirmationRisk,
      recommendedCorrection: 'Include contradictory comments explicitly in manager discussion notes before finalizing.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-unsupported`,
      checkName: 'Unsupported Claims',
      statementEvaluated: `${observations.length} generated competency observations.`,
      potentialIssue:
        unsupportedObs.length > 0
          ? `${unsupportedObs.length} observation(s) lack sufficient external ratings or verbatim evidence: ${unsupportedObs.map((o) => o.competencyName).join(', ')}.`
          : 'All observations link to verified numerical and verbatim evidence.',
      supportingEvidence: `${observations.length - unsupportedObs.length}/${observations.length} observations meet support threshold.`,
      riskLevel: unsupportedRisk,
      recommendedCorrection: 'Exclude unsupported observations from final appraisal conclusions until evidence is gathered.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-imbalance`,
      checkName: 'Reviewer Imbalance',
      statementEvaluated: '360° rater group representation.',
      potentialIssue:
        imbalanceRisk === 'High'
          ? 'Missing core reviewer perspective (Peer or Manager absent).'
          : imbalanceRisk === 'Medium'
            ? 'Direct Report perspective absent; upward feedback is unavailable.'
            : 'Balanced representation across Peer, Manager, and Direct Report sources.',
      supportingEvidence: `Peer=${peerCount}, Manager=${mgrCount}, Direct Report=${drCount} records.`,
      riskLevel: imbalanceRisk,
      recommendedCorrection: 'Weight conclusions cautiously when a stakeholder perspective is underrepresented.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
    {
      id: `BIAS-${employeeId}-context`,
      checkName: 'Missing Context',
      statementEvaluated: 'Qualitative feedback completeness across external reviews.',
      potentialIssue:
        missingCommentsCount > 0
          ? `${missingCommentsCount} of ${extRecords.length} external ratings (${missingPct}%) omit written comments.`
          : '100% of external ratings include written context.',
      supportingEvidence: `${extRecords.length - missingCommentsCount}/${extRecords.length} external comments present.`,
      riskLevel: missingRisk,
      recommendedCorrection: 'Request concrete project examples for blank-comment ratings during calibration.',
      humanStatus: 'Pending',
      reviewerNote: '',
    },
  ];
}

export function generateIdpForEmployee(
  employeeId: string,
  employeeName: string,
  compMetrics: CompetencyGapMetrics[],
  observations: EvidenceObservation[]
): IdpItem[] {
  // Prioritize lowest-scoring or Blind Spot competencies (top 3 priorities)
  const prioritized = [...compMetrics]
    .sort((a, b) => {
      const aScore = a.classification === 'Blind Spot' ? a.overallScore - 0.6 : a.overallScore;
      const bScore = b.classification === 'Blind Spot' ? b.overallScore - 0.6 : b.overallScore;
      return aScore - bScore;
    })
    .slice(0, 3);

  const items: IdpItem[] = [];
  const baseStart = '2026-04-01';

  prioritized.forEach((m, idx) => {
    const obs = observations.find((o) => o.competencyName === m.competencyName);
    const isProvisional =
      m.evidenceStrength === 'Weak Evidence' || m.evidenceStrength === 'Insufficient Evidence';
    const gapDesc =
      m.classification === 'Blind Spot'
        ? `Self-to-External perception gap of +${m.selfVsExternalGap} pts (Ext: ${m.externalAvg}/5)`
        : `External competency average ${m.overallScore}/5 (${m.priorityTier} priority)`;

    // 70% Experiential (Days 31-60 Application)
    items.push({
      id: `IDP-${employeeId}-${idx + 1}-70`,
      employeeId,
      competency: m.competencyName,
      identifiedGap: gapDesc,
      supportingEvidenceRef: `${obs?.id ?? 'N/A'} (${m.evidenceStrength})`,
      developmentObjective: `Demonstrate measurable improvement in ${m.competencyName} on a live cross-functional deliverable.`,
      recommendedAction:
        m.competencyCategory === 'Leadership'
          ? 'Own weekly sprint trade-off decisions with documented delegation matrix and stakeholder sign-off.'
          : m.competencyCategory === 'Execution'
            ? 'Lead end-to-end delivery of a priority initiative using risk pre-mortems and milestone buffer tracking.'
            : 'Facilitate bi-weekly alignment workshops with upstream/downstream partner teams prior to scope freeze.',
      learningCategory: '70% Experiential',
      milestonePhase: 'Days 31-60: Application',
      responsiblePerson: `${employeeName} & Reporting Manager`,
      startDate: '2026-05-01',
      targetCompletionDate: '2026-05-30',
      actualCompletionDate: '',
      successMeasurement: 'Zero missed handoff milestones and >= 4.0 pulse feedback from 2 project peers.',
      expectedOutcome: 'Consistent observable execution documented in project retrospectives.',
      status: idx === 0 ? 'In Progress' : 'Not Started',
      progressPct: idx === 0 ? 35 : 0,
      plannedProgressPct: 50,
      reviewComments: isProvisional
        ? 'Provisional item: collect additional peer examples before locking final target.'
        : 'Aligned with H2 appraisal calibration.',
      isProvisional,
    });

    // 20% Social (Days 1-30 Foundation)
    items.push({
      id: `IDP-${employeeId}-${idx + 1}-20`,
      employeeId,
      competency: m.competencyName,
      identifiedGap: gapDesc,
      supportingEvidenceRef: `${obs?.id ?? 'N/A'} (${m.evidenceStrength})`,
      developmentObjective: `Establish structured feedback loop and peer shadowing for ${m.competencyName}.`,
      recommendedAction:
        'Pair with a senior mentor for bi-weekly 30-minute calibration coaching and structured debriefs after key meetings.',
      learningCategory: '20% Social',
      milestonePhase: 'Days 1-30: Foundation',
      responsiblePerson: 'Mentor / HR Business Partner',
      startDate: baseStart,
      targetCompletionDate: '2026-04-30',
      actualCompletionDate: idx === 0 ? '2026-04-28' : '',
      successMeasurement: 'Complete 2 mentor shadowing sessions and log 3 behavioral calibration notes.',
      expectedOutcome: 'Clearer self-awareness of stakeholder expectations and blind spots.',
      status: idx === 0 ? 'Completed' : 'In Progress',
      progressPct: idx === 0 ? 100 : 40,
      plannedProgressPct: 100,
      reviewComments: idx === 0 ? 'Initial calibration debrief completed.' : 'Mentor pairing scheduled.',
      isProvisional,
    });

    // 10% Formal (Days 61-90 Evaluation)
    items.push({
      id: `IDP-${employeeId}-${idx + 1}-10`,
      employeeId,
      competency: m.competencyName,
      identifiedGap: gapDesc,
      supportingEvidenceRef: `${obs?.id ?? 'N/A'} (${m.evidenceStrength})`,
      developmentObjective: `Consolidate frameworks and validate sustained growth in ${m.competencyName}.`,
      recommendedAction:
        'Complete targeted workshop module and present 90-day impact evidence portfolio at mid-cycle review.',
      learningCategory: '10% Formal',
      milestonePhase: 'Days 61-90: Evaluation',
      responsiblePerson: `${employeeName} & L&D Lead`,
      startDate: '2026-06-01',
      targetCompletionDate: '2026-06-30',
      actualCompletionDate: '',
      successMeasurement: 'Workshop completion plus >= +0.5 pt improvement in 90-day mini-360 pulse.',
      expectedOutcome: 'Verified competency uplift ready for next appraisal cycle.',
      status: 'Not Started',
      progressPct: 0,
      plannedProgressPct: 20,
      reviewComments: '',
      isProvisional,
    });
  });

  return items;
}

export function buildAllEmployeeAnalyses(
  validRecords: FeedbackRecord[],
  qualityReport: DataQualityReport
): EmployeeAnalysis[] {
  const byEmp = new Map<string, FeedbackRecord[]>();
  for (const r of validRecords) {
    if (!byEmp.has(r.employeeId)) byEmp.set(r.employeeId, []);
    byEmp.get(r.employeeId)!.push(r);
  }

  const analyses: EmployeeAnalysis[] = [];

  byEmp.forEach((empRecords, employeeId) => {
    const first = empRecords[0];
    const compMetrics = calculateCompetencyGapMetrics(empRecords);
    const ext = empRecords.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating);
    const self = empRecords.filter((r) => r.reviewerType === 'Self').map((r) => r.competencyRating);

    const overallExternalScore = ext.length > 0 ? round2(mean(ext)) : 0;
    const overallSelfScore = self.length > 0 ? round2(mean(self)) : null;
    const overallGap = overallSelfScore !== null ? round2(overallSelfScore - overallExternalScore) : null;

    const sources = new Set(empRecords.map((r) => r.reviewerType));
    const feedbackCoveragePct = Math.round((sources.size / 4) * 100);

    const trendAnalysis = analyzePerformanceTrends(empRecords);
    const observations = extractEvidenceObservations(
      employeeId,
      first.employeeName,
      empRecords,
      compMetrics,
      qualityReport
    );
    const analyticalSummary = generateAnalyticalSummary(
      employeeId,
      first.employeeName,
      first.department,
      first.designation,
      compMetrics,
      observations,
      empRecords
    );
    const biasAudit = auditAppraisalBias(
      employeeId,
      empRecords,
      compMetrics,
      observations,
      analyticalSummary
    );

    analyses.push({
      employeeId,
      employeeName: first.employeeName,
      department: first.department,
      designation: first.designation,
      experienceYears: first.experienceYears,
      annualCtcInr: first.annualCtcInr,
      workLocation: first.workLocation,
      developmentPriority: first.developmentPriority,
      overallExternalScore,
      overallSelfScore,
      overallGap,
      feedbackCoveragePct,
      totalFeedbackCount: empRecords.length,
      competencyMetrics: compMetrics,
      trendAnalysis,
      observations,
      analyticalSummary,
      biasAudit,
      records: empRecords,
    });
  });

  return analyses.sort((a, b) => a.employeeId.localeCompare(b.employeeId));
}
