CREATE TABLE "nexus"."learning_lesson_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"video_id" uuid NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"question_text" text NOT NULL,
	"answer_text" text NOT NULL,
	"is_correct" boolean NOT NULL,
	"feedback_vi" text NOT NULL,
	"evidence_indices" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"score" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_progress_score_range" CHECK ("nexus"."learning_lesson_progress"."score" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "nexus"."learning_lesson_progress" ADD CONSTRAINT "learning_lesson_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_lesson_progress" ADD CONSTRAINT "learning_lesson_progress_video_id_learning_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "nexus"."learning_videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_progress_user_hash_unique" ON "nexus"."learning_lesson_progress" USING btree ("user_id","content_hash");--> statement-breakpoint
CREATE INDEX "learning_progress_user_video_created_idx" ON "nexus"."learning_lesson_progress" USING btree ("user_id","video_id","created_at");
--> statement-breakpoint
GRANT SELECT, INSERT ON nexus.learning_lesson_progress TO nexus_runtime;
--> statement-breakpoint
ALTER TABLE nexus.learning_lesson_progress ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY lesson_progress_owner ON nexus.learning_lesson_progress FOR ALL TO nexus_runtime
  USING (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM nexus.learning_videos v
    WHERE v.id = video_id AND v.user_id = auth.uid() AND v.deleted_at IS NULL
  ))
  WITH CHECK (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM nexus.learning_videos v
    WHERE v.id = video_id AND v.user_id = auth.uid() AND v.deleted_at IS NULL
  ));
