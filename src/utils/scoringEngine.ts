import type {
  BuyerMood,
  CallHighlight,
  DimensionScoreDetail,
  RoleplayMessage,
  RoleplayScenario,
  RubricConfig,
  RubricDimensionKey,
  ScoredCall,
  TranscriptLine,
} from '../types/letsdojo';

export const DIMENSION_META: Record<
  RubricDimensionKey,
  { label: string; shortLabel: string; description: string }
> = {
  painDiscovery: {
    label: 'Pain Discovery',
    shortLabel: 'Discovery',
    description: 'Uncovers quantified workflow friction, business impact, and executive urgency.',
  },
  objectionHandling: {
    label: 'Objection Handling',
    shortLabel: 'Objections',
    description: 'Validates buyer concern, isolates root cause, and reframes ROI without caving.',
  },
  talkRatio: {
    label: 'Talk-to-Listen Ratio',
    shortLabel: 'Talk Ratio',
    description: 'Maintains active listening discipline inside the optimal rep talk-time band.',
  },
  nextStepCommitment: {
    label: 'Next-Step Commitment',
    shortLabel: 'Next Steps',
    description: 'Locks mutual calendar milestones, stakeholder alignment, and clear exit criteria.',
  },
};

export function computeWeightedScore(
  dimensions: Record<RubricDimensionKey, number | DimensionScoreDetail>,
  rubric: RubricConfig
): number {
  const keys = Object.keys(rubric.weights) as RubricDimensionKey[];
  const totalWeight = keys.reduce((acc, k) => acc + rubric.weights[k], 0);
  if (totalWeight === 0) return 0;

  const weightedSum = keys.reduce((acc, k) => {
    const val = dimensions[k];
    const score = typeof val === 'number' ? val : val.score;
    return acc + score * rubric.weights[k];
  }, 0);

  return Math.round(weightedSum / totalWeight);
}

export function getScoreTier(score: number): {
  label: string;
  colorClass: string;
  badgeClass: string;
} {
  if (score >= 88) {
    return {
      label: 'Elite',
      colorClass: 'text-emerald-500 dark:text-emerald-400',
      badgeClass:
        'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25',
    };
  }
  if (score >= 76) {
    return {
      label: 'On Track',
      colorClass: 'text-indigo-500 dark:text-indigo-400',
      badgeClass:
        'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25',
    };
  }
  if (score >= 62) {
    return {
      label: 'Needs Coaching',
      colorClass: 'text-amber-500 dark:text-amber-400',
      badgeClass:
        'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25',
    };
  }
  return {
    label: 'At Risk',
    colorClass: 'text-rose-500 dark:text-rose-400',
    badgeClass:
      'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25',
  };
}

export function evaluateRoleplayTurn(params: {
  scenario: RoleplayScenario;
  repText: string;
  turnIndex: number;
  mood: BuyerMood;
  currentConfidence: number;
}): {
  scoreDelta: number;
  coachNote: string;
  buyerReply: string;
  sentimentLabel: string;
  nextConfidence: number;
} {
  const { scenario, repText, turnIndex, mood, currentConfidence } = params;
  const lower = repText.toLowerCase();

  const hasQuestion = repText.includes('?');
  const hasQuantification =
    /hour|hours|percent|%|day|days|week|month|roi|payback|cost|pipeline|quota|ramp|coverage|\d+/.test(
      lower
    );
  const hasValidation =
    /makes sense|fair point|understand|hear you|totally get|appreciate|curious|helpful/.test(
      lower
    );
  const hasNextStep =
    /thursday|tuesday|wednesday|calendar|15-min|15 min|20-min|pilot|sandbox|audit|score|share|walk through|next step/.test(
      lower
    );
  const isDiscountTrap =
    /discount|cheaper|20% off|30% off|cut the price|lower our price|free forever/.test(lower);
  const isDefensiveOrRushed = repText.trim().length < 28 || /trust me|actually you're wrong/.test(lower);

  let delta = 2;
  const notes: string[] = [];

  if (hasValidation) {
    delta += 3;
    notes.push('Lowered buyer guard by validating concern first');
  }
  if (hasQuantification) {
    delta += 5;
    notes.push('Anchored conversation in measurable revenue/time impact');
  }
  if (hasQuestion) {
    delta += 4;
    notes.push('Kept control via diagnostic open question');
  }
  if (hasNextStep && turnIndex >= 1) {
    delta += 4;
    notes.push('Proposed concrete low-friction mutual next step');
  }
  if (isDiscountTrap) {
    delta -= 10;
    notes.push('Watch out: premature discounting eroded pricing anchor before value was isolated');
  }
  if (isDefensiveOrRushed) {
    delta -= 5;
    notes.push('Response felt rushed — unpack the buyer metric before pitching features');
  }

  // Mood difficulty adjustment
  if (mood === 'Guarded' && delta > 0) delta = Math.max(2, delta - 1);
  if (mood === 'Time-Pressed' && repText.length > 260) {
    delta -= 3;
    notes.push('Trim length for time-pressed executive buyer (<45 words)');
  }

  const nextConfidence = Math.max(18, Math.min(98, currentConfidence + delta));

  // Generate authentic buyer reply based on category + turn + quality
  let buyerReply = '';
  let sentimentLabel = 'Evaluating';

  if (isDiscountTrap) {
    sentimentLabel = 'Skeptical';
    buyerReply =
      scenario.category === 'Enterprise CFO Pushback'
        ? 'A discount does not solve a freeze — if I approve $35k or $45k, my question is still what hard metric moves inside Q1. Why would we add another tool right now?'
        : 'Shaving 20% off still leaves us paying for shelfware if reps ignore it. What proves your scoring actually changes conversion?';
  } else if (nextConfidence >= 78) {
    sentimentLabel = nextConfidence >= 86 ? 'Leaned In' : 'Constructive';
    if (scenario.category === 'Discovery') {
      buyerReply =
        turnIndex === 0
          ? 'Honestly, our managers review maybe 3% of calls manually on Fridays. Ramp time for new AEs slipped from 4 months to almost 6, and nobody catches pricing slips until the deal is dead.'
          : 'If we could score 100% of calls against our MEDDPICC rubric and let reps drill CFO pushback before live calls, my VP would look at that immediately. Can you run two of our real recordings through it?';
    } else if (scenario.category === 'Pricing Objection') {
      buyerReply =
        turnIndex === 0
          ? 'Fair — Gong gives us transcripts, sure, but managers still spend 6 hours a week hunting for moments. Nobody uses it for pre-call practice or grading our outbound AI dialer.'
          : 'Okay, framing it against cutting AE ramp by 30 days plus auditing our AI voice SDRs makes the math way cleaner. Send me a 15-minute slot Thursday with our Enablement Lead.';
    } else if (scenario.category === 'Enterprise CFO Pushback') {
      buyerReply =
        turnIndex === 0
          ? 'If you can tie this to shortening ramp or protecting ACV without adding headcount, I will listen. How quickly do teams actually see lift without a 6-month RevOps project?'
          : 'Sub-14-day deployment using existing call recordings plus measurable AI agent QA changes the payback math. Put a 2-week pilot scope in front of me and our CRO on Wednesday.';
    } else {
      buyerReply =
        turnIndex === 0
          ? 'True — our DIY prompt script flags keywords, but reps game it and it breaks every time we tweak our playbook. Worse, our AI voice agent failed two compliance audits last week.'
          : 'Having human reps and AI voice agents graded on the exact same rubric would close a massive blind spot. Let us test 10 mixed calls in a sandbox this week.';
    }
  } else if (nextConfidence >= 56) {
    sentimentLabel = 'Guardedly Open';
    if (scenario.category === 'Discovery') {
      buyerReply =
        'We have call recording already. The issue is enablement bandwidth — managers say they coach, but pipeline reviews stay purely qualitative. How is Letsdojo different from another dashboard?';
    } else if (scenario.category === 'Pricing Objection') {
      buyerReply =
        'I hear the angle on coaching, though finance is asking why we cannot just squeeze more out of our existing conversation intelligence contract.';
    } else if (scenario.category === 'Enterprise CFO Pushback') {
      buyerReply =
        'Every vendor promises ROI in 90 days. Walk me through the exact line item that shrinks or accelerates if we sign off.';
    } else {
      buyerReply =
        'Our internal engineering team spent two sprints building those QA prompts. Why rip that out for an external platform?';
    }
  } else {
    sentimentLabel = 'Resistant';
    buyerReply =
      'Right now that sounds like a nice-to-have pitch. Unless you connect this directly to a revenue leak we are bleeding today, I have to hold budget.';
  }

  const coachNote =
    notes.length > 0
      ? notes.join(' · ')
      : delta >= 0
        ? 'Solid steady pacing — dig one layer deeper on quantified impact'
        : 'Reset control: ask a crisp diagnostic question before explaining product';

  return {
    scoreDelta: delta,
    coachNote,
    buyerReply,
    sentimentLabel,
    nextConfidence,
  };
}

export function buildRoleplayVerdict(
  messages: RoleplayMessage[],
  confidenceEnd: number,
  scenarioTitle: string
): string {
  const repCount = messages.filter((m) => m.speaker === 'rep').length;
  if (confidenceEnd >= 84) {
    return `Strong executive control across ${repCount} turns on "${scenarioTitle}". Validated buyer friction, avoided premature discounting, and earned a concrete next-step commitment.`;
  }
  if (confidenceEnd >= 65) {
    return `Constructive session on "${scenarioTitle}". You stabilized rapport, though tightening quantified payback framing and locking a calendar commitment earlier will lift win consistency.`;
  }
  return `High-friction round on "${scenarioTitle}". Buyer remained skeptical due to rushed value framing or early price concessions — retry with a diagnostic question first.`;
}

export function gradeCustomTranscript(
  rawText: string,
  rubric: RubricConfig,
  title = 'ELG Sandbox Call Grading'
): ScoredCall {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const lowerAll = rawText.toLowerCase();
  const hasPain = /pain|manual|hour|hours|ramp|churn|cost|miss|blind spot|slow|bottleneck/.test(
    lowerAll
  );
  const hasNumbers = /\$\d+|\d+%|\d+ hour|\d+ day|\d+ week|\d+ rep/.test(lowerAll);
  const hasObjection =
    /budget|expensive|price|already have|gong|chorus|freeze|competitor|send me an email/.test(
      lowerAll
    );
  const hasReframe =
    /payback|roi|instead|understand|fair|what if|cost of|compare|pilot|sandbox/.test(lowerAll);
  const hasNextStep =
    /tuesday|wednesday|thursday|friday|calendar|invite|pilot|follow up|15 min|next step/.test(
      lowerAll
    );

  let repWords = 0;
  let buyerWords = 0;
  const transcript: TranscriptLine[] = [];

  const parsedLines =
    lines.length > 0
      ? lines
      : [
          'Rep: Thanks for taking 15 minutes today. What prompted you to look at call scoring right now?',
          'Buyer: Honestly our managers only listen to 3% of calls and new reps are missing pricing objections.',
          'Rep: Got it — how many hours a week are managers spending hunting for coachable calls right now?',
          'Buyer: Easily 6 hours per manager, and our ramp is stuck at 5 months.',
          'Rep: If we score 100% of calls automatically and let reps drill those objections in AI roleplay first, want to run 10 calls in a sandbox Thursday?',
          'Buyer: Yeah, Thursday at 2pm works.',
        ];

  parsedLines.forEach((line, idx) => {
    const isBuyer = /^(buyer|prospect|cfo|vp|client|customer|lead)\s*:/i.test(line);
    const cleaned = line.replace(/^[^:]+:\s*/, '');
    const words = cleaned.split(/\s+/).filter(Boolean).length;
    if (isBuyer) buyerWords += words;
    else repWords += words;

    const secs = idx * 24 + 8;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    const timeLabel = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;

    transcript.push({
      id: `elg-line-${idx}`,
      timeSeconds: secs,
      timeLabel,
      speaker: isBuyer ? 'Buyer' : 'Rep',
      speakerName: isBuyer ? 'Prospect' : 'Account Executive',
      text: cleaned || line,
      sentiment:
        /budget|expensive|freeze|gong|chorus/.test(cleaned.toLowerCase()) && isBuyer
          ? 'objection'
          : /thursday|tuesday|works|sandbox|pilot/.test(cleaned.toLowerCase())
            ? 'positive'
            : 'neutral',
    });
  });

  const totalWords = Math.max(1, repWords + buyerWords);
  const talkRatioRep = Math.max(24, Math.min(78, Math.round((repWords / totalWords) * 100)));

  const painScore = Math.min(96, 62 + (hasPain ? 18 : 0) + (hasNumbers ? 14 : 4));
  const objScore = hasObjection
    ? hasReframe
      ? 89
      : 61
    : hasReframe
      ? 84
      : 74;
  const inSweetSpot =
    talkRatioRep >= rubric.targetTalkRatioMin && talkRatioRep <= rubric.targetTalkRatioMax;
  const talkDistance = inSweetSpot
    ? 0
    : Math.min(
        Math.abs(talkRatioRep - rubric.targetTalkRatioMin),
        Math.abs(talkRatioRep - rubric.targetTalkRatioMax)
      );
  const talkScore = Math.max(48, 94 - talkDistance * 2);
  const nextStepScore = hasNextStep ? 91 : 58;

  const durationSeconds = Math.max(120, parsedLines.length * 26);
  const mins = Math.floor(durationSeconds / 60);
  const secs = durationSeconds % 60;

  const highlights: CallHighlight[] = [
    {
      id: 'elg-hl-1',
      timeSeconds: transcript[Math.min(1, transcript.length - 1)]?.timeSeconds ?? 18,
      timeLabel: transcript[Math.min(1, transcript.length - 1)]?.timeLabel ?? '00:18',
      kind: hasPain ? 'strength' : 'missed',
      title: hasPain ? 'Quantified Workflow Pain Surfaced' : 'Shallow Discovery Surface',
      summary: hasPain
        ? 'Prospect articulated concrete operational drag, creating leverage for ROI anchoring.'
        : 'Rep moved into product discussion before quantifying weekly hours or quota impact.',
      dimension: 'painDiscovery',
      scoreImpact: hasPain ? 9 : -7,
    },
    {
      id: 'elg-hl-2',
      timeSeconds: transcript[Math.floor(transcript.length / 2)]?.timeSeconds ?? 64,
      timeLabel: transcript[Math.floor(transcript.length / 2)]?.timeLabel ?? '01:04',
      kind: hasObjection ? (hasReframe ? 'recovery' : 'objection') : 'strength',
      title: hasObjection
        ? hasReframe
          ? 'Objection Reframed Without Discounting'
          : 'Unresolved Buyer Pushback'
        : 'Controlled Pacing & Question Cadence',
      summary: hasObjection
        ? hasReframe
          ? 'Acknowledged buyer friction and pivoted back to measurable payback.'
          : 'Objection detected without follow-up isolation question.'
        : 'Balanced turn-taking kept buyer actively sharing context.',
      dimension: 'objectionHandling',
      scoreImpact: hasObjection && !hasReframe ? -8 : 8,
    },
    {
      id: 'elg-hl-3',
      timeSeconds: transcript[transcript.length - 1]?.timeSeconds ?? 110,
      timeLabel: transcript[transcript.length - 1]?.timeLabel ?? '01:50',
      kind: hasNextStep ? 'strength' : 'missed',
      title: hasNextStep ? 'Mutual Next Step Locked' : 'Missing Calendar Exit Criteria',
      summary: hasNextStep
        ? 'Concrete time-bound follow-up proposed and confirmed before wrap-up.'
        : 'Call ended without a pinned calendar date or shared success metric.',
      dimension: 'nextStepCommitment',
      scoreImpact: hasNextStep ? 10 : -11,
    },
  ];

  // Attach highlight links to matching lines
  if (transcript[1]) transcript[1].highlightId = highlights[0].id;
  if (transcript[Math.floor(transcript.length / 2)]) {
    transcript[Math.floor(transcript.length / 2)].highlightId = highlights[1].id;
  }
  if (transcript[transcript.length - 1]) {
    transcript[transcript.length - 1].highlightId = highlights[2].id;
  }

  const waveform = Array.from({ length: 48 }, (_, i) => {
    const wave = Math.abs(Math.sin(i * 0.45) * 60) + 20;
    const isBuyerPeak = i % 3 === 1;
    return {
      rep: isBuyerPeak ? Math.round(wave * 0.3) : Math.round(wave * 0.95),
      buyer: isBuyerPeak ? Math.round(wave * 0.92) : Math.round(wave * 0.25),
    };
  });

  const dimensions: Record<RubricDimensionKey, DimensionScoreDetail> = {
    painDiscovery: {
      score: painScore,
      evidence: hasPain
        ? 'Transcript surfaced concrete friction metrics and team bottlenecks.'
        : 'Limited quantified pain metrics extracted from buyer turns.',
      coachingTip: hasNumbers
        ? 'Strong quantification — connect that number directly to quarterly pipeline target.'
        : 'Ask: "What does that bottleneck cost across your 12 reps over a quarter?"',
    },
    objectionHandling: {
      score: objScore,
      evidence: hasObjection
        ? hasReframe
          ? 'Buyer objection detected and reframed cleanly around payback.'
          : 'Buyer raised budget/incumbent pushback without full isolation.'
        : 'Low resistance encountered; maintain proactive risk-testing questions.',
      coachingTip: hasReframe
        ? 'Great composure — lock the proof point in the follow-up recap.'
        : 'Use the Isolate → Quantify → Reframe loop before defending pricing.',
    },
    talkRatio: {
      score: talkScore,
      evidence: `Rep spoke ${talkRatioRep}% vs. target band ${rubric.targetTalkRatioMin}–${rubric.targetTalkRatioMax}%.`,
      coachingTip: inSweetSpot
        ? 'Dialed-in talk ratio — buyer had ample room to articulate urgency.'
        : 'Replace feature monologues with two-sentence checks ending in open questions.',
    },
    nextStepCommitment: {
      score: nextStepScore,
      evidence: hasNextStep
        ? 'Specific day/pilot commitment captured in closing turns.'
        : 'No explicit mutual calendar commitment found in closing segment.',
      coachingTip: hasNextStep
        ? 'Send calendar invite with 3 bullet success criteria while on the line.'
        : 'Reserve final 3 minutes to confirm stakeholders and lock a dated working session.',
    },
  };

  return {
    id: `elg-${Date.now()}`,
    title,
    account: 'Prospect Sandbox Upload',
    dealStage: hasNextStep ? 'Stage 2 — Technical Pilot' : 'Stage 1 — Discovery',
    dealValue: '$42,000 ARR',
    repName: 'Guest AE (Sandbox)',
    repRole: 'ELG Free Grader',
    speakerType: 'human',
    category: 'Discovery',
    durationSeconds,
    durationLabel: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    recordedAt: 'Just now (Live Graded)',
    outcome: hasNextStep ? 'Demo Booked' : 'Next Step Locked',
    talkRatioRep,
    compliancePass: true,
    dimensions,
    waveform,
    highlights,
    transcript,
    executiveSummary: `Auto-graded against "${rubric.name}". ${
      hasPain ? 'Solid pain discovery' : 'Discovery needs deeper quantification'
    } with ${talkRatioRep}% rep talk ratio and ${
      hasNextStep ? 'confirmed next step.' : 'missing calendar lock.'
    }`,
    linkedRoleplayScenarioId: 'rp-cfo',
  };
}
