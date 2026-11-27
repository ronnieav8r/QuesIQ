import { sql } from "drizzle-orm";
import {
  boolean,
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type {
  EvaluationScoreKey,
  FeedbackKind,
  DiagnosticEventSeverity,
  DiagnosticEventSource,
  PricingReviewResult,
  ProgressionEventType,
  XpRuleAwardMode,
  XpRuleConditionType,
  XpRuleEventType,
  QuestCheckType,
  CoachingMemorySnapshot,
  CoachingTurnState,
  StoryPracticeCoachingEntry,
  StoryCategory,
  StoryOutline,
  SessionEvaluationResult,
  SessionDebriefResult,
  SessionSetupSnapshot,
  SessionStatus,
  VoiceDebriefStatus,
  VoiceSessionArtifactDraft,
  IntroductionPracticeCoachingEntry,
  IntroAudience,
  IntroLength,
  InterviewQuestionDifficulty,
  InterviewQuestionSource,
  PracticeModeKey,
  QuestionTypeKey,
} from "@/product/interview-types";

export const interviewCoachingOperations = pgTable("interview_coaching_operations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetId: uuid("target_id").notNull(),
  turnIndex: integer("turn_index").notNull(),
  fingerprint: text("fingerprint").notNull(),
  status: text("status").notNull().default("processing"),
  result: jsonb("result").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("interview_coaching_operation_turn").on(table.targetId, table.turnIndex)]);

export const interviewRecommendationDismissals = pgTable("interview_recommendation_dismissals", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  recommendationId: text("recommendation_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, table => [primaryKey({ columns: [table.userId, table.recommendationId] })]);

export const interviewCoachingInspections = pgTable("interview_coaching_inspections", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  execution: text("execution").notNull(),
  snapshot: jsonb("snapshot").$type<SessionSetupSnapshot>().notNull(),
  config: jsonb("config").$type<Record<string, unknown>>().notNull(),
  usePersonalContext: boolean("use_personal_context").notNull().default(false),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable("user", {
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  image: text("image"),
  name: text("name"),
});

export const accounts = pgTable(
  "account",
  {
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    id_token: text("id_token"),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    scope: text("scope"),
    session_state: text("session_state"),
    token_type: text("token_type"),
    type: text("type").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (account) => ({
    compoundKey: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  }),
);

export const authSessions = pgTable("session", {
  expires: timestamp("expires", { mode: "date" }).notNull(),
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const mobileRefreshTokens = pgTable(
  "mobile_refresh_tokens",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    familyId: uuid("family_id").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    tokenHash: text("token_hash").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (token) => ({
    familyIdx: index("mobile_refresh_tokens_family_idx").on(token.familyId),
    tokenHashIdx: uniqueIndex("mobile_refresh_tokens_token_hash_idx").on(token.tokenHash),
    userIdx: index("mobile_refresh_tokens_user_idx").on(token.userId),
  }),
);

export const platformUserProfiles = pgTable("platform_user_profiles", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  firstName: text("first_name").default("").notNull(),
  lastName: text("last_name").default("").notNull(),
  preferredName: text("preferred_name").default("").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const accountPasswordCredentials = pgTable(
  "account_password_credentials",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    passwordUpdatedAt: timestamp("password_updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (credential) => ({
    emailIdx: uniqueIndex("account_password_credentials_email_idx").on(credential.email),
  }),
);

export const accountPasswordResetTokens = pgTable(
  "account_password_reset_tokens",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    email: text("email").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    tokenHash: text("token_hash").notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (token) => ({
    emailIdx: index("account_password_reset_tokens_email_idx").on(token.email),
    tokenHashIdx: uniqueIndex("account_password_reset_tokens_token_hash_idx").on(
      token.tokenHash,
    ),
    userIdx: index("account_password_reset_tokens_user_idx").on(token.userId),
  }),
);

export const platformProductUsage = pgTable(
  "platform_product_usage",
  {
    firstUsedAt: timestamp("first_used_at", { withTimezone: true }).defaultNow().notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).defaultNow().notNull(),
    productKey: text("product_key").notNull(),
    sessionCount: integer("session_count").default(0).notNull(),
    totalActiveSeconds: integer("total_active_seconds").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (usage) => ({
    productLastUsedIdx: index("platform_product_usage_product_last_used_idx").on(
      usage.productKey,
      usage.lastUsedAt,
    ),
    userProductKey: primaryKey({
      columns: [usage.userId, usage.productKey],
    }),
  }),
);

export const platformUsageEvents = pgTable(
  "platform_usage_events",
  {
    activeSeconds: integer("active_seconds").default(0).notNull(),
    browserContext: jsonb("browser_context").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    eventType: text("event_type")
      .$type<"app_close" | "app_open" | "heartbeat">()
      .default("heartbeat")
      .notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    productKey: text("product_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (event) => ({
    createdAtIdx: index("platform_usage_events_created_at_idx").on(event.createdAt),
    productIdx: index("platform_usage_events_product_idx").on(event.productKey),
    userIdx: index("platform_usage_events_user_idx").on(event.userId),
  }),
);

export const verificationTokens = pgTable(
  "verificationToken",
  {
    expires: timestamp("expires", { mode: "date" }).notNull(),
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
  },
  (verificationToken) => ({
    compoundKey: primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  }),
);

export const sessions = pgTable("sessions", {
  practiceProvenance: text("practice_provenance").notNull().default("legacy_unknown"),
  provenanceVersion: integer("provenance_version"),
  contextSnapshot: jsonb("context_snapshot").$type<SessionSetupSnapshot>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  evaluationError: text("evaluation_error"),
  evaluationStatus: text("evaluation_status")
    .$type<"completed" | "failed" | "not_started" | "pending" | "processing" | "too_short">()
    .default("not_started")
    .notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  modeKey: text("mode_key").notNull(),
  questionTypeKey: text("question_type_key"),
  realtimeCallId: text("realtime_call_id"),
  realtimeModel: text("realtime_model"),
  realtimePromptConfigKey: text("realtime_prompt_config_key"),
  realtimePromptConfigVersion: integer("realtime_prompt_config_version"),
  realtimeVoice: text("realtime_voice"),
  selectedQuestionId: uuid("selected_question_id"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  status: text("status").$type<SessionStatus>().default("created").notNull(),
  styleKey: text("style_key").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  voiceArtifact: jsonb("voice_artifact").$type<VoiceSessionArtifactDraft>(),
});

export const practiceModes = pgTable("practice_modes", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  promptInstructions: text("prompt_instructions").default("").notNull(),
  questionTypeRequired: boolean("question_type_required").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  use: text("use").notNull(),
});

export const questionTypes = pgTable("question_types", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  promptInstructions: text("prompt_instructions").default("").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const interviewStyles = pgTable("interview_styles", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  promptInstructions: text("prompt_instructions").default("").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const interviewRuntimeConfigs = pgTable(
  "interview_runtime_configs",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    engine: text("engine").$type<"realtime" | "turn_based">().default("realtime").notNull(),
    feedbackDepth: text("feedback_depth")
      .$type<"brief" | "coaching" | "review_only">()
      .default("brief")
      .notNull(),
    maxAnswerSeconds: integer("max_answer_seconds").default(60).notNull(),
    maxDurationSeconds: integer("max_duration_seconds").default(900).notNull(),
    maxTurns: integer("max_turns").default(10).notNull(),
    modeKey: text("mode_key").primaryKey(),
    textModel: text("text_model").default("gpt-5.4-mini").notNull(),
    transcriptionModel: text("transcription_model").default("gpt-4o-mini-transcribe").notNull(),
    ttsModel: text("tts_model").default("tts-1").notNull(),
    ttsVoice: text("tts_voice").default("alloy").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (config) => ({
    engineIdx: index("interview_runtime_configs_engine_idx").on(config.engine),
  }),
);

export const interviewQuestionArchetypes = pgTable(
  "interview_question_archetypes",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficulty: text("difficulty").default("standard").notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    examples: jsonb("examples").$type<string[]>().default([]).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    modeKey: text("mode_key").notNull(),
    promptInstructions: text("prompt_instructions").default("").notNull(),
    questionTypeKey: text("question_type_key"),
    routingPurpose: text("routing_purpose").default("").notNull(),
    scoringHints: jsonb("scoring_hints").$type<string[]>().default([]).notNull(),
    targetSkill: text("target_skill").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (archetype) => ({
    modeIdx: index("interview_question_archetypes_mode_idx").on(
      archetype.modeKey,
      archetype.enabled,
    ),
  }),
);

export const interviewQuestions = pgTable(
  "interview_questions",
  {
    compatibleModes: jsonb("compatible_modes").$type<PracticeModeKey[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficulty: text("difficulty")
      .$type<InterviewQuestionDifficulty>()
      .default("standard")
      .notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    externalId: text("external_id"),
    id: uuid("id").defaultRandom().primaryKey(),
    ownerUserId: text("owner_user_id").references(() => users.id, { onDelete: "cascade" }),
    questionAudioModel: text("question_audio_model"),
    questionAudioTextHash: text("question_audio_text_hash"),
    questionAudioUrl: text("question_audio_url"),
    questionAudioVoice: text("question_audio_voice"),
    questionText: text("question_text").notNull(),
    questionTypeKey: text("question_type_key").$type<QuestionTypeKey>(),
    roleFamily: text("role_family").default("").notNull(),
    scoringHints: text("scoring_hints").default("").notNull(),
    source: text("source").$type<InterviewQuestionSource>().default("official").notNull(),
    sourceLabel: text("source_label").default("QuesIQ").notNull(),
    suggestedUse: text("suggested_use").default("").notNull(),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    targetSkill: text("target_skill").default("").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (question) => ({
    externalIdIdx: uniqueIndex("interview_questions_external_id_idx").on(question.externalId),
    ownerIdx: index("interview_questions_owner_idx").on(question.ownerUserId, question.enabled),
    sourceIdx: index("interview_questions_source_idx").on(question.source, question.enabled),
    typeIdx: index("interview_questions_type_idx").on(question.questionTypeKey, question.enabled),
  }),
);

export const interviewQuestionBookmarks = pgTable("interview_question_bookmarks", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: uuid("question_id").notNull().references(() => interviewQuestions.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [primaryKey({ columns: [table.userId, table.questionId] })]);
export const interviewQuestionQueues = pgTable("interview_question_queues", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  scope: text("scope").notNull(), questionIds: jsonb("question_ids").$type<string[]>().notNull().default([]),
  revision: integer("revision").notNull().default(0), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [primaryKey({ columns: [table.userId, table.scope] })]);

export const interviewQuestionImports = pgTable(
  "interview_question_imports",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdCount: integer("created_count").default(0).notNull(),
    errorCount: integer("error_count").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    rowCount: integer("row_count").default(0).notNull(),
    sourceLabel: text("source_label").default("QuesIQ").notNull(),
    status: text("status").$type<"failed" | "previewed" | "saved">().default("previewed").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    updatedCount: integer("updated_count").default(0).notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (questionImport) => ({
    createdAtIdx: index("interview_question_imports_created_at_idx").on(
      questionImport.createdAt,
    ),
  }),
);

export const interviewQuestionPracticeAttempts = pgTable(
  "interview_question_practice_attempts",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => interviewQuestions.id, { onDelete: "cascade" }),
    retryCount: integer("retry_count").default(0).notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"answered" | "reviewed" | "started">()
      .default("started")
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (attempt) => ({
    questionUserIdx: index("interview_question_attempts_question_user_idx").on(
      attempt.questionId,
      attempt.userId,
    ),
    sessionIdx: index("interview_question_attempts_session_idx").on(attempt.sessionId),
    sessionQuestionIdx: uniqueIndex("interview_question_attempts_session_question_idx").on(
      attempt.sessionId,
      attempt.questionId,
    ),
  }),
);

export const interviewTurnBasedTurns = pgTable(
  "interview_turn_based_turns",
  {
    answerTranscript: text("answer_transcript"),
    archetypeId: uuid("archetype_id").references(() => interviewQuestionArchetypes.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    feedback: text("feedback"),
    id: uuid("id").defaultRandom().primaryKey(),
    modeKey: text("mode_key").notNull(),
    question: text("question").notNull(),
    routingReason: text("routing_reason").default("").notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    status: text("status").$type<"failed" | "succeeded">().default("succeeded").notNull(),
    targetSkill: text("target_skill").default("").notNull(),
    turnIndex: integer("turn_index").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (turn) => ({
    sessionTurnIdx: uniqueIndex("interview_turn_based_turns_session_turn_idx").on(
      turn.sessionId,
      turn.turnIndex,
    ),
    userIdx: index("interview_turn_based_turns_user_idx").on(turn.userId),
  }),
);

export const interviewTurnPrefetches = pgTable(
  "interview_turn_prefetches",
  {
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    decision: jsonb("decision").$type<Record<string, unknown>>().default({}).notNull(),
    errorMessage: text("error_message"),
    id: uuid("id").defaultRandom().primaryKey(),
    modeKey: text("mode_key").notNull(),
    prefetchKind: text("prefetch_kind")
      .$type<"move_on_question" | "opening_question">()
      .notNull(),
    questionAudioMimeType: text("question_audio_mime_type"),
    questionAudioUrl: text("question_audio_url"),
    requestHash: text("request_hash").notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    stateKey: text("state_key").$type<CoachingTurnState>().notNull(),
    status: text("status")
      .$type<"consumed" | "discarded" | "failed" | "ready">()
      .default("ready")
      .notNull(),
    turnIndex: integer("turn_index").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (prefetch) => ({
    requestHashIdx: uniqueIndex("interview_turn_prefetches_request_hash_idx").on(
      prefetch.requestHash,
    ),
    sessionTurnIdx: index("interview_turn_prefetches_session_turn_idx").on(
      prefetch.sessionId,
      prefetch.turnIndex,
      prefetch.prefetchKind,
      prefetch.status,
    ),
    userIdx: index("interview_turn_prefetches_user_idx").on(prefetch.userId),
  }),
);

export const interviewUserArchetypePerformance = pgTable(
  "interview_user_archetype_performance",
  {
    attemptCount: integer("attempt_count").default(0).notNull(),
    averageScore: real("average_score").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    growthAreas: jsonb("growth_areas").$type<string[]>().default([]).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    lastScore: real("last_score").default(0).notNull(),
    lastSessionId: uuid("last_session_id").references(() => sessions.id, {
      onDelete: "set null",
    }),
    latestRecommendation: text("latest_recommendation").default("").notNull(),
    strengths: jsonb("strengths").$type<string[]>().default([]).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    archetypeId: uuid("archetype_id")
      .notNull()
      .references(() => interviewQuestionArchetypes.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (performance) => ({
    archetypeIdx: index("interview_user_archetype_performance_archetype_idx").on(
      performance.archetypeId,
    ),
    userArchetypeIdx: uniqueIndex(
      "interview_user_archetype_performance_user_archetype_idx",
    ).on(performance.userId, performance.archetypeId),
    userIdx: index("interview_user_archetype_performance_user_idx").on(
      performance.userId,
    ),
  }),
);

export const interviewPreparationDrafts = pgTable("interview_preparation_drafts", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  id: uuid("id").notNull(), inputHash: text("input_hash").notNull(),
  kind: text("kind").notNull(), sourceRevision: integer("source_revision").notNull(),
  status: text("status").notNull().default("pending"), result: jsonb("result").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (draft) => ({ pk: primaryKey({ columns: [draft.userId, draft.id] }) }));

export const profiles = pgTable(
  "profiles",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    activeJobTargetId: uuid("active_job_target_id"),
    preparationRevision: integer("preparation_revision").default(0).notNull(),
    resumeConfirmedAt: timestamp("resume_confirmed_at", { withTimezone: true }),
    jobDescription: text("job_description").default("").notNull(),
    preferredName: text("preferred_name").default("").notNull(),
    resumeMimeType: text("resume_mime_type"),
    resumeName: text("resume_name"),
    resumeParsedAt: timestamp("resume_parsed_at", { withTimezone: true }),
    resumeSize: integer("resume_size"),
    resumeSummary: jsonb("resume_summary").$type<Record<string, unknown>>(),
    resumeSummaryGeneratedAt: timestamp("resume_summary_generated_at", { withTimezone: true }),
    resumeSummarySourceHash: text("resume_summary_source_hash"),
    resumeSummaryVersion: integer("resume_summary_version"),
    resumeText: text("resume_text"),
    targetCompany: text("target_company").default("").notNull(),
    targetRole: text("target_role").default("").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (profile) => ({
    activeJobTargetIdx: index("profiles_active_job_target_idx").on(profile.activeJobTargetId),
    userIdIdx: uniqueIndex("profiles_user_id_idx").on(profile.userId),
  }),
);

export const jobTargets = pgTable(
  "job_targets",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    jobDescription: text("job_description").default("").notNull(),
    label: text("label").default("").notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    targetCompany: text("target_company").default("").notNull(),
    targetRole: text("target_role").default("").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (target) => ({
    lastUsedIdx: index("job_targets_last_used_idx").on(target.userId, target.lastUsedAt),
    userIdx: index("job_targets_user_idx").on(target.userId),
    userTargetIdx: uniqueIndex("job_targets_user_role_company_idx").on(
      target.userId,
      target.targetRole,
      target.targetCompany,
    ),
  }),
);

export const stories = pgTable(
  "stories",
  {
    revision: integer("revision").default(0).notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    aiAssisted: boolean("ai_assisted").default(true).notNull(),
    actions: jsonb("actions").$type<string[]>().default([]).notNull(),
    alternateSpins: jsonb("alternate_spins")
      .$type<StoryOutline["alternateSpins"]>()
      .default([])
      .notNull(),
    categories: jsonb("categories").$type<StoryCategory[]>().default([]).notNull(),
    coachNotes: jsonb("coach_notes").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    practicePrompt: text("practice_prompt").default("").notNull(),
    practiceCoaching: jsonb("practice_coaching")
      .$type<StoryPracticeCoachingEntry[]>()
      .default([])
      .notNull(),
    practiceCount: integer("practice_count").default(0).notNull(),
    rawNotes: text("raw_notes").default("").notNull(),
    result: text("result").default("").notNull(),
    situation: text("situation").default("").notNull(),
    summary: text("summary").default("").notNull(),
    task: text("task").default("").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (story) => ({
    updatedAtIdx: index("stories_updated_at_idx").on(story.updatedAt),
    userIdx: index("stories_user_idx").on(story.userId),
  }),
);

export const introductions = pgTable(
  "introductions",
  {
    revision: integer("revision").default(0).notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    aiAssisted: boolean("ai_assisted").default(true).notNull(),
    audience: text("audience").$type<IntroAudience>().default("virtual").notNull(),
    background: text("background").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    length: text("length").$type<IntroLength>().default("medium").notNull(),
    practiceCoaching: jsonb("practice_coaching")
      .$type<IntroductionPracticeCoachingEntry[]>()
      .default([])
      .notNull(),
    practiceCount: integer("practice_count").default(0).notNull(),
    proofPoint: text("proof_point").default("").notNull(),
    rawNotes: text("raw_notes").default("").notNull(),
    roleInterest: text("role_interest").default("").notNull(),
    script: text("script").default("").notNull(),
    strength: text("strength").default("").notNull(),
    title: text("title").notNull(),
    transition: text("transition").default("").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (introduction) => ({
    updatedAtIdx: index("introductions_updated_at_idx").on(introduction.updatedAt),
    userIdx: index("introductions_user_idx").on(introduction.userId),
  }),
);

export const evaluations = pgTable(
  "evaluations",
  {
    evaluationSource: text("evaluation_source").notNull().default("legacy_unknown"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    model: text("model").notNull(),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    result: jsonb("result").$type<SessionEvaluationResult>().notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    status: text("status").default("completed").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (evaluation) => ({
    sessionIdIdx: uniqueIndex("evaluations_session_id_idx").on(evaluation.sessionId),
  }),
);

export const coachingMemory = pgTable(
  "coaching_memory",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    evidenceCount: integer("evidence_count").default(0).notNull(),
    growthAreas: jsonb("growth_areas").$type<string[]>().default([]).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastSessionId: uuid("last_session_id").references(() => sessions.id, {
      onDelete: "set null",
    }),
    latestRecommendation: text("latest_recommendation").default("").notNull(),
    memory: jsonb("memory").$type<CoachingMemorySnapshot>(),
    recurringPatterns: jsonb("recurring_patterns").$type<string[]>().default([]).notNull(),
    strengths: jsonb("strengths").$type<string[]>().default([]).notNull(),
    summary: text("summary").default("").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (memory) => ({
    userIdIdx: uniqueIndex("coaching_memory_user_id_idx").on(memory.userId),
  }),
);

export const debriefs = pgTable(
  "debriefs",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    model: text("model").notNull(),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    result: jsonb("result").$type<SessionDebriefResult>().notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    userNote: text("user_note").default("").notNull(),
  },
  (debrief) => ({
    createdAtIdx: index("debriefs_created_at_idx").on(debrief.createdAt),
    sessionIdx: index("debriefs_session_idx").on(debrief.sessionId),
    userIdx: index("debriefs_user_idx").on(debrief.userId),
  }),
);

export const voiceDebriefs = pgTable(
  "voice_debriefs",
  {
    artifact: jsonb("artifact").$type<VoiceSessionArtifactDraft>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    durationSeconds: integer("duration_seconds").default(0).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    id: uuid("id").defaultRandom().primaryKey(),
    model: text("model").notNull(),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    status: text("status").$type<VoiceDebriefStatus>().default("completed").notNull(),
    transcript: jsonb("transcript")
      .$type<VoiceSessionArtifactDraft["transcript"]>()
      .default([])
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    voice: text("voice"),
  },
  (debrief) => ({
    createdAtIdx: index("voice_debriefs_created_at_idx").on(debrief.createdAt),
    sessionIdx: uniqueIndex("voice_debriefs_session_idx").on(debrief.sessionId),
    userIdx: index("voice_debriefs_user_idx").on(debrief.userId),
  }),
);

export const promptConfigs = pgTable(
  "prompt_configs",
  {
    active: boolean("active").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    id: uuid("id").defaultRandom().primaryKey(),
    instructions: text("instructions").notNull(),
    key: text("key").notNull(),
    model: text("model").notNull(),
    name: text("name").notNull(),
    target: text("target")
      .$type<
        "debrief" | "evaluation" | "interview" | "realtime" | "story" | "support" | "turn_based"
      >()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    version: integer("version").notNull(),
    voice: text("voice"),
  },
  (promptConfig) => ({
    activeIdx: index("prompt_configs_active_idx").on(
      promptConfig.key,
      promptConfig.active,
    ),
    keyVersionIdx: uniqueIndex("prompt_configs_key_version_idx").on(
      promptConfig.key,
      promptConfig.version,
    ),
  }),
);

export const aiRuns = pgTable(
  "ai_runs",
  {
    completedAt: timestamp("completed_at", { withTimezone: true }),
    costSource: text("cost_source")
      .$type<"estimated" | "exact" | "unavailable">()
      .default("unavailable")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    durationMs: integer("duration_ms"),
    errorMessage: text("error_message"),
    interviewAccounting: jsonb("interview_accounting").$type<import("@/server/interview/usage-accounting").UsageAccounting>(),
    estimatedCostMicroUsd: integer("estimated_cost_micro_usd"),
    id: uuid("id").defaultRandom().primaryKey(),
    inputAudioTokens: integer("input_audio_tokens"),
    inputTokens: integer("input_tokens"),
    model: text("model").notNull(),
    outputAudioTokens: integer("output_audio_tokens"),
    outputTokens: integer("output_tokens"),
    promptConfigId: uuid("prompt_config_id").references(() => promptConfigs.id, {
      onDelete: "set null",
    }),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    promptSnapshot: text("prompt_snapshot"),
    provider: text("provider").default("openai").notNull(),
    providerRequestId: text("provider_request_id"),
    rawJson: jsonb("raw_json").$type<Record<string, unknown>>(),
    runType: text("run_type")
      .$type<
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
        | "story_outline"
      >()
      .notNull(),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    status: text("status").$type<"failed" | "started" | "succeeded">().notNull(),
    totalTokens: integer("total_tokens"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (aiRun) => ({
    createdAtIdx: index("ai_runs_created_at_idx").on(aiRun.createdAt),
    sessionIdx: index("ai_runs_session_idx").on(aiRun.sessionId),
    promptConfigIdx: index("ai_runs_prompt_config_idx").on(aiRun.promptConfigId),
    statusIdx: index("ai_runs_status_idx").on(aiRun.status),
    typeIdx: index("ai_runs_type_idx").on(aiRun.runType),
  }),
);

export const interviewAnswerEvaluations = pgTable(
  "interview_answer_evaluations",
  {
    evaluationSource: text("evaluation_source").notNull().default("legacy_unknown"),
    aiRunId: uuid("ai_run_id").references(() => aiRuns.id, { onDelete: "set null" }),
    answerTranscript: text("answer_transcript").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    evaluationJson: jsonb("evaluation_json").$type<Record<string, unknown>>().notNull(),
    evaluatorModel: text("evaluator_model"),
    evaluatorPromptKey: text("evaluator_prompt_key").notNull(),
    evaluatorPromptVersion: integer("evaluator_prompt_version").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    providerRequestId: text("provider_request_id"),
    question: text("question").notNull(),
    questionId: uuid("question_id").references(() => interviewQuestions.id, {
      onDelete: "set null",
    }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    targetSkill: text("target_skill").default("").notNull(),
    totalTokens: integer("total_tokens"),
    turnIndex: integer("turn_index").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (evaluation) => ({
    sessionTurnIdx: uniqueIndex("interview_answer_evaluations_session_turn_idx").on(
      evaluation.sessionId,
      evaluation.turnIndex,
    ),
    userIdx: index("interview_answer_evaluations_user_idx").on(evaluation.userId),
  }),
);

export const contentStudioRuns = pgTable(
  "content_studio_runs",
  {
    adminUserId: text("admin_user_id").references(() => users.id, { onDelete: "set null" }),
    aiRunId: uuid("ai_run_id").references(() => aiRuns.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    confidence: real("confidence"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    customInstructions: text("custom_instructions"),
    draftPayload: jsonb("draft_payload").$type<Record<string, unknown>>().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    missingFields: jsonb("missing_fields").$type<string[]>().default([]).notNull(),
    pipelineKey: text("pipeline_key")
      .$type<"dpe_content" | "study_flashcards">()
      .notNull(),
    reviewerChecklist: jsonb("reviewer_checklist").$type<Record<string, unknown>>(),
    reviewerNotes: text("reviewer_notes"),
    reviewerSummary: jsonb("reviewer_summary").$type<Record<string, unknown>>(),
    sourceMetadata: jsonb("source_metadata").$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    sourceTextSnapshot: text("source_text_snapshot"),
    stage: text("stage").default("review").notNull(),
    status: text("status")
      .$type<"approved_for_publish" | "archived" | "draft_ready" | "failed" | "needs_revision">()
      .default("draft_ready")
      .notNull(),
    templateKey: text("template_key").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    warnings: jsonb("warnings").$type<string[]>().default([]).notNull(),
  },
  (run) => ({
    adminUserIdx: index("content_studio_runs_admin_user_idx").on(run.adminUserId),
    aiRunIdx: index("content_studio_runs_ai_run_idx").on(run.aiRunId),
    createdAtIdx: index("content_studio_runs_created_at_idx").on(run.createdAt),
    pipelineIdx: index("content_studio_runs_pipeline_idx").on(run.pipelineKey),
    statusIdx: index("content_studio_runs_status_idx").on(run.status),
  }),
);

export const realtimeSessionUsage = pgTable(
  "realtime_session_usage",
  {
    assistantTranscriptCharacters: integer("assistant_transcript_characters")
      .default(0)
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    durationSeconds: integer("duration_seconds").default(0).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    estimatedAudioInputTokens: integer("estimated_audio_input_tokens")
      .default(0)
      .notNull(),
    estimatedAudioOutputTokens: integer("estimated_audio_output_tokens")
      .default(0)
      .notNull(),
    estimatedCostMicroUsd: integer("estimated_cost_micro_usd"),
    estimationMethod: text("estimation_method").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    model: text("model").notNull(),
    pricingVersion: text("pricing_version").notNull(),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    realtimeCallId: text("realtime_call_id"),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    transcriptTurns: integer("transcript_turns").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    userTranscriptCharacters: integer("user_transcript_characters").default(0).notNull(),
    voice: text("voice"),
  },
  (usage) => ({
    sessionIdx: uniqueIndex("realtime_session_usage_session_idx").on(usage.sessionId),
    userIdx: index("realtime_session_usage_user_idx").on(usage.userId),
  }),
);

export const aiPricing = pgTable(
  "ai_pricing",
  {
    active: boolean("active").default(true).notNull(),
    audioBilling: jsonb("audio_billing").$type<import("@/product/interview-types").AiPricingRecord["audioBilling"]>(),
    cachedInputMicroUsdPerMillion: integer("cached_input_micro_usd_per_million"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    inputMicroUsdPerMillion: integer("input_micro_usd_per_million").notNull(),
    model: text("model").notNull(),
    modality: text("modality").$type<"audio" | "text">().notNull(),
    outputMicroUsdPerMillion: integer("output_micro_usd_per_million"),
    provider: text("provider").default("openai").notNull(),
    sourceUrl: text("source_url").notNull(),
    unit: text("unit").default("per_1m_tokens").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    version: text("version").notNull(),
  },
  (pricing) => ({
    activeIdx: index("ai_pricing_active_idx").on(
      pricing.provider,
      pricing.model,
      pricing.modality,
      pricing.active,
    ),
  }),
);

export const pricingChecks = pgTable(
  "pricing_checks",
  {
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
    detectedChange: boolean("detected_change").default(false).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    sourceHash: text("source_hash"),
    sourceUrl: text("source_url").notNull(),
    status: text("status").$type<"failed" | "succeeded">().notNull(),
    summary: text("summary").notNull(),
  },
  (check) => ({
    checkedAtIdx: index("pricing_checks_checked_at_idx").on(check.checkedAt),
  }),
);

export const pricingReviews = pgTable(
  "pricing_reviews",
  {
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    appliedPricingUpdates: integer("applied_pricing_updates").default(0).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    errorMessage: text("error_message"),
    id: uuid("id").defaultRandom().primaryKey(),
    model: text("model").notNull(),
    providerRequestId: text("provider_request_id"),
    result: jsonb("result").$type<PricingReviewResult>(),
    status: text("status").$type<"failed" | "processing" | "succeeded">().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (review) => ({
    createdAtIdx: index("pricing_reviews_created_at_idx").on(review.createdAt),
  }),
);

export const userFeedback = pgTable(
  "user_feedback",
  {
    browserLanguage: text("browser_language"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").$type<FeedbackKind>().notNull(),
    message: text("message"),
    rating: integer("rating"),
    ratingPrompt: text("rating_prompt"),
    screen: text("screen").notNull(),
    screenshotDataUrl: text("screenshot_data_url"),
    screenshotMimeType: text("screenshot_mime_type"),
    screenshotName: text("screenshot_name"),
    screenshotSize: integer("screenshot_size"),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    status: text("status")
      .$type<"new" | "reviewed" | "resolved">()
      .default("new")
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userAgent: text("user_agent"),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    viewport: text("viewport"),
  },
  (feedback) => ({
    createdAtIdx: index("user_feedback_created_at_idx").on(feedback.createdAt),
    sessionIdx: index("user_feedback_session_idx").on(feedback.sessionId),
    statusIdx: index("user_feedback_status_idx").on(feedback.status),
    userIdx: index("user_feedback_user_idx").on(feedback.userId),
  }),
);

export const quiraConversations = pgTable(
  "quira_conversations",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    product: text("product").default("shared").notNull(),
    screen: text("screen").default("unknown").notNull(),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    source: text("source").$type<"public" | "signed_in">().default("signed_in").notNull(),
    status: text("status")
      .$type<"escalated" | "open" | "resolved">()
      .default("open")
      .notNull(),
    title: text("title").default("Support chat").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (conversation) => ({
    createdAtIdx: index("quira_conversations_created_at_idx").on(conversation.createdAt),
    sessionIdx: index("quira_conversations_session_idx").on(conversation.sessionId),
    statusIdx: index("quira_conversations_status_idx").on(conversation.status),
    userIdx: index("quira_conversations_user_idx").on(conversation.userId),
  }),
);

export const quiraMessages = pgTable(
  "quira_messages",
  {
    content: text("content").notNull(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => quiraConversations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    role: text("role").$type<"assistant" | "system" | "tool" | "user">().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (message) => ({
    conversationIdx: index("quira_messages_conversation_idx").on(
      message.conversationId,
      message.createdAt,
    ),
    userIdx: index("quira_messages_user_idx").on(message.userId),
  }),
);

export const quiraToolEvents = pgTable(
  "quira_tool_events",
  {
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => quiraConversations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    errorMessage: text("error_message"),
    id: uuid("id").defaultRandom().primaryKey(),
    input: jsonb("input").$type<Record<string, unknown>>().default({}).notNull(),
    messageId: uuid("message_id").references(() => quiraMessages.id, { onDelete: "set null" }),
    output: jsonb("output").$type<Record<string, unknown>>().default({}).notNull(),
    status: text("status").$type<"failed" | "succeeded">().notNull(),
    toolName: text("tool_name").notNull(),
  },
  (event) => ({
    conversationIdx: index("quira_tool_events_conversation_idx").on(event.conversationId),
    messageIdx: index("quira_tool_events_message_idx").on(event.messageId),
    toolIdx: index("quira_tool_events_tool_idx").on(event.toolName),
  }),
);

export const quiraKnowledgeArticles = pgTable(
  "quira_knowledge_articles",
  {
    audience: text("audience").$type<"public" | "signed_in">().default("public").notNull(),
    category: text("category").default("general").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    product: text("product").default("shared").notNull(),
    published: boolean("published").default(false).notNull(),
    slug: text("slug").notNull(),
    sourceHash: text("source_hash"),
    sourcePath: text("source_path"),
    sourceType: text("source_type")
      .$type<"admin" | "docs" | "seed" | "upload">()
      .default("admin")
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    title: text("title").notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewStatus: text("review_status")
      .$type<"archived" | "draft" | "reviewed">()
      .default("draft")
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    vectorFileId: text("vector_file_id"),
    vectorSyncError: text("vector_sync_error"),
    vectorSyncStatus: text("vector_sync_status")
      .$type<"failed" | "not_synced" | "pending" | "synced">()
      .default("not_synced")
      .notNull(),
    vectorSyncedAt: timestamp("vector_synced_at", { withTimezone: true }),
  },
  (article) => ({
    productIdx: index("quira_knowledge_articles_product_idx").on(article.product),
    publishedIdx: index("quira_knowledge_articles_published_idx").on(article.published),
    archivedIdx: index("quira_knowledge_articles_archived_idx").on(article.archivedAt),
    reviewIdx: index("quira_knowledge_articles_review_idx").on(article.reviewStatus),
    slugIdx: uniqueIndex("quira_knowledge_articles_slug_idx").on(article.slug),
    vectorSyncIdx: index("quira_knowledge_articles_vector_sync_idx").on(
      article.vectorSyncStatus,
    ),
  }),
);

export const quiraKnownIssues = pgTable(
  "quira_known_issues",
  {
    adminNotes: text("admin_notes"),
    affectedScreens: jsonb("affected_screens").$type<string[]>().default([]).notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    fixedAt: timestamp("fixed_at", { withTimezone: true }),
    id: uuid("id").defaultRandom().primaryKey(),
    product: text("product").default("shared").notNull(),
    severity: text("severity")
      .$type<"critical" | "high" | "low" | "normal">()
      .default("normal")
      .notNull(),
    status: text("status")
      .$type<"archived" | "fixed" | "investigating" | "open">()
      .default("open")
      .notNull(),
    summary: text("summary").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    updatedByUserId: text("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    workaround: text("workaround"),
  },
  (issue) => ({
    productIdx: index("quira_known_issues_product_idx").on(issue.product),
    statusIdx: index("quira_known_issues_status_idx").on(issue.status),
    updatedIdx: index("quira_known_issues_updated_idx").on(issue.updatedAt),
  }),
);

export const quiraLeads = pgTable(
  "quira_leads",
  {
    conversationId: uuid("conversation_id").references(() => quiraConversations.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().default({}).notNull(),
    email: text("email"),
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name"),
    productInterest: text("product_interest").default("shared").notNull(),
    source: text("source")
      .$type<"public_chat" | "signed_in_chat">()
      .default("public_chat")
      .notNull(),
    status: text("status")
      .$type<"closed" | "contacted" | "new" | "qualified">()
      .default("new")
      .notNull(),
    summary: text("summary").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (lead) => ({
    conversationIdx: index("quira_leads_conversation_idx").on(lead.conversationId),
    createdAtIdx: index("quira_leads_created_at_idx").on(lead.createdAt),
    emailIdx: index("quira_leads_email_idx").on(lead.email),
    statusIdx: index("quira_leads_status_idx").on(lead.status),
    userIdx: index("quira_leads_user_idx").on(lead.userId),
  }),
);

export const quiraSupportCases = pgTable(
  "quira_support_cases",
  {
    assignedToUserId: text("assigned_to_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    conversationId: uuid("conversation_id").references(() => quiraConversations.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().default({}).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").$type<"bug" | "feedback" | "support">().default("support").notNull(),
    knownIssueId: uuid("known_issue_id").references(() => quiraKnownIssues.id, {
      onDelete: "set null",
    }),
    product: text("product").default("shared").notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    screen: text("screen").default("unknown").notNull(),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    severity: text("severity")
      .$type<"critical" | "high" | "low" | "normal">()
      .default("normal")
      .notNull(),
    status: text("status")
      .$type<"in_progress" | "new" | "resolved" | "triage">()
      .default("new")
      .notNull(),
    summary: text("summary").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    urgency: text("urgency").$type<"high" | "low" | "normal">().default("normal").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (supportCase) => ({
    assignedIdx: index("quira_support_cases_assigned_idx").on(supportCase.assignedToUserId),
    conversationIdx: index("quira_support_cases_conversation_idx").on(
      supportCase.conversationId,
    ),
    createdAtIdx: index("quira_support_cases_created_at_idx").on(supportCase.createdAt),
    knownIssueIdx: index("quira_support_cases_known_issue_idx").on(supportCase.knownIssueId),
    severityIdx: index("quira_support_cases_severity_idx").on(supportCase.severity),
    statusIdx: index("quira_support_cases_status_idx").on(supportCase.status),
    userIdx: index("quira_support_cases_user_idx").on(supportCase.userId),
  }),
);

export const quiraCaseEvents = pgTable(
  "quira_case_events",
  {
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    caseId: uuid("case_id")
      .notNull()
      .references(() => quiraSupportCases.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    eventType: text("event_type").notNull(),
    fromStatus: text("from_status"),
    id: uuid("id").defaultRandom().primaryKey(),
    knownIssueId: uuid("known_issue_id").references(() => quiraKnownIssues.id, {
      onDelete: "set null",
    }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    note: text("note"),
    toStatus: text("to_status"),
  },
  (event) => ({
    caseIdx: index("quira_case_events_case_idx").on(event.caseId, event.createdAt),
    knownIssueIdx: index("quira_case_events_known_issue_idx").on(event.knownIssueId),
  }),
);

export const quiraCaseTags = pgTable(
  "quira_case_tags",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => quiraSupportCases.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    id: uuid("id").defaultRandom().primaryKey(),
    tag: text("tag").notNull(),
  },
  (tag) => ({
    caseTagIdx: uniqueIndex("quira_case_tags_case_tag_idx").on(tag.caseId, tag.tag),
    tagIdx: index("quira_case_tags_tag_idx").on(tag.tag),
  }),
);

export const quiraAttachments = pgTable(
  "quira_attachments",
  {
    caseId: uuid("case_id").references(() => quiraSupportCases.id, { onDelete: "cascade" }),
    checksum: text("checksum"),
    conversationId: uuid("conversation_id").references(() => quiraConversations.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    errorMessage: text("error_message"),
    fileKey: text("file_key"),
    fileName: text("file_name"),
    fileSize: integer("file_size"),
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").$type<"file" | "screenshot">().default("screenshot").notNull(),
    messageId: uuid("message_id").references(() => quiraMessages.id, { onDelete: "set null" }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    mimeType: text("mime_type"),
    publicUrl: text("public_url"),
    status: text("status")
      .$type<"failed" | "unavailable" | "uploaded">()
      .default("uploaded")
      .notNull(),
    storageProvider: text("storage_provider").$type<"r2">().default("r2").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (attachment) => ({
    caseIdx: index("quira_attachments_case_idx").on(attachment.caseId),
    conversationIdx: index("quira_attachments_conversation_idx").on(
      attachment.conversationId,
    ),
  }),
);

export const quiraAnswerFeedback = pgTable(
  "quira_answer_feedback",
  {
    comment: text("comment"),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => quiraConversations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => quiraMessages.id, { onDelete: "cascade" }),
    rating: text("rating").$type<"helpful" | "not_helpful">().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (feedback) => ({
    conversationIdx: index("quira_answer_feedback_conversation_idx").on(
      feedback.conversationId,
    ),
    messageIdx: index("quira_answer_feedback_message_idx").on(feedback.messageId),
  }),
);

export const diagnosticEvents = pgTable(
  "diagnostic_events",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    durationMs: integer("duration_ms"),
    endpoint: text("endpoint"),
    eventType: text("event_type").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    message: text("message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    method: text("method"),
    route: text("route"),
    screen: text("screen"),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    severity: text("severity").$type<DiagnosticEventSeverity>().notNull(),
    source: text("source").$type<DiagnosticEventSource>().notNull(),
    statusCode: integer("status_code"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userAgent: text("user_agent"),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    viewport: text("viewport"),
  },
  (event) => ({
    createdAtIdx: index("diagnostic_events_created_at_idx").on(event.createdAt),
    eventTypeIdx: index("diagnostic_events_event_type_idx").on(event.eventType),
    sessionIdx: index("diagnostic_events_session_idx").on(event.sessionId),
    severityIdx: index("diagnostic_events_severity_idx").on(event.severity),
    sourceIdx: index("diagnostic_events_source_idx").on(event.source),
    userIdx: index("diagnostic_events_user_idx").on(event.userId),
  }),
);

export const progressionEvents = pgTable(
  "progression_events",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    eventType: text("event_type").$type<ProgressionEventType>().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    xp: integer("xp").default(0).notNull(),
  },
  (event) => ({
    occurredAtIdx: index("progression_events_occurred_at_idx").on(event.occurredAt),
    sessionEventIdx: index("progression_events_session_event_idx").on(
      event.sessionId,
      event.eventType,
    ),
    userIdx: index("progression_events_user_idx").on(event.userId),
  }),
);

export const progressionXpRules = pgTable("progression_xp_rules", {
  active: boolean("active").default(true).notNull(),
  awardMode: text("award_mode").$type<XpRuleAwardMode>().default("stack").notNull(),
  conditionType: text("condition_type").$type<XpRuleConditionType>().notNull(),
  conditionValue: integer("condition_value").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  eventType: text("event_type").$type<XpRuleEventType>().notNull(),
  groupKey: text("group_key").default("general").notNull(),
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xp: integer("xp").default(0).notNull(),
});

export const userProgression = pgTable(
  "user_progression",
  {
    completedReviews: integer("completed_reviews").default(0).notNull(),
    currentLevelXp: integer("current_level_xp").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticeDate: text("last_practice_date"),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    latestNextAction: text("latest_next_action"),
    level: integer("level").default(1).notNull(),
    longestStreakDays: integer("longest_streak_days").default(0).notNull(),
    nextLevelXp: integer("next_level_xp").default(300).notNull(),
    streakDays: integer("streak_days").default(0).notNull(),
    totalXp: integer("total_xp").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weakestScoreAverageTenths: integer("weakest_score_average_tenths"),
    weakestScoreKey: text("weakest_score_key").$type<EvaluationScoreKey>(),
    weakestScoreLabel: text("weakest_score_label"),
  },
  (progression) => ({
    userIdIdx: uniqueIndex("user_progression_user_id_idx").on(progression.userId),
  }),
);

export const progressionLevelThresholds = pgTable("progression_level_thresholds", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  level: integer("level").primaryKey(),
  minTotalXp: integer("min_total_xp").notNull(),
  name: text("name").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const progressionQuests = pgTable("progression_quests", {
  category: text("category").default("milestone").notNull(),
  checkDimension: text("check_dimension"),
  checkThreshold: integer("check_threshold").notNull(),
  checkType: text("check_type").$type<QuestCheckType>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xpReward: integer("xp_reward").default(0).notNull(),
});

export const userQuests = pgTable(
  "user_quests",
  {
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    progress: integer("progress").default(0).notNull(),
    questKey: text("quest_key")
      .notNull()
      .references(() => progressionQuests.key, { onDelete: "cascade" }),
    status: text("status").$type<"completed" | "open">().default("open").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (quest) => ({
    questIdx: index("user_quests_quest_idx").on(quest.questKey),
    userQuestIdx: uniqueIndex("user_quests_user_quest_idx").on(
      quest.userId,
      quest.questKey,
    ),
  }),
);

export const studyFolders = pgTable("study_folders", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const studySubjects = pgTable("study_subjects", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  parentId: uuid("parent_id"),
  slug: text("slug").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studyAudienceTags = pgTable("study_audience_tags", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  label: text("label").notNull(),
  slug: text("slug").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studyTrustedSources = pgTable("study_trusted_sources", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  domain: text("domain"),
  id: uuid("id").defaultRandom().primaryKey(),
  kind: text("kind").default("general").notNull(),
  name: text("name").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studyDecks = pgTable("study_decks", {
  cardCount: integer("card_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description"),
  examDate: timestamp("exam_date", { withTimezone: true }),
  examName: text("exam_name"),
  folderId: uuid("folder_id").references(() => studyFolders.id, { onDelete: "set null" }),
  id: uuid("id").defaultRandom().primaryKey(),
  isOfficial: boolean("is_official").default(false).notNull(),
  isPublic: boolean("is_public").default(false).notNull(),
  subject: text("subject"),
  tags: text("tags").array(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  verifiedCardCount: integer("verified_card_count").default(0).notNull(),
});

export const studyDeckStacks = pgTable(
  "study_deck_stacks",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    description: text("description"),
    id: uuid("id").defaultRandom().primaryKey(),
    isOfficial: boolean("is_official").default(false).notNull(),
    isPublic: boolean("is_public").default(false).notNull(),
    subject: text("subject"),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (stack) => ({
    officialIdx: index("study_deck_stacks_official_idx").on(stack.isOfficial),
    publicUpdatedIdx: index("study_deck_stacks_public_updated_idx").on(
      stack.isPublic,
      stack.updatedAt,
    ),
    subjectIdx: index("study_deck_stacks_subject_idx").on(stack.subject),
    userUpdatedIdx: index("study_deck_stacks_user_updated_idx").on(
      stack.userId,
      stack.updatedAt,
    ),
  }),
);

export const studyDeckStackItems = pgTable(
  "study_deck_stack_items",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deckId: uuid("deck_id")
      .notNull()
      .references(() => studyDecks.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    stackId: uuid("stack_id")
      .notNull()
      .references(() => studyDeckStacks.id, { onDelete: "cascade" }),
  },
  (item) => ({
    deckIdx: index("study_deck_stack_items_deck_idx").on(item.deckId),
    stackOrderIdx: index("study_deck_stack_items_stack_order_idx").on(
      item.stackId,
      item.sortOrder,
    ),
    stackDeckKey: primaryKey({
      columns: [item.stackId, item.deckId],
    }),
  }),
);

export const studyCanonicalCards = pgTable(
  "study_canonical_cards",
  {
    answer: text("answer").notNull(),
    canonicalStatus: text("canonical_status").notNull(),
    contentMetadata: jsonb("content_metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    explanation: text("explanation"),
    externalCardId: text("external_card_id").notNull(),
    hint: text("hint"),
    id: uuid("id").defaultRandom().primaryKey(),
    isOfficial: boolean("is_official").default(false).notNull(),
    isVerified: boolean("is_verified").default(false).notNull(),
    level: text("level"),
    question: text("question").notNull(),
    sourceLabel: text("source_label"),
    sourceMetadata: jsonb("source_metadata").$type<Record<string, unknown>>(),
    sourceUrl: text("source_url"),
    tags: text("tags").array(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    verificationMetadata: jsonb("verification_metadata").$type<Record<string, unknown>>(),
  },
  (card) => ({
    externalCardIdIdx: uniqueIndex("study_canonical_cards_external_card_id_idx").on(
      card.externalCardId,
    ),
  }),
);

export const studyCards = pgTable("study_cards", {
  answer: text("answer").notNull(),
  canonicalCardId: uuid("canonical_card_id").references(() => studyCanonicalCards.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deckId: uuid("deck_id")
    .notNull()
    .references(() => studyDecks.id, { onDelete: "cascade" }),
  dueAt: timestamp("due_at", { withTimezone: true }),
  easeFactor: real("ease_factor").default(2.5).notNull(),
  explanation: text("explanation"),
  hint: text("hint"),
  id: uuid("id").defaultRandom().primaryKey(),
  interval: integer("interval").default(1).notNull(),
  isVerified: boolean("is_verified").default(false).notNull(),
  lapses: integer("lapses").default(0).notNull(),
  level: text("level"),
  position: integer("position").default(0).notNull(),
  question: text("question").notNull(),
  questionAudioUrl: text("question_audio_url"),
  quizMcAudioUrl: text("quiz_mc_audio_url"),
  tfFalseAudioUrl: text("tf_false_audio_url"),
  tfFoilCardId: uuid("tf_foil_card_id"),
  tfTrueAudioUrl: text("tf_true_audio_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verifiedBy: text("verified_by"),
});

export const studyDeckCardMemberships = pgTable(
  "study_deck_card_memberships",
  {
    audience: text("audience"),
    canonicalCardId: uuid("canonical_card_id")
      .notNull()
      .references(() => studyCanonicalCards.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => studyCards.id, { onDelete: "cascade" }),
    certification: text("certification"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deckCardId: text("deck_card_id").notNull(),
    deckId: uuid("deck_id")
      .notNull()
      .references(() => studyDecks.id, { onDelete: "cascade" }),
    deckOrder: integer("deck_order").default(0).notNull(),
    deckTags: text("deck_tags").array(),
    id: uuid("id").defaultRandom().primaryKey(),
    originalExternalId: text("original_external_id").notNull(),
    originalFile: text("original_file"),
    overrides: jsonb("overrides").$type<Record<string, unknown>>(),
    reusePolicy: text("reuse_policy").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (membership) => ({
    cardIdx: uniqueIndex("study_deck_card_memberships_card_idx").on(membership.cardId),
    deckCanonicalIdx: uniqueIndex("study_deck_card_memberships_deck_canonical_idx").on(
      membership.deckId,
      membership.canonicalCardId,
    ),
    deckCardIdIdx: uniqueIndex("study_deck_card_memberships_deck_card_id_idx").on(
      membership.deckCardId,
    ),
    deckIdx: index("study_deck_card_memberships_deck_idx").on(membership.deckId),
  }),
);

export const studyDeckAudienceTags = pgTable(
  "study_deck_audience_tags",
  {
    audienceTagId: uuid("audience_tag_id")
      .notNull()
      .references(() => studyAudienceTags.id, { onDelete: "cascade" }),
    deckId: uuid("deck_id")
      .notNull()
      .references(() => studyDecks.id, { onDelete: "cascade" }),
  },
  (deckAudienceTags) => ({
    deckAudienceTagIdx: primaryKey({
      columns: [deckAudienceTags.deckId, deckAudienceTags.audienceTagId],
    }),
  }),
);

export const studyCardSources = pgTable("study_card_sources", {
  cardId: uuid("card_id")
    .notNull()
    .references(() => studyCards.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  sourceMetadata: jsonb("source_metadata").$type<Record<string, unknown>>(),
  sourceLabel: text("source_label"),
  sourceType: text("source_type").default("unknown").notNull(),
  sourceUrl: text("source_url"),
  trustedSourceId: uuid("trusted_source_id").references(() => studyTrustedSources.id, {
    onDelete: "set null",
  }),
});

export const studyVerifications = pgTable("study_verifications", {
  cardId: uuid("card_id")
    .notNull()
    .references(() => studyCards.id, { onDelete: "cascade" }),
  confidence: real("confidence"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  evidence: jsonb("evidence").$type<string[]>(),
  id: uuid("id").defaultRandom().primaryKey(),
  note: text("note"),
  verificationStatus: text("verification_status"),
  verifier: text("verifier"),
  verifiedByUserId: text("verified_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
});

export const studyDeckImports = pgTable("study_deck_imports", {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deckId: uuid("deck_id")
    .notNull()
    .references(() => studyDecks.id, { onDelete: "cascade" }),
  failedUrls: text("failed_urls").array(),
  id: uuid("id").defaultRandom().primaryKey(),
  importType: text("import_type").notNull(),
  sourceCount: integer("source_count").default(0).notNull(),
  sourceSummary: text("source_summary"),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
});

export const studySessions = pgTable("study_sessions", {
  cardsStudied: integer("cards_studied").default(0).notNull(),
  correctCount: integer("correct_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deckId: uuid("deck_id").references(() => studyDecks.id, { onDelete: "set null" }),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  id: uuid("id").defaultRandom().primaryKey(),
  mode: text("mode").$type<"quiz" | "truefalse" | "verbal" | "visual" | "written">().notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
});

export const studyCardAttempts = pgTable("study_card_attempts", {
  aiFeedback: text("ai_feedback"),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }).defaultNow().notNull(),
  cardId: uuid("card_id").references(() => studyCards.id, { onDelete: "set null" }),
  feedbackAudioUrl: text("feedback_audio_url"),
  id: uuid("id").defaultRandom().primaryKey(),
  isCorrect: boolean("is_correct"),
  score: real("score"),
  studySessionId: uuid("study_session_id")
    .notNull()
    .references(() => studySessions.id, { onDelete: "cascade" }),
  userResponse: text("user_response"),
  verdict: text("verdict").$type<"again" | "almost" | "correct" | "easy" | "good" | "hard" | "missed">(),
});

export const studyProgressionEvents = pgTable(
  "study_progression_events",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    eventType: text("event_type").$type<"quest_completed" | "xp_rule_awarded">().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    studyCardAttemptId: uuid("study_card_attempt_id").references(() => studyCardAttempts.id, {
      onDelete: "set null",
    }),
    studySessionId: uuid("study_session_id").references(() => studySessions.id, {
      onDelete: "set null",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    xp: integer("xp").default(0).notNull(),
  },
  (event) => ({
    attemptEventIdx: index("study_progression_events_attempt_event_idx").on(
      event.studyCardAttemptId,
      event.eventType,
    ),
    occurredAtIdx: index("study_progression_events_occurred_at_idx").on(event.occurredAt),
    sessionEventIdx: index("study_progression_events_session_event_idx").on(
      event.studySessionId,
      event.eventType,
    ),
    userIdx: index("study_progression_events_user_idx").on(event.userId),
  }),
);

export const studyXpRules = pgTable("study_xp_rules", {
  active: boolean("active").default(true).notNull(),
  awardMode: text("award_mode").$type<"highest_only" | "stack">().default("stack").notNull(),
  conditionType: text("condition_type").$type<"always" | "is_correct">().notNull(),
  conditionValue: integer("condition_value").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  eventType: text("event_type").$type<"card_rated">().notNull(),
  groupKey: text("group_key").default("general").notNull(),
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xp: integer("xp").default(0).notNull(),
});

export const studyQuests = pgTable("study_quests", {
  category: text("category").default("milestone").notNull(),
  checkDimension: text("check_dimension"),
  checkThreshold: integer("check_threshold").notNull(),
  checkType: text("check_type")
    .$type<
      | "card_attempt_count"
      | "correct_attempt_count"
      | "distinct_mode_count"
      | "streak_day_count"
      | "total_xp"
    >()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xpReward: integer("xp_reward").default(0).notNull(),
});

export const studyUserProgression = pgTable(
  "study_user_progression",
  {
    accuracyBps: integer("accuracy_bps").default(0).notNull(),
    correctAttempts: integer("correct_attempts").default(0).notNull(),
    currentLevelXp: integer("current_level_xp").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticeDate: text("last_practice_date"),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    level: integer("level").default(1).notNull(),
    longestStreakDays: integer("longest_streak_days").default(0).notNull(),
    nextLevelXp: integer("next_level_xp").default(200).notNull(),
    streakDays: integer("streak_days").default(0).notNull(),
    totalAttempts: integer("total_attempts").default(0).notNull(),
    totalXp: integer("total_xp").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (progression) => ({
    userIdIdx: uniqueIndex("study_user_progression_user_id_idx").on(progression.userId),
  }),
);

export const studyUserQuests = pgTable(
  "study_user_quests",
  {
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    progress: integer("progress").default(0).notNull(),
    questKey: text("quest_key")
      .notNull()
      .references(() => studyQuests.key, { onDelete: "cascade" }),
    status: text("status").$type<"completed" | "open">().default("open").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (quest) => ({
    questIdx: index("study_user_quests_quest_idx").on(quest.questKey),
    userQuestIdx: uniqueIndex("study_user_quests_user_quest_idx").on(quest.userId, quest.questKey),
  }),
);

export const nclexExamTracks = pgTable("nclex_exam_tracks", {
  active: boolean("active").default(true).notNull(),
  code: text("code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description"),
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const nclexClientNeedCategories = pgTable(
  "nclex_client_need_categories",
  {
    active: boolean("active").default(true).notNull(),
    code: text("code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    description: text("description"),
    displayOrder: integer("display_order").default(0).notNull(),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "cascade" }),
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (category) => ({
    trackCodeIdx: uniqueIndex("nclex_client_need_categories_track_code_idx").on(
      category.examTrackId,
      category.code,
    ),
  }),
);

export const nclexClinicalJudgmentSteps = pgTable(
  "nclex_clinical_judgment_steps",
  {
    active: boolean("active").default(true).notNull(),
    code: text("code").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    description: text("description"),
    displayOrder: integer("display_order").default(0).notNull(),
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
);

export const nclexContentVersions = pgTable(
  "nclex_content_versions",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "cascade" }),
    id: uuid("id").defaultRandom().primaryKey(),
    notes: text("notes"),
    status: text("status").default("draft").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    version: integer("version").notNull(),
  },
  (version) => ({
    trackVersionIdx: uniqueIndex("nclex_content_versions_track_version_idx").on(
      version.examTrackId,
      version.version,
    ),
  }),
);

export const nclexCaseStudies = pgTable(
  "nclex_case_studies",
  {
    active: boolean("active").default(true).notNull(),
    caseText: text("case_text").notNull(),
    clientNeedCategoryId: text("client_need_category_id").references(
      () => nclexClientNeedCategories.id,
      { onDelete: "set null" },
    ),
    contentVersionId: uuid("content_version_id").references(() => nclexContentVersions.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "cascade" }),
    id: uuid("id").defaultRandom().primaryKey(),
    reviewStatus: text("review_status").default("draft").notNull(),
    sourceReference: text("source_reference"),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (caseStudy) => ({
    trackStatusIdx: index("nclex_case_studies_track_status_idx").on(
      caseStudy.examTrackId,
      caseStudy.reviewStatus,
    ),
  }),
);

export const nclexQuestions = pgTable(
  "nclex_questions",
  {
    active: boolean("active").default(true).notNull(),
    clinicalJudgmentStepId: text("clinical_judgment_step_id").references(
      () => nclexClinicalJudgmentSteps.id,
      { onDelete: "set null" },
    ),
    clientNeedCategoryId: text("client_need_category_id")
      .notNull()
      .references(() => nclexClientNeedCategories.id, { onDelete: "restrict" }),
    concepts: text("concepts").array(),
    contentVersionId: uuid("content_version_id").references(() => nclexContentVersions.id, {
      onDelete: "set null",
    }),
    correctAnswerJson: jsonb("correct_answer_json").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficultyEstimate: real("difficulty_estimate").default(0.5).notNull(),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "cascade" }),
    explanation: text("explanation"),
    id: uuid("id").defaultRandom().primaryKey(),
    itemType: text("item_type")
      .$type<
        | "bow_tie"
        | "dropdown_cloze"
        | "highlight"
        | "matrix"
        | "multiple_choice"
        | "multiple_response"
        | "ordered_response"
      >()
      .notNull(),
    optionsJson: jsonb("options_json").$type<Record<string, unknown>>().notNull(),
    prompt: text("prompt").notNull(),
    remediation: text("remediation"),
    reviewStatus: text("review_status").default("draft").notNull(),
    scoringJson: jsonb("scoring_json").$type<Record<string, unknown>>(),
    sourceReference: text("source_reference"),
    tags: text("tags").array(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (question) => ({
    categoryIdx: index("nclex_questions_category_idx").on(question.clientNeedCategoryId),
    judgmentIdx: index("nclex_questions_judgment_idx").on(question.clinicalJudgmentStepId),
    trackStatusIdx: index("nclex_questions_track_status_idx").on(
      question.examTrackId,
      question.reviewStatus,
      question.active,
    ),
  }),
);

export const nclexCaseItems = pgTable(
  "nclex_case_items",
  {
    caseStudyId: uuid("case_study_id")
      .notNull()
      .references(() => nclexCaseStudies.id, { onDelete: "cascade" }),
    clinicalJudgmentStepId: text("clinical_judgment_step_id").references(
      () => nclexClinicalJudgmentSteps.id,
      { onDelete: "set null" },
    ),
    correctAnswerJson: jsonb("correct_answer_json").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficultyEstimate: real("difficulty_estimate").default(0.5).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    itemType: text("item_type").notNull(),
    optionsJson: jsonb("options_json").$type<Record<string, unknown>>().notNull(),
    prompt: text("prompt").notNull(),
    reviewStatus: text("review_status").default("draft").notNull(),
    scoringJson: jsonb("scoring_json").$type<Record<string, unknown>>(),
    sortOrder: integer("sort_order").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (item) => ({
    caseSortIdx: index("nclex_case_items_case_sort_idx").on(item.caseStudyId, item.sortOrder),
  }),
);

export const nclexUserProfiles = pgTable(
  "nclex_user_profiles",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    examDate: timestamp("exam_date", { withTimezone: true }),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "restrict" }),
    id: uuid("id").defaultRandom().primaryKey(),
    readinessGoal: text("readiness_goal"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (profile) => ({
    userIdx: uniqueIndex("nclex_user_profiles_user_idx").on(profile.userId),
  }),
);

export const nclexPracticeSessions = pgTable(
  "nclex_practice_sessions",
  {
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    examTrackId: text("exam_track_id")
      .notNull()
      .references(() => nclexExamTracks.id, { onDelete: "restrict" }),
    id: uuid("id").defaultRandom().primaryKey(),
    mode: text("mode")
      .$type<
        | "adaptive_readiness"
        | "category_focus"
        | "missed_question_review"
        | "ngn_case_study"
        | "weakness_remediation"
      >()
      .notNull(),
    status: text("status").default("active").notNull(),
    summaryJson: jsonb("summary_json").$type<Record<string, unknown>>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (session) => ({
    userCreatedIdx: index("nclex_practice_sessions_user_created_idx").on(
      session.userId,
      session.createdAt,
    ),
  }),
);

export const nclexSessionItems = pgTable(
  "nclex_session_items",
  {
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    categorySnapshot: jsonb("category_snapshot").$type<Record<string, unknown>>(),
    caseItemId: uuid("case_item_id").references(() => nclexCaseItems.id, {
      onDelete: "restrict",
    }),
    clinicalJudgmentSnapshot: jsonb("clinical_judgment_snapshot").$type<Record<string, unknown>>(),
    correct: boolean("correct"),
    correctnessJson: jsonb("correctness_json").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficultyAtSelection: real("difficulty_at_selection").default(0.5).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id").references(() => nclexQuestions.id, {
      onDelete: "restrict",
    }),
    score: real("score"),
    selectedAt: timestamp("selected_at", { withTimezone: true }).defaultNow().notNull(),
    selectionReason: text("selection_reason").notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => nclexPracticeSessions.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull(),
    timeSpentSeconds: integer("time_spent_seconds"),
    userAnswerJson: jsonb("user_answer_json").$type<Record<string, unknown>>(),
  },
  (item) => ({
    sessionSortIdx: uniqueIndex("nclex_session_items_session_sort_idx").on(
      item.sessionId,
      item.sortOrder,
    ),
  }),
);

export const nclexUserCategoryStats = pgTable(
  "nclex_user_category_stats",
  {
    attempts: integer("attempts").default(0).notNull(),
    clientNeedCategoryId: text("client_need_category_id")
      .notNull()
      .references(() => nclexClientNeedCategories.id, { onDelete: "cascade" }),
    correct: integer("correct").default(0).notNull(),
    lastAttemptedAt: timestamp("last_attempted_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (stat) => ({
    userCategoryIdx: uniqueIndex("nclex_user_category_stats_user_category_idx").on(
      stat.userId,
      stat.clientNeedCategoryId,
    ),
  }),
);

export const nclexUserJudgmentStepStats = pgTable(
  "nclex_user_judgment_step_stats",
  {
    attempts: integer("attempts").default(0).notNull(),
    clinicalJudgmentStepId: text("clinical_judgment_step_id")
      .notNull()
      .references(() => nclexClinicalJudgmentSteps.id, { onDelete: "cascade" }),
    correct: integer("correct").default(0).notNull(),
    lastAttemptedAt: timestamp("last_attempted_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (stat) => ({
    userStepIdx: uniqueIndex("nclex_user_judgment_step_stats_user_step_idx").on(
      stat.userId,
      stat.clinicalJudgmentStepId,
    ),
  }),
);

export const dpeProfiles = pgTable(
  "dpe_profiles",
  {
    aircraft: text("aircraft"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    flightSchool: text("flight_school"),
    id: uuid("id").defaultRandom().primaryKey(),
    instructor: text("instructor"),
    knownDpeName: text("known_dpe_name"),
    personalNotes: text("personal_notes"),
    preferredName: text("preferred_name"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weakAreaNotes: text("weak_area_notes"),
  },
  (profile) => ({
    userIdx: uniqueIndex("dpe_profiles_user_idx").on(profile.userId),
  }),
);

export const dpeCheckrideTargets = pgTable(
  "dpe_checkride_targets",
  {
    active: boolean("active").default(true).notNull(),
    aircraft: text("aircraft"),
    aircraftCategory: text("aircraft_category").notNull(),
    aircraftClass: text("aircraft_class").notNull(),
    certificate: text("certificate").notNull(),
    checkrideDate: timestamp("checkride_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    knownDpeName: text("known_dpe_name"),
    schoolContext: text("school_context"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (target) => ({
    userIdx: index("dpe_checkride_targets_user_idx").on(target.userId),
  }),
);

export const dpeCertificateTypes = pgTable("dpe_certificate_types", {
  active: boolean("active").default(true).notNull(),
  aircraftClass: text("aircraft_class"),
  category: text("category"),
  code: text("code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dpeContentVersions = pgTable(
  "dpe_content_versions",
  {
    certificateTypeId: text("certificate_type_id")
      .notNull()
      .references(() => dpeCertificateTypes.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    notes: text("notes"),
    status: text("status").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    version: integer("version").notNull(),
  },
  (version) => ({
    certificateVersionIdx: uniqueIndex("dpe_content_versions_certificate_version_idx").on(
      version.certificateTypeId,
      version.version,
    ),
    statusIdx: index("dpe_content_versions_status_idx").on(version.status),
  }),
);

export const dpeOralQuestions = pgTable(
  "dpe_oral_questions",
  {
    acsArea: text("acs_area").notNull(),
    acsElementReference: text("acs_element_reference").notNull(),
    acsElementType: text("acs_element_type").notNull(),
    acsTask: text("acs_task").notNull(),
    acsTitle: text("acs_title").notNull(),
    active: boolean("active").default(true).notNull(),
    aiContext: text("ai_context"),
    certificateTypeId: text("certificate_type_id").references(() => dpeCertificateTypes.id, {
      onDelete: "set null",
    }),
    contentVersionId: uuid("content_version_id").references(() => dpeContentVersions.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficulty: text("difficulty"),
    id: text("id").primaryKey(),
    keywords: text("keywords"),
    primarySubject: text("primary_subject"),
    questionMode: text("question_mode").notNull(),
    questionText: text("question_text").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    visualImage: text("visual_image"),
  },
  (question) => ({
    acsIdx: index("dpe_oral_questions_acs_idx").on(
      question.acsTitle,
      question.acsArea,
      question.acsTask,
    ),
    certificateAcsIdx: index("dpe_oral_questions_certificate_acs_idx").on(
      question.certificateTypeId,
      question.acsArea,
      question.acsTask,
    ),
    elementIdx: index("dpe_oral_questions_element_idx").on(question.acsElementReference),
  }),
);

export const dpeQuestionAnswerKeys = pgTable("dpe_question_answer_keys", {
  acceptableVariations: jsonb("acceptable_variations").$type<string[]>(),
  commonMisses: jsonb("common_misses").$type<string[]>(),
  correctAnswerElements: jsonb("correct_answer_elements").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  notes: text("notes"),
  questionId: text("question_id")
    .notNull()
    .references(() => dpeOralQuestions.id, { onDelete: "cascade" })
    .unique(),
  sourceReferences: jsonb("source_references").$type<string[]>(),
  status: text("status").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dpeQuestionRubrics = pgTable("dpe_question_rubrics", {
  checkrideReadiness: text("checkride_readiness").notNull(),
  communication: text("communication").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  id: uuid("id").defaultRandom().primaryKey(),
  knowledge: text("knowledge").notNull(),
  questionId: text("question_id")
    .notNull()
    .references(() => dpeOralQuestions.id, { onDelete: "cascade" })
    .unique(),
  riskManagement: text("risk_management").notNull(),
  scenarioJudgment: text("scenario_judgment").notNull(),
  scoringNotes: text("scoring_notes"),
  status: text("status").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dpeQuestionAssets = pgTable(
  "dpe_question_assets",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    instructions: text("instructions"),
    label: text("label").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    questionId: text("question_id")
      .notNull()
      .references(() => dpeOralQuestions.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    storageKey: text("storage_key"),
    transcript: text("transcript"),
    type: text("type").$type<"audio" | "chart" | "document" | "image" | "other">().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    url: text("url"),
  },
  (asset) => ({
    questionIdx: index("dpe_question_assets_question_idx").on(asset.questionId, asset.sortOrder),
  }),
);

export const dpePracticeSessions = pgTable(
  "dpe_practice_sessions",
  {
    acsArea: text("acs_area"),
    acsTask: text("acs_task"),
    acsTitle: text("acs_title").notNull(),
    certificateTypeId: text("certificate_type_id").references(() => dpeCertificateTypes.id, {
      onDelete: "set null",
    }),
    checkrideTargetId: uuid("checkride_target_id").references(() => dpeCheckrideTargets.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    id: uuid("id").defaultRandom().primaryKey(),
    mode: text("mode").notNull(),
    promptConfigKey: text("prompt_config_key"),
    promptConfigVersion: integer("prompt_config_version"),
    reviewJson: jsonb("review_json"),
    searchQuery: text("search_query"),
    selectedScopeJson: jsonb("selected_scope_json").$type<Record<string, unknown>>(),
    selectedSubjectTags: text("selected_subject_tags").array(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    status: text("status").notNull(),
    transcriptJson: jsonb("transcript_json"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (session) => ({
    acsIdx: index("dpe_practice_sessions_acs_idx").on(
      session.acsTitle,
      session.acsArea,
      session.acsTask,
    ),
    certificateModeIdx: index("dpe_practice_sessions_certificate_mode_idx").on(
      session.certificateTypeId,
      session.mode,
    ),
    userCreatedIdx: index("dpe_practice_sessions_user_created_idx").on(
      session.userId,
      session.createdAt,
    ),
  }),
);

export const dpeConcepts = pgTable(
  "dpe_concepts",
  {
    acsArea: text("acs_area").notNull(),
    acsAreaTitle: text("acs_area_title"),
    acsElementReference: text("acs_element_reference").notNull(),
    acsElementType: text("acs_element_type").notNull(),
    acsTask: text("acs_task").notNull(),
    acsTaskTitle: text("acs_task_title"),
    acsTitle: text("acs_title").notNull(),
    active: boolean("active").default(true).notNull(),
    certificateTypeId: text("certificate_type_id")
      .notNull()
      .references(() => dpeCertificateTypes.id, { onDelete: "cascade" }),
    contentVersionId: uuid("content_version_id").references(() => dpeContentVersions.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    difficulty: text("difficulty"),
    id: text("id").primaryKey(),
    reviewStatus: text("review_status").default("draft").notNull(),
    searchText: text("search_text").default("").notNull(),
    sourceStatus: text("source_status").default("missing").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (concept) => ({
    acsIdx: index("dpe_concepts_acs_idx").on(
      concept.acsTitle,
      concept.acsArea,
      concept.acsTask,
    ),
    certificateAcsIdx: index("dpe_concepts_certificate_acs_idx").on(
      concept.certificateTypeId,
      concept.acsArea,
      concept.acsTask,
    ),
    reviewStatusIdx: index("dpe_concepts_review_status_idx").on(concept.reviewStatus),
    searchIdx: index("dpe_concepts_search_idx").on(concept.searchText),
  }),
);

export const dpeConceptSources = pgTable(
  "dpe_concept_sources",
  {
    conceptId: text("concept_id")
      .notNull()
      .references(() => dpeConcepts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull(),
    notes: text("notes"),
    reference: text("reference").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    sourceUrl: text("source_url"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (source) => ({
    conceptIdx: index("dpe_concept_sources_concept_idx").on(source.conceptId, source.sortOrder),
  }),
);

export const dpeSubjectTags = pgTable(
  "dpe_subject_tags",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull(),
    slug: text("slug").notNull().unique(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (tag) => ({
    slugIdx: uniqueIndex("dpe_subject_tags_slug_idx").on(tag.slug),
  }),
);

export const dpeConceptTags = pgTable(
  "dpe_concept_tags",
  {
    conceptId: text("concept_id")
      .notNull()
      .references(() => dpeConcepts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => dpeSubjectTags.id, { onDelete: "cascade" }),
  },
  (tag) => ({
    conceptTagKey: primaryKey({
      columns: [tag.conceptId, tag.tagId],
    }),
    tagIdx: index("dpe_concept_tags_tag_idx").on(tag.tagId),
  }),
);

export const dpeQuestionVariants = pgTable(
  "dpe_question_variants",
  {
    acceptedAnswers: jsonb("accepted_answers").$type<string[]>(),
    acceptablePhrases: jsonb("acceptable_phrases").$type<string[]>(),
    active: boolean("active").default(true).notNull(),
    choicesJson: jsonb("choices_json").$type<Array<{ id: string; text: string }>>(),
    commonMisses: jsonb("common_misses").$type<string[]>(),
    conceptId: text("concept_id")
      .notNull()
      .references(() => dpeConcepts.id, { onDelete: "cascade" }),
    correctionIfFalse: text("correction_if_false"),
    correctAnswerBoolean: boolean("correct_answer_boolean"),
    correctChoiceIds: jsonb("correct_choice_ids").$type<string[]>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    debrief: text("debrief"),
    explanation: text("explanation"),
    expectedAnswerElements: jsonb("expected_answer_elements").$type<string[]>(),
    followUps: jsonb("follow_ups").$type<string[]>(),
    hintSequence: jsonb("hint_sequence").$type<string[]>(),
    id: uuid("id").defaultRandom().primaryKey(),
    idealShortAnswer: text("ideal_short_answer"),
    mode: text("mode")
      .$type<
        | "coaching"
        | "fill_blank"
        | "mock_oral"
        | "multiple_choice"
        | "rapid_fire"
        | "scenario"
        | "true_false"
      >()
      .notNull(),
    prompt: text("prompt").notNull(),
    reviewStatus: text("review_status").default("draft").notNull(),
    rubricJson: jsonb("rubric_json").$type<Record<string, unknown>>(),
    scenarioSetup: text("scenario_setup"),
    sortOrder: integer("sort_order").default(0).notNull(),
    teachingPoints: jsonb("teaching_points").$type<string[]>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (variant) => ({
    conceptModeIdx: index("dpe_question_variants_concept_mode_idx").on(
      variant.conceptId,
      variant.mode,
    ),
    modeStatusIdx: index("dpe_question_variants_mode_status_idx").on(
      variant.mode,
      variant.reviewStatus,
      variant.active,
    ),
  }),
);

export const dpeVariantAssets = pgTable(
  "dpe_variant_assets",
  {
    conceptId: text("concept_id").references(() => dpeConcepts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    instructions: text("instructions"),
    label: text("label").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    sortOrder: integer("sort_order").default(0).notNull(),
    storageKey: text("storage_key"),
    transcript: text("transcript"),
    type: text("type").$type<"audio" | "chart" | "document" | "image" | "other">().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    url: text("url"),
    variantId: uuid("variant_id").references(() => dpeQuestionVariants.id, {
      onDelete: "cascade",
    }),
  },
  (asset) => ({
    conceptIdx: index("dpe_variant_assets_concept_idx").on(asset.conceptId, asset.sortOrder),
    variantIdx: index("dpe_variant_assets_variant_idx").on(asset.variantId, asset.sortOrder),
  }),
);

export const dpeSessionVariants = pgTable(
  "dpe_session_variants",
  {
    conceptId: text("concept_id").references(() => dpeConcepts.id, { onDelete: "set null" }),
    id: uuid("id").defaultRandom().primaryKey(),
    response: text("response"),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => dpePracticeSessions.id, { onDelete: "cascade" }),
    snapshotJson: jsonb("snapshot_json").$type<Record<string, unknown>>().notNull(),
    sortOrder: integer("sort_order").notNull(),
    variantId: uuid("variant_id").references(() => dpeQuestionVariants.id, {
      onDelete: "set null",
    }),
  },
  (sessionVariant) => ({
    sessionOrderIdx: uniqueIndex("dpe_session_variants_session_order_idx").on(
      sessionVariant.sessionId,
      sessionVariant.sortOrder,
    ),
    variantIdx: index("dpe_session_variants_variant_idx").on(sessionVariant.variantId),
  }),
);

export const dpeAttempts = pgTable(
  "dpe_attempts",
  {
    aiRunId: uuid("ai_run_id").references(() => aiRuns.id, { onDelete: "set null" }),
    attemptNumber: integer("attempt_number").default(1).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deterministicScore: real("deterministic_score"),
    evaluationJson: jsonb("evaluation_json").$type<Record<string, unknown>>(),
    id: uuid("id").defaultRandom().primaryKey(),
    isCorrect: boolean("is_correct"),
    mode: text("mode").notNull(),
    selectedChoiceIds: jsonb("selected_choice_ids").$type<string[]>(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => dpePracticeSessions.id, { onDelete: "cascade" }),
    sessionVariantId: uuid("session_variant_id")
      .notNull()
      .references(() => dpeSessionVariants.id, { onDelete: "cascade" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    transcriptSource: text("transcript_source"),
    userResponseJson: jsonb("user_response_json").$type<Record<string, unknown>>(),
    userResponseText: text("user_response_text"),
    variantId: uuid("variant_id").references(() => dpeQuestionVariants.id, {
      onDelete: "set null",
    }),
  },
  (attempt) => ({
    sessionVariantAttemptIdx: index("dpe_attempts_session_variant_attempt_idx").on(
      attempt.sessionVariantId,
      attempt.attemptNumber,
    ),
    sessionSubmittedIdx: index("dpe_attempts_session_submitted_idx").on(
      attempt.sessionId,
      attempt.submittedAt,
    ),
  }),
);

export const dpeStimulusPackets = pgTable(
  "dpe_stimulus_packets",
  {
    active: boolean("active").default(true).notNull(),
    aiContext: text("ai_context").notNull(),
    assetType: text("asset_type").notNull(),
    certificateTypeId: text("certificate_type_id").references(() => dpeCertificateTypes.id, {
      onDelete: "set null",
    }),
    commonMisreads: jsonb("common_misreads").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    displayTitle: text("display_title").notNull(),
    id: text("id").primaryKey(),
    interpretationNotes: jsonb("interpretation_notes").$type<string[]>().default([]).notNull(),
    keyDetails: jsonb("key_details").$type<string[]>().default([]).notNull(),
    learnerDescription: text("learner_description").notNull(),
    reviewStatus: text("review_status").default("draft").notNull(),
    sourceLabel: text("source_label").notNull(),
    sourceReference: text("source_reference").notNull(),
    sourceUrl: text("source_url"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (packet) => ({
    certificateStatusIdx: index("dpe_stimulus_packets_certificate_status_idx").on(
      packet.certificateTypeId,
      packet.reviewStatus,
      packet.active,
    ),
  }),
);

export const dpeStimulusAssets = pgTable(
  "dpe_stimulus_assets",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    instructions: text("instructions"),
    label: text("label").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    sortOrder: integer("sort_order").default(0).notNull(),
    stimulusPacketId: text("stimulus_packet_id")
      .notNull()
      .references(() => dpeStimulusPackets.id, { onDelete: "cascade" }),
    storageKey: text("storage_key"),
    textContent: text("text_content"),
    transcript: text("transcript"),
    type: text("type").$type<"audio" | "chart" | "document" | "image" | "metar_taf" | "other" | "text">().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    url: text("url"),
  },
  (asset) => ({
    packetIdx: index("dpe_stimulus_assets_packet_idx").on(asset.stimulusPacketId, asset.sortOrder),
  }),
);

export const dpeScenarioCases = pgTable(
  "dpe_scenario_cases",
  {
    active: boolean("active").default(true).notNull(),
    aiInstructions: text("ai_instructions").notNull(),
    certificateTypeId: text("certificate_type_id").references(() => dpeCertificateTypes.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: text("id").primaryKey(),
    reviewStatus: text("review_status").default("draft").notNull(),
    summary: text("summary").notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (scenario) => ({
    certificateStatusIdx: index("dpe_scenario_cases_certificate_status_idx").on(
      scenario.certificateTypeId,
      scenario.reviewStatus,
      scenario.active,
    ),
  }),
);

export const dpeScenarioSteps = pgTable(
  "dpe_scenario_steps",
  {
    aiPrompt: text("ai_prompt").notNull(),
    conceptIds: jsonb("concept_ids").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expectedPilotActions: jsonb("expected_pilot_actions").$type<string[]>().default([]).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    riskPoints: jsonb("risk_points").$type<string[]>().default([]).notNull(),
    scenarioCaseId: text("scenario_case_id")
      .notNull()
      .references(() => dpeScenarioCases.id, { onDelete: "cascade" }),
    scenarioText: text("scenario_text").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    stimulusPacketIds: jsonb("stimulus_packet_ids").$type<string[]>().default([]).notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (step) => ({
    caseIdx: index("dpe_scenario_steps_case_idx").on(step.scenarioCaseId, step.sortOrder),
  }),
);

export const dpeScenarioCheckpoints = pgTable(
  "dpe_scenario_checkpoints",
  {
    aiEvaluationNotes: text("ai_evaluation_notes").notNull(),
    conceptIds: jsonb("concept_ids").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expectedAnswerElements: jsonb("expected_answer_elements").$type<string[]>().default([]).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    prompt: text("prompt").notNull(),
    scenarioStepId: uuid("scenario_step_id")
      .notNull()
      .references(() => dpeScenarioSteps.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    stimulusPacketIds: jsonb("stimulus_packet_ids").$type<string[]>().default([]).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (checkpoint) => ({
    stepIdx: index("dpe_scenario_checkpoints_step_idx").on(
      checkpoint.scenarioStepId,
      checkpoint.sortOrder,
    ),
  }),
);

export const dpeMockOralBlueprints = pgTable(
  "dpe_mock_oral_blueprints",
  {
    active: boolean("active").default(true).notNull(),
    aiInstructions: text("ai_instructions").notNull(),
    certificateTypeId: text("certificate_type_id").references(() => dpeCertificateTypes.id, {
      onDelete: "set null",
    }),
    conceptPool: jsonb("concept_pool").$type<string[]>().default([]).notNull(),
    coveragePolicy: jsonb("coverage_policy").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    durationMinutes: integer("duration_minutes"),
    examinerStyle: text("examiner_style").notNull(),
    id: text("id").primaryKey(),
    reviewStatus: text("review_status").default("draft").notNull(),
    scenarioPool: jsonb("scenario_pool").$type<string[]>().default([]).notNull(),
    sessionMode: text("session_mode").default("voice").notNull(),
    stimulusPacketIds: jsonb("stimulus_packet_ids").$type<string[]>().default([]).notNull(),
    title: text("title").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (blueprint) => ({
    certificateStatusIdx: index("dpe_mock_oral_blueprints_certificate_status_idx").on(
      blueprint.certificateTypeId,
      blueprint.reviewStatus,
      blueprint.active,
    ),
  }),
);

export const dpeStimulusLinks = pgTable(
  "dpe_stimulus_links",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    requiredToAnswer: boolean("required_to_answer").default(false).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    stimulusPacketId: text("stimulus_packet_id")
      .notNull()
      .references(() => dpeStimulusPackets.id, { onDelete: "cascade" }),
    targetId: text("target_id").notNull(),
    targetType: text("target_type")
      .$type<"concept" | "drill_variant" | "mock_oral_blueprint" | "scenario_case" | "scenario_step">()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    usage: text("usage"),
  },
  (link) => ({
    packetIdx: index("dpe_stimulus_links_packet_idx").on(link.stimulusPacketId, link.sortOrder),
    targetIdx: index("dpe_stimulus_links_target_idx").on(link.targetType, link.targetId),
  }),
);

export const dpeSessionQuestions = pgTable(
  "dpe_session_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => dpeOralQuestions.id, { onDelete: "restrict" }),
    response: text("response"),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => dpePracticeSessions.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull(),
  },
  (sessionQuestion) => ({
    sessionQuestionIdx: uniqueIndex("dpe_session_questions_session_question_idx").on(
      sessionQuestion.sessionId,
      sessionQuestion.questionId,
    ),
  }),
);

export const dpeAnswerAttempts = pgTable(
  "dpe_answer_attempts",
  {
    aiRunId: uuid("ai_run_id").references(() => aiRuns.id, { onDelete: "set null" }),
    attemptNumber: integer("attempt_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    evaluationJson: jsonb("evaluation_json").$type<Record<string, unknown>>().notNull(),
    evaluatorModel: text("evaluator_model"),
    evaluatorPromptKey: text("evaluator_prompt_key").notNull(),
    evaluatorPromptVersion: integer("evaluator_prompt_version").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    providerRequestId: text("provider_request_id"),
    questionId: text("question_id")
      .notNull()
      .references(() => dpeOralQuestions.id, { onDelete: "restrict" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => dpePracticeSessions.id, { onDelete: "cascade" }),
    sessionQuestionId: uuid("session_question_id")
      .notNull()
      .references(() => dpeSessionQuestions.id, { onDelete: "cascade" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    totalTokens: integer("total_tokens"),
    transcriptSource: text("transcript_source")
      .$type<"audio_transcription" | "typed_dev_recovery">()
      .notNull(),
    transcriptText: text("transcript_text").notNull(),
  },
  (attempt) => ({
    sessionQuestionAttemptIdx: index("dpe_answer_attempts_session_question_attempt_idx").on(
      attempt.sessionQuestionId,
      attempt.attemptNumber,
    ),
    sessionQuestionSubmittedIdx: index("dpe_answer_attempts_session_question_submitted_idx").on(
      attempt.sessionId,
      attempt.questionId,
      attempt.submittedAt,
    ),
  }),
);

export const dpeDiagnosticEvents = pgTable(
  "dpe_diagnostic_events",
  {
    code: text("code"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    message: text("message").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    sessionId: uuid("session_id").references(() => dpePracticeSessions.id, {
      onDelete: "set null",
    }),
    severity: text("severity").notNull(),
    surface: text("surface").notNull(),
  },
  (event) => ({
    surfaceCreatedIdx: index("dpe_diagnostic_events_surface_created_idx").on(
      event.surface,
      event.createdAt,
    ),
  }),
);

export const dpeProgressionEvents = pgTable(
  "dpe_progression_events",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    dpeSessionId: uuid("dpe_session_id").references(() => dpePracticeSessions.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").$type<"quest_completed" | "xp_rule_awarded">().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    xp: integer("xp").default(0).notNull(),
  },
  (event) => ({
    occurredAtIdx: index("dpe_progression_events_occurred_at_idx").on(event.occurredAt),
    sessionEventIdx: index("dpe_progression_events_session_event_idx").on(
      event.dpeSessionId,
      event.eventType,
    ),
    userIdx: index("dpe_progression_events_user_idx").on(event.userId),
  }),
);

export const dpeXpRules = pgTable("dpe_xp_rules", {
  active: boolean("active").default(true).notNull(),
  awardMode: text("award_mode").$type<"highest_only" | "stack">().default("stack").notNull(),
  conditionType: text("condition_type").$type<"always" | "answered_count_min" | "score_min">().notNull(),
  conditionValue: integer("condition_value").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  eventType: text("event_type").$type<"review_completed" | "session_completed">().notNull(),
  groupKey: text("group_key").default("general").notNull(),
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xp: integer("xp").default(0).notNull(),
});

export const dpeQuests = pgTable("dpe_quests", {
  category: text("category").default("milestone").notNull(),
  checkDimension: text("check_dimension"),
  checkThreshold: integer("check_threshold").notNull(),
  checkType: text("check_type")
    .$type<
      | "answered_prompt_count"
      | "checkride_target_set"
      | "completed_session_count"
      | "reviewed_session_count"
      | "score_min"
      | "unique_area_task_count"
      | "weak_focus_resolved_count"
    >()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  description: text("description").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  xpReward: integer("xp_reward").default(0).notNull(),
});

export const dpeUserProgression = pgTable(
  "dpe_user_progression",
  {
    answeredPrompts: integer("answered_prompts").default(0).notNull(),
    completedSessions: integer("completed_sessions").default(0).notNull(),
    currentLevelXp: integer("current_level_xp").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastPracticeDate: text("last_practice_date"),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
    level: integer("level").default(1).notNull(),
    longestStreakDays: integer("longest_streak_days").default(0).notNull(),
    nextLevelXp: integer("next_level_xp").default(250).notNull(),
    readinessScoreBps: integer("readiness_score_bps").default(0).notNull(),
    reviewedSessions: integer("reviewed_sessions").default(0).notNull(),
    streakDays: integer("streak_days").default(0).notNull(),
    totalXp: integer("total_xp").default(0).notNull(),
    uniqueAreaTasks: integer("unique_area_tasks").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (progression) => ({
    userIdIdx: uniqueIndex("dpe_user_progression_user_id_idx").on(progression.userId),
  }),
);

export const dpeUserQuests = pgTable(
  "dpe_user_quests",
  {
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    progress: integer("progress").default(0).notNull(),
    questKey: text("quest_key")
      .notNull()
      .references(() => dpeQuests.key, { onDelete: "cascade" }),
    status: text("status").$type<"completed" | "open">().default("open").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (quest) => ({
    questIdx: index("dpe_user_quests_quest_idx").on(quest.questKey),
    userQuestIdx: uniqueIndex("dpe_user_quests_user_quest_idx").on(quest.userId, quest.questKey),
  }),
);


export const interviewBudgetReservations = pgTable("interview_budget_reservations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }),
  operationId: text("operation_id").notNull().unique(),
  runId: uuid("run_id").references(() => aiRuns.id, { onDelete: "set null" }),
  kind: text("kind").notNull(),
  reservedMicroUsd: bigint("reserved_micro_usd", { mode: "number" }).notNull(),
  settledMicroUsd: bigint("settled_micro_usd", { mode: "number" }),
  status: text("status").notNull().default("reserved"),
  synthetic: boolean("synthetic").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [index("interview_budget_owner").on(table.userId, table.createdAt)]);
export const interviewLiveLeases = pgTable("interview_live_leases", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").notNull().unique().references(() => sessions.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const interviewBudgetBlocks = pgTable("interview_budget_blocks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  synthetic: boolean("synthetic").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const interviewTranscriptionConnections = pgTable("interview_transcription_connections", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  runId: uuid("run_id").notNull().unique().references(() => aiRuns.id, { onDelete: "cascade" }),
  reservationId: uuid("reservation_id").notNull().references(() => interviewBudgetReservations.id),
  providerCallId: text("provider_call_id").unique(),
  state: text("state").notNull().default("connecting"),
  deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
  supervisedAt: timestamp("supervised_at", { withTimezone: true }).notNull().defaultNow(),
  stopReason: text("stop_reason"),
  terminationAttempts: integer("termination_attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  synthetic: boolean("synthetic").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [uniqueIndex("interview_transcription_one_open").on(table.sessionId).where(sql`${table.state} <> 'stopped'`)]);

export const interviewRecordedTranscriptions = pgTable("interview_recorded_transcriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "cascade" }),
  scope: text("scope").notNull(),
  requestId: uuid("request_id").notNull(),
  audioHash: text("audio_hash").notNull(),
  status: text("status").$type<"processing" | "completed" | "uncertain">().notNull(),
  transcript: text("transcript"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, table => ({ requestIdx: uniqueIndex("interview_recorded_transcriptions_request_idx").on(table.userId, table.scope, table.requestId) }));
