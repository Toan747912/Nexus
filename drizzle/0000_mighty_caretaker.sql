CREATE SCHEMA IF NOT EXISTS "nexus";
--> statement-breakpoint
CREATE TABLE "nexus"."tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"color" varchar(32),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "nexus"."users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" varchar(160) NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "nexus"."learning_courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(240) NOT NULL,
	"description" text,
	"source_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "learning_courses_id_user_unique" UNIQUE("id","user_id")
);
--> statement-breakpoint
CREATE TABLE "nexus"."learning_subtitle_cues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"language_code" varchar(16) NOT NULL,
	"start_ms" integer NOT NULL,
	"end_ms" integer NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_cues_time_valid" CHECK ("nexus"."learning_subtitle_cues"."start_ms" >= 0 and "nexus"."learning_subtitle_cues"."end_ms" > "nexus"."learning_subtitle_cues"."start_ms")
);
--> statement-breakpoint
CREATE TABLE "nexus"."learning_videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"title" varchar(240) NOT NULL,
	"source_url" text,
	"position" integer NOT NULL,
	"duration_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "learning_videos_position_nonnegative" CHECK ("nexus"."learning_videos"."position" >= 0),
	CONSTRAINT "learning_videos_duration_nonnegative" CHECK ("nexus"."learning_videos"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "nexus"."learning_vocabulary" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"term" varchar(240) NOT NULL,
	"language_code" varchar(16) NOT NULL,
	"meaning" text,
	"example" text,
	"source_cue_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "nexus"."tags" ADD CONSTRAINT "tags_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_courses" ADD CONSTRAINT "learning_courses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_subtitle_cues" ADD CONSTRAINT "learning_subtitle_cues_video_id_learning_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "nexus"."learning_videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_videos" ADD CONSTRAINT "learning_videos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_videos" ADD CONSTRAINT "learning_videos_course_owner_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "nexus"."learning_courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_vocabulary" ADD CONSTRAINT "learning_vocabulary_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nexus"."learning_vocabulary" ADD CONSTRAINT "learning_vocabulary_source_cue_id_learning_subtitle_cues_id_fk" FOREIGN KEY ("source_cue_id") REFERENCES "nexus"."learning_subtitle_cues"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tags_user_name_active_unique" ON "nexus"."tags" USING btree ("user_id","name") WHERE "nexus"."tags"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "tags_user_active_idx" ON "nexus"."tags" USING btree ("user_id") WHERE "nexus"."tags"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "learning_courses_user_active_idx" ON "nexus"."learning_courses" USING btree ("user_id") WHERE "nexus"."learning_courses"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_cues_video_lang_start_unique" ON "nexus"."learning_subtitle_cues" USING btree ("video_id","language_code","start_ms");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_videos_course_position_active_unique" ON "nexus"."learning_videos" USING btree ("course_id","position") WHERE "nexus"."learning_videos"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "learning_videos_course_user_idx" ON "nexus"."learning_videos" USING btree ("course_id","user_id");--> statement-breakpoint
CREATE INDEX "learning_videos_user_active_idx" ON "nexus"."learning_videos" USING btree ("user_id") WHERE "nexus"."learning_videos"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "learning_vocabulary_user_active_idx" ON "nexus"."learning_vocabulary" USING btree ("user_id") WHERE "nexus"."learning_vocabulary"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "learning_vocabulary_cue_idx" ON "nexus"."learning_vocabulary" USING btree ("source_cue_id");
