CREATE TABLE "interview_recorded_transcriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "session_id" uuid REFERENCES "sessions"("id") ON DELETE CASCADE,
  "scope" text NOT NULL,
  "request_id" uuid NOT NULL,
  "audio_hash" text NOT NULL,
  "status" text NOT NULL,
  "transcript" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "interview_recorded_transcriptions_request_idx" ON "interview_recorded_transcriptions" ("user_id", "scope", "request_id");
