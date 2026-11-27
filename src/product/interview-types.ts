export type AppView =
  | "debrief"
  | "home"
  | "history"
  | "practice"
  | "question_queue"
  | "review"
  | "stories"
  | "me"
  | "onboarding"
  | "session";

export type FeedbackKind = "bug" | "feedback";

export type StoryCategory =
  | "adaptability"
  | "ambiguity"
  | "communication"
  | "conflict"
  | "customer_impact"
  | "failure"
  | "leadership"
  | "learning"
  | "ownership"
  | "problem_solving"
  | "teamwork"
  | "time_management";

export type StorySpin = {
  angle: string;
  question: string;
  whyItWorks: string;
};

export type StoryOutline = {
  actions: string[];
  alternateSpins: StorySpin[];
  categories: StoryCategory[];
  coachNotes: string[];
  practicePrompt: string;
  result: string;
  situation: string;
  summary: string;
  task: string;
  title: string;
};

export type StoryRecord = StoryOutline & {
  createdAt: string;
  id: string;
  lastPracticedAt?: string;
  practiceCoaching: StoryPracticeCoachingEntry[];
  practiceCount: number;
  rawNotes: string;
  updatedAt: string;
};

export type StoryPracticeCoachingEntry = {
  coachingInsight: string;
  nextAction: string;
  practicedAt: string;
  scores: EvaluationScore[];
  sessionId: string;
  spinAngle?: string;
  spinQuestion?: string;
  summary: string;
};

export type StoryBuilderTurn = {
  id: string;
  role: "assistant" | "user";
  text: string;
};

export type IntroAudience = "hr_phone" | "in_person" | "virtual";

export type IntroLength = "long" | "medium" | "short";

export type IntroductionPracticeCoachingEntry = {
  coachingInsight: string;
  nextAction: string;
  practicedAt: string;
  scores: EvaluationScore[];
  sessionId: string;
  summary: string;
};

export type IntroductionRecord = {
  audience: IntroAudience;
  background: string;
  createdAt: string;
  id: string;
  lastPracticedAt?: string;
  length: IntroLength;
  practiceCoaching: IntroductionPracticeCoachingEntry[];
  practiceCount: number;
  proofPoint: string;
  rawNotes: string;
  roleInterest: string;
  script: string;
  strength: string;
  title: string;
  transition: string;
  updatedAt: string;
};

export type FeedbackRecord = {
  browserLanguage?: string;
  createdAt: string;
  id: string;
  kind: FeedbackKind;
  message?: string;
  ratingPrompt?: string;
  rating?: number;
  screen: AppView | string;
  screenshotDataUrl?: string;
  screenshotMimeType?: string;
  screenshotName?: string;
  screenshotSize?: number;
  sessionId?: string;
  status: "new" | "reviewed" | "resolved";
  userAgent?: string;
  userEmail?: string;
  userId?: string;
  viewport?: string;
};

export type DiagnosticEventSeverity = "error" | "info" | "warning";

export type DiagnosticEventSource = "api" | "client" | "realtime";

export type DiagnosticEventRecord = {
  createdAt: string;
  durationMs?: number;
  endpoint?: string;
  eventType: string;
  id: string;
  message?: string;
  metadata?: Record<string, unknown>;
  method?: string;
  route?: string;
  screen?: string;
  sessionId?: string;
  severity: DiagnosticEventSeverity;
  source: DiagnosticEventSource;
  statusCode?: number;
  userAgent?: string;
  userEmail?: string;
  userId?: string;
  viewport?: string;
};

export type InterviewContext = {
  resumeMimeType?: string;
  resumeSize?: number;
  preparationRevision?: number;
  resumeConfirmedAt?: string;
  jobDescription: string;
  jobTargetId?: string;
  preferredName: string;
  resumeName?: string;
  resumeParsedAt?: string;
  resumeSummary?: InterviewResumeSummary;
  resumeText?: string;
  targetCompany: string;
  targetRole: string;
};

export type InterviewResumeSummary = {
  currentOrRecentRole: string;
  gapsOrAreasToProbe: string[];
  generatedAt: string;
  keySkills: string[];
  likelyBehavioralStories: Array<{
    evidence: string;
    likelyQuestionTypes: string[];
    starElementHints: {
      action?: string;
      result?: string;
      situation?: string;
      task?: string;
    };
    title: string;
  }>;
  quantifiedWins: string[];
  relevantIndustries: string[];
  sourceResumeName?: string;
  sourceResumeParsedAt?: string;
  strongestExperience: string[];
  targetCompany?: string;
  targetRole?: string;
  targetRoleAlignment: string;
};

export type JobTargetRecord = {
  createdAt: string;
  id: string;
  jobDescription: string;
  label: string;
  lastUsedAt?: string;
  targetCompany: string;
  targetRole: string;
  updatedAt: string;
};

export type PracticeStep = "mode" | "question" | "style" | "ready";

export type PracticeModeKey =
  | "first_impression"
  | "coaching"
  | "hands_free_coaching"
  | "rapid_fire"
  | "mock_interview";

export type QuestionTypeKey =
  | "behavioral"
  | "technical"
  | "hypothetical"
  | "motivational";

export type InterviewStyleKey = "friendly" | "neutral" | "tough";
export type InterviewQuestionDifficulty = "beginner" | "standard" | "advanced";
export type InterviewQuestionSource = "custom" | "official";

export type PracticeMode = {
  description: string;
  displayOrder?: number;
  key: PracticeModeKey;
  name: string;
  promptInstructions?: string;
  questionTypeRequired: boolean;
  use: string;
};

export type QuestionType = {
  displayOrder?: number;
  key: QuestionTypeKey;
  label: string;
  promptInstructions?: string;
};

export type InterviewStyle = {
  description: string;
  displayOrder?: number;
  key: InterviewStyleKey;
  label: string;
  promptInstructions?: string;
};

export type InterviewCatalog = {
  interviewStyles: InterviewStyle[];
  practiceModes: PracticeMode[];
  questionTypes: QuestionType[];
};

export type InterviewQuestionRecord = {
  compatibleModes: PracticeModeKey[];
  createdAt: string;
  difficulty: InterviewQuestionDifficulty;
  displayOrder: number;
  enabled: boolean;
  externalId?: string;
  id: string;
  ownerUserId?: string;
  questionAudioModel?: string;
  questionAudioTextHash?: string;
  questionAudioUrl?: string;
  questionAudioVoice?: string;
  questionText: string;
  questionTypeKey?: QuestionTypeKey;
  roleFamily: string;
  scoringHints: string;
  source: InterviewQuestionSource;
  sourceLabel: string;
  suggestedUse: string;
  tags: string[];
  targetSkill: string;
  updatedAt: string;
};

export type SelectedQuestionContext = {
  difficulty: InterviewQuestionDifficulty;
  id: string;
  questionText: string;
  questionTypeKey?: QuestionTypeKey;
  roleFamily: string;
  source: InterviewQuestionSource;
  sourceLabel: string;
  suggestedUse: string;
  targetSkill: string;
};

export type SessionSetupSnapshot = {
  recommendationSelection?: { id: string; targetId: string | null };
  questionSelection?: { ids: string[]; mode: "coaching" | "rapid_fire" };
  preparationSelections?: { storyId?: string; introductionId?: string; useSavedStories: boolean };
  frozenStoryLibrary?: Array<{ id: string; categories: string[]; coachNotes: string[]; practicePrompt: string; practiceCount: number; result: string; summary: string; title: string }>;
  reviewedMaterialVersions?: Array<{ id: string; kind: "story" | "introduction"; revision: number; title: string }>;
  /** Server-owned Phase5 policy pin; never accepted from public request bodies. */
  controlledModeVersion?: 1;
  recordedTurnVersion?: 1;
  /** Local inspector candidate only; discarded by public session parsing. */
  coachingPromptCandidate?: {
    version: 2;
    prompts: Record<"question" | "evaluate" | "explain_feedback" | "clarify", string>;
  };
  /** Server-owned metadata. The public request parser deliberately discards it. */
  executionConfig?: import("@quesiq/interview-contracts").InterviewExecutionConfig;
  executionPromptSnapshot?: {
    configs: PromptConfigRecord[];
    components: SessionPromptComponents;
  };
  interviewContext: InterviewContext;
  introductionContext?: IntroductionRecord & {
    introductionId: string;
  };
  modeKey: PracticeModeKey;
  questionTypeKey?: QuestionTypeKey;
  rapidFireQuestionCount?: number;
  turnBasedQuestionCount?: number;
  storyContext?: StoryOutline & {
    storyId: string;
  };
  storyPracticeSpin?: StorySpin;
  selectedQuestionContext?: SelectedQuestionContext;
  selectedQuestionQueueContext?: SelectedQuestionContext[];
  styleKey: InterviewStyleKey;
};

export type SessionLaunchRecord = {
  id: string;
  status: SessionStatus;
};

export type SessionPromptComponents = {
  mode?: Pick<PracticeMode, "description" | "key" | "name" | "promptInstructions" | "use">;
  questionType?: Pick<QuestionType, "key" | "label" | "promptInstructions">;
  style?: Pick<InterviewStyle, "description" | "key" | "label" | "promptInstructions">;
};

export type SessionHistoryItem = {
  answerEvaluations?: InterviewAnswerEvaluationRecord[];
  contextSnapshot?: SessionSetupSnapshot;
  createdAt: string;
  durationSeconds?: number;
  endedAt?: string;
  evaluation?: SessionEvaluationResult;
  evaluationError?: string;
  evaluationStatus: EvaluationStatus;
  hasEvaluation: boolean;
  id: string;
  modeKey: PracticeModeKey;
  questionTypeKey?: QuestionTypeKey;
  status: SessionStatus;
  styleKey: InterviewStyleKey;
  targetCompany: string;
  targetRole: string;
  transcript: VoiceTranscriptTurn[];
};

export type SessionStatus = "artifact_saved" | "created" | "evaluated";

type EvaluationStatus =
  | "completed"
  | "failed"
  | "not_started"
  | "pending"
  | "processing"
  | "too_short";

export type EvaluationScoreKey =
  | "confidence"
  | "clarity"
  | "relevance"
  | "impact"
  | "authenticity";

export type ProgressionEventType =
  | "debrief_completed"
  | "quest_completed"
  | "resume_uploaded"
  | "review_completed"
  | "xp_rule_awarded";

export type XpRuleConditionType =
  | "always"
  | "duration_min_seconds"
  | "debrief_created"
  | "first_practice_of_day"
  | "overall_score_min"
  | "resume_uploaded";

export type XpRuleEventType = "debrief_completed" | "resume_uploaded" | "review_completed";

export type XpRuleAwardMode = "highest_only" | "stack";

export type ProgressionXpRuleRecord = {
  active: boolean;
  awardMode: XpRuleAwardMode;
  conditionType: XpRuleConditionType;
  conditionValue: number;
  createdAt: string;
  description: string;
  displayOrder: number;
  eventType: XpRuleEventType;
  groupKey: string;
  key: string;
  label: string;
  updatedAt: string;
  xp: number;
};

export type QuestCheckType =
  | "all_modes_used"
  | "all_question_types_used"
  | "all_scores_min"
  | "avg_score_min"
  | "core_practice_paths_used"
  | "debrief_count"
  | "introduction_count"
  | "job_target_set"
  | "level_reached"
  | "mode_used"
  | "premium_practice_modes_used"
  | "question_queue_count"
  | "question_type_used"
  | "resume_uploaded"
  | "session_count"
  | "single_score_min"
  | "story_count"
  | "streak_count";

export type UserQuestRecord = {
  category: string;
  checkDimension?: string;
  checkThreshold: number;
  checkType: QuestCheckType;
  completedAt?: string;
  description: string;
  displayOrder: number;
  progress: number;
  questKey: string;
  status: "completed" | "open";
  title: string;
  xpReward: number;
};

export type ProgressionQuestRecord = Omit<
  UserQuestRecord,
  "completedAt" | "progress" | "status"
> & {
  enabled: boolean;
};

export type ProgressionSummaryRecord = {
  completedReviews: number;
  currentLevelXp: number;
  lastPracticedAt?: string;
  latestNextAction?: string;
  level: number;
  longestStreakDays: number;
  nextLevelXp: number;
  streakDays: number;
  totalXp: number;
  updatedAt: string;
  levelName?: string;
  quests?: UserQuestRecord[];
  questsCompleted?: number;
  questsTotal?: number;
  weakestScoreAverage?: number;
  weakestScoreKey?: EvaluationScoreKey;
  weakestScoreLabel?: string;
};

export type AdminProgressionSummaryRecord = ProgressionSummaryRecord & {
  userEmail?: string;
  userId: string;
};

export type ProgressionEventRecord = {
  awardKey?: string;
  createdAt: string;
  duplicateAwardCount?: number;
  eventType: ProgressionEventType;
  id: string;
  metadata?: Record<string, unknown>;
  occurredAt: string;
  sessionId?: string;
  userEmail?: string;
  userId: string;
  xp: number;
};

export type ProgressionLevelThresholdRecord = {
  createdAt: string;
  level: number;
  minTotalXp: number;
  name: string;
  updatedAt: string;
};

export type AdminUserRecord = {
  email?: string;
  emailVerified?: string;
  id: string;
  image?: string;
  name?: string;
};

export type AdminProfileRecord = {
  preferredName: string;
  resumeName?: string;
  targetCompany: string;
  targetRole: string;
  updatedAt: string;
  userEmail?: string;
  userId: string;
};

export type AdminSessionRecord = {
  createdAt: string;
  evaluationStatus: EvaluationStatus;
  id: string;
  modeKey: string;
  questionTypeKey?: string;
  status: SessionStatus;
  styleKey: string;
  targetRole: string;
  transcriptTurns: number;
  userEmail?: string;
  userId?: string;
};

export type AdminEvaluationRecord = {
  averageScore: number;
  createdAt: string;
  id: string;
  model: string;
  sessionId: string;
  status: string;
  summary: string;
  targetRole: string;
  userEmail?: string;
  userId?: string;
};

export type EvaluationScore = {
  evidence?: string;
  key: EvaluationScoreKey;
  label: string;
  nextStep?: string;
  score: number;
  summary: string;
};

export type ArchetypePerformanceResult = {
  archetypeId?: string;
  evidence: string;
  gap: string;
  nextAction: string;
  score: number;
  strength: string;
  targetSkill: string;
  title: string;
  turnCount: number;
};

export type SessionReviewDetail = {
  evidence: string[];
  focusAreas: string[];
  followUpQuestions: string[];
  practicePlan: string[];
  strengths: string[];
};

export type SessionEvaluationResult = {
  archetypePerformance?: ArchetypePerformanceResult[];
  coachingMemory?: CoachingMemorySnapshot;
  coachingInsight: string;
  reviewDetail?: SessionReviewDetail;
  nextAction: string;
  scores: EvaluationScore[];
  summary: string;
};

export type CoachingMemorySnapshot = {
  evidenceCount: number;
  growthAreas: string[];
  latestRecommendation: string;
  recurringPatterns: string[];
  strengths: string[];
  summary: string;
};

export type CoachingMemoryRecord = CoachingMemorySnapshot & {
  createdAt: string;
  lastSessionId?: string;
  updatedAt: string;
};

export type SessionDebriefResult = {
  followUpQuestion: string;
  focusAreas: string[];
  practicePlan: string[];
  strengths: string[];
  summary: string;
};

export type SessionDebriefRecord = {
  createdAt: string;
  id: string;
  model: string;
  result: SessionDebriefResult;
  sessionId: string;
  targetCompany: string;
  targetRole: string;
  updatedAt: string;
  userNote: string;
};

export type VoiceDebriefStatus = "completed";

export type VoiceDebriefRecord = {
  createdAt: string;
  durationSeconds: number;
  endedAt?: string;
  id: string;
  model: string;
  promptConfigKey?: string;
  promptConfigVersion?: number;
  sessionId: string;
  startedAt?: string;
  status: VoiceDebriefStatus;
  transcript: VoiceTranscriptTurn[];
  updatedAt: string;
  voice?: string;
};

export type VoiceSessionPhase =
  | "ready"
  | "requesting_microphone"
  | "connecting"
  | "live"
  | "ended"
  | "error";

export type VoiceTranscriptTurn = {
  answerDurationSeconds?: number;
  createdAt: string;
  id: string;
  role: "assistant" | "user";
  speaker: "Que" | "You";
  text: string;
  timingSource?: "turn_based_recording_window";
  wordCount?: number;
  wordsPerMinute?: number;
};

export type VoiceSessionEvent = {
  createdAt: string;
  id: string;
  type: string;
};

export type VoiceSessionArtifactDraft = {
  coachingTelemetry?: import("@quesiq/interview-contracts").CoachingTelemetry;
  durationSeconds?: number;
  endedAt?: string;
  endReason?: "connection_lost" | "start_failed" | "user_ended";
  events: VoiceSessionEvent[];
  metadata?: {
    inputModality?: "text_simulated_voice" | "voice";
    testTunnel?: boolean;
    testTunnelSource?: "admin_text_input";
  };
  startedAt?: string;
  transcript: VoiceTranscriptTurn[];
};

type InterviewAnswerEvaluationVerdict =
  | "below_standard"
  | "meets_standard"
  | "partial";

export type InterviewAnswerEvaluation = {
  confidence: number;
  missingAnswerElements: string[];
  referenceAnswerElementsMatched: string[];
  result: string;
  tightenUpAdvice: string[];
  verdict: InterviewAnswerEvaluationVerdict;
};

export type InterviewAnswerEvaluationRecord = {
  aiRunId?: string;
  answerTranscript: string;
  confidence: number;
  createdAt: string;
  evaluation: InterviewAnswerEvaluation;
  evaluatorModel?: string;
  evaluatorPromptKey: string;
  evaluatorPromptVersion: number;
  id: string;
  question: string;
  questionId?: string;
  sessionId: string;
  targetSkill: string;
  turnIndex: number;
};

export type PromptConfigKey =
  | "dpe_answer_evaluator_v1"
  | "interview_answer_evaluator_v1"
  | "introduction_draft"
  | "quira_support_chat"
  | "resume_summary"
  | "session_debrief"
  | "realtime_hands_free_coach"
  | "realtime_interviewer"
  | "session_evaluation"
  | "story_conversation_realtime"
  | "story_follow_up"
  | "story_outline"
  | "story_practice_evaluation"
  | "story_practice_realtime"
  | "turn_choice_router"
  | "turn_coaching_responder"
  | "turn_question_planner";

export type PromptConfigTarget =
  | "debrief"
  | "evaluation"
  | "interview"
  | "realtime"
  | "story"
  | "support"
  | "turn_based";

export type CoachingTurnState =
  | "opening_question"
  | "awaiting_answer"
  | "brief_feedback_choice"
  | "more_feedback"
  | "retry_answer"
  | "move_on"
  | "wrap_up";

export type CoachingChoiceIntent =
  | "ask_que"
  | "more_feedback"
  | "move_on"
  | "try_again"
  | "unclear";

export type PromptConfigRecord = {
  active: boolean;
  createdAt: string;
  id: string;
  instructions: string;
  key: PromptConfigKey;
  model: string;
  name: string;
  target: PromptConfigTarget;
  updatedAt: string;
  version: number;
  voice?: string;
};

export type PromptComponentRecord = {
  description?: string;
  displayName: string;
  key: string;
  promptInstructions: string;
  type: "mode" | "question_type" | "style";
};

export type AiRunRecord = {
  completedAt?: string;
  costSource: "estimated" | "exact" | "unavailable";
  durationMs?: number;
  errorMessage?: string;
  estimatedCostMicroUsd?: number;
  id: string;
  inputAudioTokens?: number;
  inputTokens?: number;
  model: string;
  outputAudioTokens?: number;
  outputTokens?: number;
  promptConfigId?: string;
  promptConfigKey?: string;
  promptConfigVersion?: number;
  promptSnapshot?: string;
  provider: "openai";
  providerRequestId?: string;
  rawJson?: Record<string, unknown>;
  runType:
    | "debrief"
    | "dpe_review"
    | "evaluation"
    | "interview_answer_evaluation"
    | "interview_transcription"
    | "interview_tts"
    | "interview_turn"
    | "interview_turn_choice_router"
    | "introduction_draft"
    | "pricing_review"
    | "quira_support"
    | "realtime"
    | "realtime_model_test"
    | "resume_summary"
    | "study_evaluate"
    | "study_import"
    | "study_tts"
    | "story_follow_up"
    | "story_outline";
  sessionId?: string;
  startedAt: string;
  status: "failed" | "started" | "succeeded";
  totalTokens?: number;
  userEmail?: string;
  userId?: string;
};

export type RealtimeSessionUsageRecord = {
  assistantTranscriptCharacters: number;
  durationSeconds: number;
  endedAt?: string;
  estimatedAudioInputTokens: number;
  estimatedAudioOutputTokens: number;
  estimatedCostMicroUsd: number | null;
  estimationMethod: string;
  id: string;
  model: string;
  pricingVersion: string;
  promptConfigKey?: string;
  promptConfigVersion?: number;
  realtimeCallId?: string;
  sessionId: string;
  startedAt?: string;
  transcriptTurns: number;
  userEmail?: string;
  userId?: string;
  userTranscriptCharacters: number;
  voice?: string;
};

export type AiPricingRecord = {
  audioBilling?: Array<{ unit: "audio_seconds" | "text_input_tokens" | "text_output_tokens" | "audio_input_tokens" | "audio_output_tokens" | "characters"; rateMicroUsd: number; rateUnits: number }>;
  active: boolean;
  cachedInputMicroUsdPerMillion?: number;
  createdAt: string;
  id: string;
  inputMicroUsdPerMillion: number;
  model: string;
  modality: "audio" | "text";
  outputMicroUsdPerMillion?: number;
  provider: "openai";
  sourceUrl: string;
  unit: "per_1m_tokens";
  updatedAt: string;
  version: string;
};

export type PricingReviewResult = {
  changes: Array<{
    field: string;
    model: string;
    modality: "audio" | "text";
    newValue?: number;
    oldValue?: number;
    verified: boolean;
  }>;
  pricing: Array<{
    cachedInputUsdPerMillion?: number;
    inputUsdPerMillion: number;
    model: string;
    modality: "audio" | "text";
    outputUsdPerMillion?: number;
    sourceUrl: string;
    verified: boolean;
  }>;
  report: string;
  sourceUrls: string[];
  status: "changes_detected" | "no_changes" | "source_unavailable";
};

export type PricingReviewRecord = {
  acceptedAt?: string;
  appliedPricingUpdates: number;
  completedAt?: string;
  createdAt: string;
  errorMessage?: string;
  id: string;
  model: string;
  providerRequestId?: string;
  result?: PricingReviewResult;
  status: "failed" | "processing" | "succeeded";
};
