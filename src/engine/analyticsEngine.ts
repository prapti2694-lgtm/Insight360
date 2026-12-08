import {
  CompetencyCategory,
  CompetencyGapMetrics,
  CompetencyTrend,
  DepartmentCalibrationMetric,
  EmployeeTrendAnalysis,
  EvidenceStrength,
  FairnessAggregateGroup,
  FeedbackRecord,
  FilterState,
  ReviewerReliabilityMetric,
} from '../types/hr';

export function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function stdDev(nums: number[]): number {
  if (nums.length <= 1) return 0;
  const m = mean(nums);
  const variance = nums.reduce((acc, v) => acc + (v - m) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

export function filterRecords(records: FeedbackRecord[], filters: FilterState): FeedbackRecord[] {
  return records.filter((r) => {
    if (filters.employeeId !== 'ALL' && r.employeeId !== filters.employeeId) return false;
    if (filters.department !== 'ALL' && r.department !== filters.department) return false;
    if (filters.designation !== 'ALL' && r.designation !== filters.designation) return false;
    if (filters.competency !== 'ALL' && r.competencyName !== filters.competency) return false;
    if (filters.reviewerType !== 'ALL' && r.reviewerType !== filters.reviewerType) return false;
    if (filters.appraisalPeriod !== 'ALL' && r.appraisalPeriod !== filters.appraisalPeriod) return false;
    return true;
  });
}

export function calculateEvidenceStrengthForMetrics(
  externalCount: number,
  commentCount: number,
  agreementPct: number,
  coveragePct: number
): { strength: EvidenceStrength; confidencePct: number } {
  // Transparent deterministic scoring
  // Strong: >=3 external reviewers, >=2 verbatim comments, >=70% agreement, >=75% source coverage
  // Moderate: >=2 external reviewers, >=1 verbatim comment
  // Weak: >=1 external reviewer with limited comments or low agreement
  // Insufficient: 0 external reviewers or 0 comments with <2 reviewers
  let confidence = 25;
  confidence += Math.min(30, externalCount * 10);
  confidence += Math.min(25, commentCount * 8);
  confidence += (agreementPct / 100) * 15;
  confidence += (coveragePct / 100) * 5;
  const confidencePct = Math.min(98, Math.max(15, Math.round(confidence)));

  if (externalCount === 0 || (externalCount <= 1 && commentCount === 0)) {
    return { strength: 'Insufficient Evidence', confidencePct: Math.min(confidencePct, 38) };
  }
  if (externalCount >= 3 && commentCount >= 2 && agreementPct >= 70 && coveragePct >= 66) {
    return { strength: 'Strong Evidence', confidencePct };
  }
  if (externalCount >= 2 && commentCount >= 1) {
    return { strength: 'Moderate Evidence', confidencePct: Math.min(confidencePct, 78) };
  }
  return { strength: 'Weak Evidence', confidencePct: Math.min(confidencePct, 55) };
}

export function calculateCompetencyGapMetrics(records: FeedbackRecord[]): CompetencyGapMetrics[] {
  const grouped = new Map<string, { category: CompetencyCategory; items: FeedbackRecord[] }>();

  for (const r of records) {
    if (!grouped.has(r.competencyName)) {
      grouped.set(r.competencyName, { category: r.competencyCategory, items: [] });
    }
    grouped.get(r.competencyName)!.items.push(r);
  }

  const metrics: CompetencyGapMetrics[] = [];

  grouped.forEach(({ category, items }, competencyName) => {
    const selfScores = items.filter((i) => i.reviewerType === 'Self').map((i) => i.competencyRating);
    const peerScores = items.filter((i) => i.reviewerType === 'Peer').map((i) => i.competencyRating);
    const managerScores = items.filter((i) => i.reviewerType === 'Manager').map((i) => i.competencyRating);
    const drScores = items.filter((i) => i.reviewerType === 'Direct Report').map((i) => i.competencyRating);
    const externalItems = items.filter((i) => i.reviewerType !== 'Self');
    const externalScores = externalItems.map((i) => i.competencyRating);

    const selfAvg = selfScores.length > 0 ? round2(mean(selfScores)) : null;
    const peerAvg = peerScores.length > 0 ? round2(mean(peerScores)) : null;
    const managerAvg = managerScores.length > 0 ? round2(mean(managerScores)) : null;
    const directReportAvg = drScores.length > 0 ? round2(mean(drScores)) : null;
    const externalAvg = externalScores.length > 0 ? round2(mean(externalScores)) : null;

    const overallScore = externalAvg ?? selfAvg ?? 0;

    const selfVsPeerGap = selfAvg !== null && peerAvg !== null ? round2(selfAvg - peerAvg) : null;
    const selfVsManagerGap = selfAvg !== null && managerAvg !== null ? round2(selfAvg - managerAvg) : null;
    const selfVsExternalGap = selfAvg !== null && externalAvg !== null ? round2(selfAvg - externalAvg) : null;
    const peerVsManagerGap = peerAvg !== null && managerAvg !== null ? round2(peerAvg - managerAvg) : null;

    const sdExt = stdDev(externalScores);
    // Agreement: 100% when stdDev = 0, scales down linearly; stdDev of 2.0 => 0%
    const reviewerAgreement = externalScores.length <= 1 ? 50 : Math.max(0, Math.round((1 - sdExt / 2) * 100));
    const allScores = items.map((i) => i.competencyRating);
    const ratingSpread = allScores.length > 1 ? round2(Math.max(...allScores) - Math.min(...allScores)) : 0;

    const sourcesPresent = [
      selfScores.length > 0,
      peerScores.length > 0,
      managerScores.length > 0,
      drScores.length > 0,
    ].filter(Boolean).length;
    const coveragePct = Math.round((sourcesPresent / 4) * 100);
    const commentCount = externalItems.filter((i) => !i.hasMissingComment).length;

    const { strength, confidencePct } = calculateEvidenceStrengthForMetrics(
      externalScores.length,
      commentCount,
      reviewerAgreement,
      coveragePct
    );

    // Classification logic (transparent rules)
    let classification: CompetencyGapMetrics['classification'] = 'Aligned';
    if (selfVsExternalGap !== null && selfVsExternalGap >= 0.8) {
      classification = 'Blind Spot';
    } else if (selfVsExternalGap !== null && selfVsExternalGap <= -0.8) {
      classification = 'Hidden Strength';
    } else if (sdExt >= 0.9 || (peerVsManagerGap !== null && Math.abs(peerVsManagerGap) >= 1.2)) {
      classification = 'Rating Disagreement';
    } else if (externalAvg !== null && externalAvg < 3.4) {
      classification = 'Development Opportunity';
    } else if (externalAvg !== null && externalAvg >= 4.0 && reviewerAgreement >= 70) {
      classification = 'Consistent Strength';
    }

    let priorityTier: CompetencyGapMetrics['priorityTier'] = 'Moderate';
    if (overallScore < 3.4 || classification === 'Blind Spot' || (selfVsExternalGap !== null && selfVsExternalGap >= 1.2)) {
      priorityTier = 'Critical';
    } else if (overallScore >= 4.0 && classification !== 'Rating Disagreement') {
      priorityTier = 'Strength';
    }

    metrics.push({
      competencyName,
      competencyCategory: category,
      selfAvg,
      peerAvg,
      managerAvg,
      directReportAvg,
      externalAvg,
      overallScore,
      selfVsPeerGap,
      selfVsManagerGap,
      selfVsExternalGap,
      peerVsManagerGap,
      reviewerAgreement,
      ratingSpread,
      responseCount: items.length,
      externalResponseCount: externalScores.length,
      commentCount,
      coveragePct,
      classification,
      priorityTier,
      evidenceStrength: strength,
      confidencePct,
    });
  });

  return metrics.sort((a, b) => a.overallScore - b.overallScore);
}

export function analyzePerformanceTrends(records: FeedbackRecord[]): EmployeeTrendAnalysis {
  const periods = Array.from(new Set(records.map((r) => r.appraisalPeriod))).sort();

  if (periods.length < 2) {
    return {
      hasHistoricalData: false,
      periodsAvailable: periods,
      previousPeriodOverall: null,
      currentPeriodOverall:
        periods.length === 1
          ? round2(mean(records.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating)))
          : null,
      overallDelta: null,
      competencyTrends: [],
      message:
        periods.length === 1
          ? `Only single period (${periods[0]}) is present. Trend analysis cannot be established without prior historical appraisal data.`
          : 'No appraisal period records available for trend calculation.',
    };
  }

  const prevPeriod = periods[periods.length - 2];
  const currPeriod = periods[periods.length - 1];

  const prevExternal = records.filter((r) => r.appraisalPeriod === prevPeriod && r.reviewerType !== 'Self');
  const currExternal = records.filter((r) => r.appraisalPeriod === currPeriod && r.reviewerType !== 'Self');

  const previousPeriodOverall = prevExternal.length > 0 ? round2(mean(prevExternal.map((r) => r.competencyRating))) : null;
  const currentPeriodOverall = currExternal.length > 0 ? round2(mean(currExternal.map((r) => r.competencyRating))) : null;
  const overallDelta =
    previousPeriodOverall !== null && currentPeriodOverall !== null
      ? round2(currentPeriodOverall - previousPeriodOverall)
      : null;

  const competencies = Array.from(new Set(records.map((r) => r.competencyName))).sort();
  const competencyTrends: CompetencyTrend[] = [];

  for (const comp of competencies) {
    const pScores = prevExternal.filter((r) => r.competencyName === comp).map((r) => r.competencyRating);
    const cScores = currExternal.filter((r) => r.competencyName === comp).map((r) => r.competencyRating);
    if (pScores.length === 0 || cScores.length === 0) continue;

    const prevScore = round2(mean(pScores));
    const currScore = round2(mean(cScores));
    const delta = round2(currScore - prevScore);

    let status: CompetencyTrend['status'] = 'Stable';
    if (delta >= 0.3) status = 'Improving';
    else if (delta <= -0.3) status = 'Declining';

    competencyTrends.push({
      competencyName: comp,
      previousPeriod: prevPeriod,
      currentPeriod: currPeriod,
      previousScore: prevScore,
      currentScore: currScore,
      delta,
      status,
      suddenChange: Math.abs(delta) >= 1.0,
    });
  }

  return {
    hasHistoricalData: true,
    periodsAvailable: periods,
    previousPeriodOverall,
    currentPeriodOverall,
    overallDelta,
    competencyTrends,
    message: `Comparing ${prevPeriod} against ${currPeriod} across ${competencyTrends.length} competencies.`,
  };
}

export function analyzeReviewerReliability(records: FeedbackRecord[]): ReviewerReliabilityMetric[] {
  const byReviewer = new Map<string, FeedbackRecord[]>();
  for (const r of records) {
    if (r.reviewerType === 'Self') continue;
    if (!byReviewer.has(r.reviewerId)) byReviewer.set(r.reviewerId, []);
    byReviewer.get(r.reviewerId)!.push(r);
  }

  const orgExternalMean = mean(records.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating)) || 3.5;

  const results: ReviewerReliabilityMetric[] = [];
  byReviewer.forEach((items, reviewerId) => {
    const ratings = items.map((i) => i.competencyRating);
    const avg = round2(mean(ratings));
    const sd = round2(stdDev(ratings));
    const missingComments = items.filter((i) => i.hasMissingComment).length;
    const extremeRatingsCount = items.filter((i) => i.competencyRating === 5 || i.competencyRating === 1).length;

    let patternIndicator: ReviewerReliabilityMetric['patternIndicator'] = 'Balanced Spread';
    let note = 'Rating dispersion falls within expected multi-competency bounds.';

    if (items.length >= 3 && sd <= 0.25 && avg >= orgExternalMean + 0.7) {
      patternIndicator = 'Potential Leniency Pattern (Review)';
      note = 'Uniformly high scores across competencies; verify whether concrete examples substantiate all high ratings.';
    } else if (items.length >= 3 && avg <= orgExternalMean - 0.8) {
      patternIndicator = 'Potential Severity Pattern (Review)';
      note = 'Consistently lower scores relative to cohort mean; check context and calibration alignment.';
    } else if (items.length >= 4 && sd <= 0.25) {
      patternIndicator = 'Low Variance Pattern (Review)';
      note = 'Identical or near-identical scores given across distinct competencies; review for differentiation.';
    }

    results.push({
      reviewerId,
      reviewerType: items[0].reviewerType,
      responsesSubmitted: items.length,
      avgRatingGiven: avg,
      ratingStdDev: sd,
      missingComments,
      extremeRatingsCount,
      patternIndicator,
      note,
    });
  });

  return results.sort((a, b) => b.responsesSubmitted - a.responsesSubmitted);
}

export function analyzeDepartmentCalibration(records: FeedbackRecord[]): DepartmentCalibrationMetric[] {
  const byDept = new Map<string, FeedbackRecord[]>();
  for (const r of records) {
    if (!byDept.has(r.department)) byDept.set(r.department, []);
    byDept.get(r.department)!.push(r);
  }

  const orgExternalMean =
    mean(records.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating)) || 3.5;

  const metrics: DepartmentCalibrationMetric[] = [];
  byDept.forEach((items, department) => {
    const empCount = new Set(items.map((i) => i.employeeId)).size;
    const ext = items.filter((i) => i.reviewerType !== 'Self').map((i) => i.competencyRating);
    const self = items.filter((i) => i.reviewerType === 'Self').map((i) => i.competencyRating);
    const avgExt = ext.length > 0 ? round2(mean(ext)) : 0;
    const avgSelf = self.length > 0 ? round2(mean(self)) : 0;
    const sd = round2(stdDev(ext));

    let calibrationSignal: DepartmentCalibrationMetric['calibrationSignal'] = 'Aligned with Org Mean';
    if (avgExt - orgExternalMean >= 0.35) calibrationSignal = 'Above Org Mean (+0.35)';
    else if (orgExternalMean - avgExt >= 0.35) calibrationSignal = 'Below Org Mean (-0.35)';

    metrics.push({
      department,
      employeeCount: empCount,
      recordCount: items.length,
      avgExternalRating: avgExt,
      avgSelfRating: avgSelf,
      ratingStdDev: sd,
      calibrationSignal,
    });
  });

  return metrics.sort((a, b) => b.avgExternalRating - a.avgExternalRating);
}

export function analyzeFairnessMetrics(records: FeedbackRecord[]): FairnessAggregateGroup[] {
  const MIN_GROUP_SIZE = 3; // Privacy & statistical safeguard
  const empMap = new Map<
    string,
    {
      tenureBand: string;
      workLocation: string;
      extRatings: number[];
      selfRatings: number[];
    }
  >();

  for (const r of records) {
    if (!empMap.has(r.employeeId)) {
      const tenureBand =
        r.experienceYears < 4 ? 'Early Career (<4 yrs)' : r.experienceYears <= 7 ? 'Mid-Tenure (4–7 yrs)' : 'Senior (>7 yrs)';
      empMap.set(r.employeeId, {
        tenureBand,
        workLocation: r.workLocation || 'Unspecified',
        extRatings: [],
        selfRatings: [],
      });
    }
    const entry = empMap.get(r.employeeId)!;
    if (r.reviewerType === 'Self') entry.selfRatings.push(r.competencyRating);
    else entry.extRatings.push(r.competencyRating);
  }

  const results: FairnessAggregateGroup[] = [];

  const aggregateBy = (dimension: 'Tenure Band' | 'Work Location', keyFn: (v: { tenureBand: string; workLocation: string }) => string) => {
    const groups = new Map<string, { ext: number[]; self: number[]; count: number }>();
    empMap.forEach((v) => {
      const key = keyFn(v);
      if (!groups.has(key)) groups.set(key, { ext: [], self: [], count: 0 });
      const g = groups.get(key)!;
      g.count++;
      if (v.extRatings.length > 0) g.ext.push(mean(v.extRatings));
      if (v.selfRatings.length > 0) g.self.push(mean(v.selfRatings));
    });

    groups.forEach((g, label) => {
      const suppressed = g.count < MIN_GROUP_SIZE;
      results.push({
        dimension,
        groupLabel: label,
        employeeCount: g.count,
        avgExternalRating: suppressed ? null : round2(mean(g.ext)),
        avgSelfRating: suppressed ? null : round2(mean(g.self)),
        suppressedForPrivacy: suppressed,
      });
    });
  };

  aggregateBy('Tenure Band', (v) => v.tenureBand);
  aggregateBy('Work Location', (v) => v.workLocation);

  return results;
}

export function simulateWhatIfScores(
  metrics: CompetencyGapMetrics[],
  overrides: Record<string, number>
): {
  baselineOverall: number;
  simulatedOverall: number;
  delta: number;
  updatedMetrics: { competencyName: string; baseline: number; simulated: number; delta: number }[];
} {
  if (metrics.length === 0) {
    return { baselineOverall: 0, simulatedOverall: 0, delta: 0, updatedMetrics: [] };
  }
  const updatedMetrics = metrics.map((m) => {
    const baseline = m.overallScore;
    const simulated = overrides[m.competencyName] !== undefined ? overrides[m.competencyName] : baseline;
    return {
      competencyName: m.competencyName,
      baseline,
      simulated: round2(simulated),
      delta: round2(simulated - baseline),
    };
  });

  const baselineOverall = round2(mean(updatedMetrics.map((u) => u.baseline)));
  const simulatedOverall = round2(mean(updatedMetrics.map((u) => u.simulated)));
  return {
    baselineOverall,
    simulatedOverall,
    delta: round2(simulatedOverall - baselineOverall),
    updatedMetrics,
  };
}
