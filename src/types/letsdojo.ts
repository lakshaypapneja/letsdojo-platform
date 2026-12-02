export type PageId =
  | 'overview'
  | 'roleplay'
  | 'scoring'
  | 'copilot'
  | 'voice-qa'
  | 'rubrics';

export type ThemeMode = 'dark' | 'light';

export type ExecutivePersona = 'cro' | 'enablement' | 'ae';

export type RubricDimensionKey =
  | 'painDiscovery'
  | 'objectionHandling'
  | 'talkRatio'
  | 'nextStepCommitment';

export interface RubricCriterion {
  id: string;
  dimension: RubricDimensionKey;
  label: string;
  description: string;
  enabled: boolean;
}

export interface RubricConfig {
  id: string;
  name: string;
  targetTalkRatioMin: number;
  targetTalkRatioMax: number;
  weights: Record<RubricDimensionKey, number>;
  criteria: RubricCriterion[];
}

export type RoleplayCategory =
  | 'Discovery'
  | 'Pricing Objection'
  | 'Enterprise CFO Pushback'
  | 'Competitive Displacement';

export type BuyerMood = 'Guarded' | 'Analytical' | 'Time-Pressed';

export interface RoleplayTacticalOption {
  id: string;
  label: string;
  strategy: string;
  text: string;
  quality: 'strong' | 'neutral' | 'trap';
}

export interface RoleplayScenario {
  id: string;
  title: string;
  category: RoleplayCategory;
  buyerName: string;
  buyerRole: string;
  company: string;
  dealSize: string;
  difficulty: 'Standard' | 'Hard' | 'Executive';
  defaultMood: BuyerMood;
  objective: string;
  openingBuyerLine: string;
  buyerPersonaNote: string;
  keySignals: string[];
  tacticalOptionsByTurn: RoleplayTacticalOption[][];
}

export interface RoleplayMessage {
  id: string;
  speaker: 'buyer' | 'rep';
  text: string;
  timestamp: string;
  coachNote?: string;
  scoreDelta?: number;
  sentimentLabel?: string;
}

export interface RoleplaySessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  category: RoleplayCategory;
  mood: BuyerMood;
  finalScore: number;
  confidenceEnd: number;
  talkRatioRep: number;
  turns: number;
  completedAt: string;
  messages: RoleplayMessage[];
  verdict: string;
}

export type SpeakerType = 'human' | 'ai-agent';

export type CallMomentKind = 'strength' | 'objection' | 'missed' | 'recovery' | 'compliance';

export interface CallHighlight {
  id: string;
  timeSeconds: number;
  timeLabel: string;
  kind: CallMomentKind;
  title: string;
  summary: string;
  dimension: RubricDimensionKey;
  scoreImpact: number;
}

export interface TranscriptLine {
  id: string;
  timeSeconds: number;
  timeLabel: string;
  speaker: 'Rep' | 'Buyer' | 'AI Agent';
  speakerName: string;
  text: string;
  highlightId?: string;
  sentiment?: 'positive' | 'neutral' | 'caution' | 'objection';
}

export interface DimensionScoreDetail {
  score: number;
  evidence: string;
  coachingTip: string;
}

export interface ScoredCall {
  id: string;
  title: string;
  account: string;
  dealStage: string;
  dealValue: string;
  repName: string;
  repRole: string;
  speakerType: SpeakerType;
  category: RoleplayCategory | 'Inbound Qualification' | 'Renewal Alignment';
  durationSeconds: number;
  durationLabel: string;
  recordedAt: string;
  outcome: 'Demo Booked' | 'Next Step Locked' | 'Stalled — Price' | 'Escalated' | 'Disqualified';
  talkRatioRep: number;
  latencyMs?: number;
  compliancePass: boolean;
  dimensions: Record<RubricDimensionKey, DimensionScoreDetail>;
  waveform: Array<{ rep: number; buyer: number }>;
  highlights: CallHighlight[];
  transcript: TranscriptLine[];
  executiveSummary: string;
  linkedRoleplayScenarioId: string;
}

export type SentimentStage =
  | 'Guarded'
  | 'Hesitant'
  | 'Curious'
  | 'Interested'
  | 'Demo Booked';

export interface CopilotCue {
  id: string;
  triggeredAtLabel: string;
  triggerPhrase: string;
  cueTitle: string;
  tacticalAdvice: string;
  nextBestQuestion: string;
  battlecardSnippet?: string;
  urgency: 'high' | 'medium' | 'positive';
  used?: boolean;
}

export interface LiveCallScriptStep {
  id: string;
  timeLabel: string;
  speaker: 'Buyer' | 'You';
  text: string;
  triggerPhrase?: string;
  sentimentScore: number;
  sentimentStage: SentimentStage;
  repTalkPct: number;
  milestoneUnlocked?: string;
  cue?: Omit<CopilotCue, 'id' | 'triggeredAtLabel' | 'used'>;
}

export interface LiveCallScenario {
  id: string;
  title: string;
  account: string;
  buyerName: string;
  buyerTitle: string;
  dealValue: string;
  steps: LiveCallScriptStep[];
}

export interface VoiceAgentMember {
  id: string;
  name: string;
  type: SpeakerType;
  roleOrModel: string;
  callsEvaluated: number;
  talkRatioRep: number;
  complianceRate: number;
  avgLatencyMs: number;
  conversionRate: number;
  trendDelta: number;
  dimensions: Record<RubricDimensionKey, number>;
  topStrength: string;
  watchArea: string;
}

export interface DriftAlert {
  id: string;
  agentId: string;
  agentName: string;
  severity: 'critical' | 'warning' | 'resolved';
  category: 'Hallucination' | 'Compliance' | 'Interruption' | 'Pricing Drift';
  detectedAt: string;
  callId: string;
  title: string;
  transcriptExcerpt: string;
  expectedBehavior: string;
  guardrailPatch: string;
}

export interface ComplianceCheckItem {
  id: string;
  name: string;
  description: string;
  humanPassRate: number;
  aiPassRate: number;
  status: 'passing' | 'watch' | 'action-needed';
  lastAudited: string;
}
