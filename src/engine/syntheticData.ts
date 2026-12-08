import { RawFeedbackRow } from '../types/hr';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

interface EmployeeSeedProfile {
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  experienceYears: number;
  annualCtcInr: number;
  developmentPriority: 'High' | 'Medium' | 'Low';
  workLocation: string;
  hasH1History: boolean;
  archetype:
    | 'blind_spot_leader'
    | 'hidden_strength_exec'
    | 'consistent_top'
    | 'improving_collab'
    | 'declining_delivery'
    | 'contradictory_feedback'
    | 'insufficient_evidence'
    | 'balanced_mid';
}

const EMPLOYEE_PROFILES: EmployeeSeedProfile[] = [
  {
    employeeId: 'EMP-101',
    employeeName: 'Aarav Deshmukh',
    department: 'Product Management',
    designation: 'Senior Product Manager',
    experienceYears: 7.5,
    annualCtcInr: 2850000,
    developmentPriority: 'High',
    workLocation: 'Bengaluru',
    hasH1History: true,
    archetype: 'blind_spot_leader',
  },
  {
    employeeId: 'EMP-102',
    employeeName: 'Priya Nair',
    department: 'Engineering',
    designation: 'Engineering Lead',
    experienceYears: 9.0,
    annualCtcInr: 3400000,
    developmentPriority: 'Low',
    workLocation: 'Bengaluru',
    hasH1History: true,
    archetype: 'hidden_strength_exec',
  },
  {
    employeeId: 'EMP-103',
    employeeName: 'Rohan Kulkarni',
    department: 'Sales & Enterprise BD',
    designation: 'Regional Sales Manager',
    experienceYears: 6.0,
    annualCtcInr: 2100000,
    developmentPriority: 'High',
    workLocation: 'Mumbai',
    hasH1History: true,
    archetype: 'contradictory_feedback',
  },
  {
    employeeId: 'EMP-104',
    employeeName: 'Ananya Iyer',
    department: 'Operations',
    designation: 'Operations Manager',
    experienceYears: 5.5,
    annualCtcInr: 1850000,
    developmentPriority: 'Medium',
    workLocation: 'Chennai',
    hasH1History: true,
    archetype: 'improving_collab',
  },
  {
    employeeId: 'EMP-105',
    employeeName: 'Vikramaditya Menon',
    department: 'Finance & Strategy',
    designation: 'Lead Financial Analyst',
    experienceYears: 4.5,
    annualCtcInr: 1750000,
    developmentPriority: 'High',
    workLocation: 'Mumbai',
    hasH1History: true,
    archetype: 'declining_delivery',
  },
  {
    employeeId: 'EMP-106',
    employeeName: 'Sneha Chatterjee',
    department: 'Engineering',
    designation: 'Staff Backend Engineer',
    experienceYears: 8.5,
    annualCtcInr: 3600000,
    developmentPriority: 'Low',
    workLocation: 'Hyderabad',
    hasH1History: true,
    archetype: 'consistent_top',
  },
  {
    employeeId: 'EMP-107',
    employeeName: 'Karthik Subramanian',
    department: 'Product Management',
    designation: 'Product Analyst',
    experienceYears: 3.0,
    annualCtcInr: 1350000,
    developmentPriority: 'Medium',
    workLocation: 'Chennai',
    hasH1History: true,
    archetype: 'balanced_mid',
  },
  {
    employeeId: 'EMP-108',
    employeeName: 'Meera Joshi',
    department: 'People & HR',
    designation: 'HR Business Partner',
    experienceYears: 6.5,
    annualCtcInr: 1950000,
    developmentPriority: 'Low',
    workLocation: 'Gurugram',
    hasH1History: true,
    archetype: 'consistent_top',
  },
  {
    employeeId: 'EMP-109',
    employeeName: 'Siddharth Verma',
    department: 'Sales & Enterprise BD',
    designation: 'Enterprise Account Lead',
    experienceYears: 5.0,
    annualCtcInr: 2250000,
    developmentPriority: 'Medium',
    workLocation: 'Gurugram',
    hasH1History: false, // Demonstrates missing historical trend handling
    archetype: 'insufficient_evidence',
  },
  {
    employeeId: 'EMP-110',
    employeeName: 'Divya Krishnan',
    department: 'Operations',
    designation: 'Supply Chain Specialist',
    experienceYears: 4.0,
    annualCtcInr: 1550000,
    developmentPriority: 'Medium',
    workLocation: 'Hyderabad',
    hasH1History: true,
    archetype: 'improving_collab',
  },
];

const COMPETENCIES: { category: 'Leadership' | 'Execution' | 'Collaboration'; name: string }[] = [
  { category: 'Leadership', name: 'Strategic Alignment' },
  { category: 'Leadership', name: 'Executive Presence & Coaching' },
  { category: 'Execution', name: 'Operational Delivery' },
  { category: 'Execution', name: 'Data-Driven Decision Making' },
  { category: 'Collaboration', name: 'Cross-Functional Stakeholder Mgmt' },
  { category: 'Collaboration', name: 'Conflict Resolution & Teamwork' },
];

const COMMENT_BANK = {
  Leadership: {
    strong: [
      'Translated the quarterly roadmap into clear team milestones during the Bengaluru product sprint without losing sight of customer retention metrics.',
      'Stepped in to coach two junior analysts through an escalated client review, structuring the root-cause brief calmly and transparently.',
      'Provided unambiguous direction during the Q3 pricing transition and took ownership when initial assumptions required recalibration.',
    ],
    constructive: [
      'In steering committee reviews, tends to dive into operational fixes before aligning stakeholders on strategic trade-offs.',
      'Delegation during peak release weeks remains uneven; retaining final sign-off on routine tasks slowed down squad autonomy.',
      'Needs to articulate long-term priority criteria more consistently when competing requests arrive from regional sales leads.',
    ],
    neutral: [
      'Maintains steady cadence in weekly team syncs and follows standard goal-tracking rituals.',
      'Participated in leadership calibration sessions and shared standard quarterly OKR updates on schedule.',
    ],
  },
  Execution: {
    strong: [
      'Delivered all 14 enterprise onboarding workflows two weeks ahead of SLA while maintaining zero post-release P1 defects.',
      'Built an automated reconciliation sheet that cut monthly MIS closing time from 5 days to 36 hours across three business units.',
      'Consistently anchors project proposals with cohort conversion data and margin sensitivity models prior to seeking budget sign-off.',
    ],
    constructive: [
      'Two consecutive sprint commitments slipped by 4–6 days due to late dependency checks with the compliance engineering team.',
      'Analytical decks contain thorough raw numbers, though executive risk summaries and mitigation timelines need sharper upfront framing.',
      'Missed mid-quarter milestone updates on the vendor migration tracker, requiring manual follow-up from the PMO.',
    ],
    neutral: [
      'Completed assigned operational tickets within standard turnaround bands across the current review cycle.',
      'Follows documented sprint checklists and updates Jira status logs before weekly review calls.',
    ],
  },
  Collaboration: {
    strong: [
      'Facilitated joint discovery workshops between Mumbai Sales and Engineering, resolving a two-month backlog dispute amicably.',
      'Actively solicits dissenting viewpoints from QA and Customer Success before locking feature acceptance criteria.',
      'Proactively shared reusable API documentation and ran brown-bag sessions for onboarding hires across Hyderabad and Bengaluru.',
    ],
    constructive: [
      'Cross-team handoffs with Finance often happen close to deadline without sufficient context on commercial contract exceptions.',
      'During high-pressure billing escalations, communication became terse in Slack channels, leaving partner teams unclear on next owners.',
      'Could involve regional operations leads earlier when revising standard operating templates.',
    ],
    neutral: [
      'Responds to cross-functional requests within standard business hours and attends joint planning meetings.',
      'Collaborates effectively within immediate squad rituals; external team interactions remain occasional.',
    ],
  },
};

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

function clampRating(val: number): number {
  return Math.max(1, Math.min(5, Math.round(val)));
}

export function generateSyntheticData(): RawFeedbackRow[] {
  const rand = mulberry32(202607);
  const rows: RawFeedbackRow[] = [];
  let rowCounter = 1;

  for (const emp of EMPLOYEE_PROFILES) {
    const periods = emp.hasH1History ? ['FY 2025-26 H1', 'FY 2025-26 H2'] : ['FY 2025-26 H2'];

    for (const period of periods) {
      const isCurrent = period === 'FY 2025-26 H2';
      const dateBase = isCurrent ? '2026-03-' : '2025-09-';

      for (const comp of COMPETENCIES) {
        // Determine base rating pattern by archetype
        let selfRating = 4;
        let peerRatings = [4, 4];
        let managerRating = 4;
        let drRating: number | null = emp.experienceYears >= 5.5 ? 4 : null;

        if (emp.archetype === 'blind_spot_leader') {
          if (comp.category === 'Leadership') {
            selfRating = 5;
            peerRatings = isCurrent ? [3, 3] : [3, 4];
            managerRating = 3;
            drRating = 3;
          } else if (comp.category === 'Execution') {
            selfRating = 4;
            peerRatings = [4, 5];
            managerRating = 4;
            drRating = 4;
          } else {
            selfRating = 4;
            peerRatings = [3, 4];
            managerRating = 3;
            drRating = 3;
          }
        } else if (emp.archetype === 'hidden_strength_exec') {
          if (comp.category === 'Execution' || comp.category === 'Collaboration') {
            selfRating = 3;
            peerRatings = [5, 4];
            managerRating = 5;
            drRating = 5;
          } else {
            selfRating = 3;
            peerRatings = [4, 4];
            managerRating = 4;
            drRating = 4;
          }
        } else if (emp.archetype === 'consistent_top') {
          selfRating = 4;
          peerRatings = [5, 4];
          managerRating = 5;
          drRating = emp.experienceYears >= 5.5 ? 4 : null;
        } else if (emp.archetype === 'improving_collab') {
          if (comp.category === 'Collaboration') {
            selfRating = isCurrent ? 4 : 3;
            peerRatings = isCurrent ? [4, 5] : [3, 2];
            managerRating = isCurrent ? 4 : 3;
          } else {
            selfRating = 4;
            peerRatings = isCurrent ? [4, 4] : [3, 4];
            managerRating = 4;
          }
        } else if (emp.archetype === 'declining_delivery') {
          if (comp.category === 'Execution') {
            selfRating = 4;
            peerRatings = isCurrent ? [2, 3] : [4, 4];
            managerRating = isCurrent ? 2 : 4;
          } else {
            selfRating = 3;
            peerRatings = [3, 4];
            managerRating = 3;
          }
        } else if (emp.archetype === 'contradictory_feedback') {
          if (comp.category === 'Collaboration' || comp.category === 'Leadership') {
            selfRating = 4;
            peerRatings = [2, 5]; // Contradictory peer scores
            managerRating = 4;
            drRating = 2;
          } else {
            selfRating = 4;
            peerRatings = [4, 4];
            managerRating = 4;
            drRating = 4;
          }
        } else if (emp.archetype === 'insufficient_evidence') {
          // Sparse external reviewers & missing comments for EMP-109
          selfRating = 4;
          peerRatings = comp.name === 'Strategic Alignment' ? [3] : [4];
          managerRating = 3;
          drRating = null;
        } else {
          selfRating = clampRating(3 + Math.round(rand()));
          peerRatings = [clampRating(3 + Math.round(rand())), clampRating(4)];
          managerRating = clampRating(3 + Math.round(rand()));
        }

        const makeComment = (rating: number, forceMissing = false, forceContradictory = false): string => {
          if (forceMissing) return '';
          if (forceContradictory && rating >= 4) {
            return pick(COMMENT_BANK[comp.category].strong, rand);
          }
          if (forceContradictory && rating <= 2) {
            return pick(COMMENT_BANK[comp.category].constructive, rand);
          }
          if (rating >= 4) return pick(COMMENT_BANK[comp.category].strong, rand);
          if (rating <= 2) return pick(COMMENT_BANK[comp.category].constructive, rand);
          if (rating === 3 && rand() > 0.45) return pick(COMMENT_BANK[comp.category].constructive, rand);
          return pick(COMMENT_BANK[comp.category].neutral, rand);
        };

        // Self row
        rows.push({
          rowIndex: rowCounter++,
          employeeId: emp.employeeId,
          employeeName: emp.employeeName,
          department: emp.department,
          designation: emp.designation,
          reviewerId: emp.employeeId,
          reviewerType: 'Self',
          appraisalPeriod: period,
          competencyCategory: comp.category,
          competencyName: comp.name,
          competencyRating: selfRating,
          feedbackComment:
            emp.archetype === 'blind_spot_leader' && comp.name === 'Strategic Alignment'
              ? 'Led cross-team product vision sessions and drove roadmap alignment across all pods.'
              : makeComment(selfRating),
          feedbackDate: `${dateBase}${String(10 + (rowCounter % 15)).padStart(2, '0')}`,
          experienceYears: emp.experienceYears,
          annualCtcInr: emp.annualCtcInr,
          developmentPriority: emp.developmentPriority,
          workLocation: emp.workLocation,
        });

        // Peer rows
        peerRatings.forEach((pRate, idx) => {
          const isBlankExample =
            emp.archetype === 'blind_spot_leader' &&
            comp.name === 'Strategic Alignment' &&
            isCurrent;
          const isInsufficientBlank = emp.archetype === 'insufficient_evidence' && rand() > 0.3;
          rows.push({
            rowIndex: rowCounter++,
            employeeId: emp.employeeId,
            employeeName: emp.employeeName,
            department: emp.department,
            designation: emp.designation,
            reviewerId: `REV-P${emp.employeeId.slice(-2)}${idx + 1}`,
            reviewerType: 'Peer',
            appraisalPeriod: period,
            competencyCategory: comp.category,
            competencyName: comp.name,
            competencyRating: pRate,
            feedbackComment: makeComment(
              pRate,
              isBlankExample || isInsufficientBlank,
              emp.archetype === 'contradictory_feedback'
            ),
            feedbackDate: `${dateBase}${String(12 + (rowCounter % 14)).padStart(2, '0')}`,
            experienceYears: emp.experienceYears,
            annualCtcInr: emp.annualCtcInr,
            developmentPriority: emp.developmentPriority,
            workLocation: emp.workLocation,
          });
        });

        // Manager row (skip some for insufficient_evidence to show missing coverage)
        if (!(emp.archetype === 'insufficient_evidence' && comp.category === 'Collaboration')) {
          const isBlankExample =
            emp.archetype === 'blind_spot_leader' &&
            comp.name === 'Strategic Alignment' &&
            isCurrent;
          rows.push({
            rowIndex: rowCounter++,
            employeeId: emp.employeeId,
            employeeName: emp.employeeName,
            department: emp.department,
            designation: emp.designation,
            reviewerId: `MGR-${emp.department.slice(0, 3).toUpperCase()}`,
            reviewerType: 'Manager',
            appraisalPeriod: period,
            competencyCategory: comp.category,
            competencyName: comp.name,
            competencyRating: managerRating,
            feedbackComment: makeComment(
              managerRating,
              isBlankExample || (emp.archetype === 'insufficient_evidence' && comp.name === 'Operational Delivery')
            ),
            feedbackDate: `${dateBase}${String(18 + (rowCounter % 10)).padStart(2, '0')}`,
            experienceYears: emp.experienceYears,
            annualCtcInr: emp.annualCtcInr,
            developmentPriority: emp.developmentPriority,
            workLocation: emp.workLocation,
          });
        }

        // Direct Report row
        if (drRating !== null && !(emp.archetype === 'blind_spot_leader' && comp.name === 'Strategic Alignment' && isCurrent)) {
          rows.push({
            rowIndex: rowCounter++,
            employeeId: emp.employeeId,
            employeeName: emp.employeeName,
            department: emp.department,
            designation: emp.designation,
            reviewerId: `REV-DR${emp.employeeId.slice(-2)}`,
            reviewerType: 'Direct Report',
            appraisalPeriod: period,
            competencyCategory: comp.category,
            competencyName: comp.name,
            competencyRating: drRating,
            feedbackComment: makeComment(drRating, false, emp.archetype === 'contradictory_feedback'),
            feedbackDate: `${dateBase}${String(14 + (rowCounter % 12)).padStart(2, '0')}`,
            experienceYears: emp.experienceYears,
            annualCtcInr: emp.annualCtcInr,
            developmentPriority: emp.developmentPriority,
            workLocation: emp.workLocation,
          });
        }
      }
    }
  }

  // Inject 6 realistic data-quality test anomalies so Data Quality Engine demonstrates live catching & transparency
  // 1. Exact duplicate record
  const dupTarget = rows[4];
  rows.push({ ...dupTarget, rowIndex: rowCounter++ });
  // 2. Duplicate record #2
  const dupTarget2 = rows[15];
  rows.push({ ...dupTarget2, rowIndex: rowCounter++ });
  // 3. Invalid out-of-range rating (7)
  rows.push({
    rowIndex: rowCounter++,
    employeeId: 'EMP-103',
    employeeName: 'Rohan Kulkarni',
    department: 'Sales & Enterprise BD',
    designation: 'Regional Sales Manager',
    reviewerId: 'REV-P99',
    reviewerType: 'Peer',
    appraisalPeriod: 'FY 2025-26 H2',
    competencyCategory: 'Execution',
    competencyName: 'Operational Delivery',
    competencyRating: 7,
    feedbackComment: 'Rating entered outside 1-5 scale during upload.',
    feedbackDate: '2026-03-21',
    experienceYears: 6.0,
    annualCtcInr: 2100000,
    developmentPriority: 'High',
    workLocation: 'Mumbai',
  });
  // 4. Missing reviewer type
  rows.push({
    rowIndex: rowCounter++,
    employeeId: 'EMP-104',
    employeeName: 'Ananya Iyer',
    department: 'Operations',
    designation: 'Operations Manager',
    reviewerId: 'REV-UNK1',
    reviewerType: '',
    appraisalPeriod: 'FY 2025-26 H2',
    competencyCategory: 'Collaboration',
    competencyName: 'Conflict Resolution & Teamwork',
    competencyRating: 4,
    feedbackComment: 'Coordinated floor shift handovers smoothly.',
    feedbackDate: '2026-03-19',
    experienceYears: 5.5,
    annualCtcInr: 1850000,
    developmentPriority: 'Medium',
    workLocation: 'Chennai',
  });
  // 5. Non-numeric rating
  rows.push({
    rowIndex: rowCounter++,
    employeeId: 'EMP-105',
    employeeName: 'Vikramaditya Menon',
    department: 'Finance & Strategy',
    designation: 'Lead Financial Analyst',
    reviewerId: 'REV-P55',
    reviewerType: 'Peer',
    appraisalPeriod: 'FY 2025-26 H2',
    competencyCategory: 'Execution',
    competencyName: 'Data-Driven Decision Making',
    competencyRating: 'N/A',
    feedbackComment: 'Unable to assess due to brief project overlap.',
    feedbackDate: '2026-03-22',
    experienceYears: 4.5,
    annualCtcInr: 1750000,
    developmentPriority: 'High',
    workLocation: 'Mumbai',
  });
  // 6. Missing employee name / inconsistent ID
  rows.push({
    rowIndex: rowCounter++,
    employeeId: 'EMP-106',
    employeeName: 'Sneha C.', // Inconsistent name for EMP-106 -> flagged & normalized transparently
    department: 'Engineering',
    designation: 'Staff Backend Engineer',
    reviewerId: 'REV-P88',
    reviewerType: 'Peer',
    appraisalPeriod: 'FY 2025-26 H2',
    competencyCategory: 'Leadership',
    competencyName: 'Executive Presence & Coaching',
    competencyRating: 5,
    feedbackComment: 'Mentored interns on distributed caching patterns.',
    feedbackDate: '2026-03-24',
    experienceYears: 8.5,
    annualCtcInr: 3600000,
    developmentPriority: 'Low',
    workLocation: 'Hyderabad',
  });

  return rows;
}

export function rawRowsToCsv(rows: RawFeedbackRow[]): string {
  const headers = [
    'Employee ID',
    'Employee Name',
    'Department',
    'Designation',
    'Reviewer ID',
    'Reviewer Type',
    'Appraisal Period',
    'Competency Category',
    'Competency Name',
    'Competency Rating',
    'Feedback Comment',
    'Feedback Date',
    'Employee Experience (years)',
    'Annual CTC (INR)',
    'Development Priority',
    'Work Location',
  ];

  const escapeCell = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.employeeId,
        r.employeeName,
        r.department,
        r.designation,
        r.reviewerId,
        r.reviewerType,
        r.appraisalPeriod,
        r.competencyCategory,
        r.competencyName,
        r.competencyRating,
        r.feedbackComment,
        r.feedbackDate,
        r.experienceYears,
        r.annualCtcInr,
        r.developmentPriority,
        r.workLocation ?? '',
      ]
        .map(escapeCell)
        .join(',')
    );
  }
  return lines.join('\n');
}
