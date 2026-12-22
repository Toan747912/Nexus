CREATE TABLE "nexus"."learning_tutor_guide_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"guide" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nexus"."learning_tutor_guide_cache" ADD CONSTRAINT "learning_tutor_guide_cache_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "nexus"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_tutor_cache_user_hash_unique" ON "nexus"."learning_tutor_guide_cache" USING btree ("user_id","content_hash");
--> statement-breakpoint
GRANT SELECT, INSERT ON nexus.learning_tutor_guide_cache TO nexus_runtime;
--> statement-breakpoint
ALTER TABLE nexus.learning_tutor_guide_cache ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tutor_cache_owner ON nexus.learning_tutor_guide_cache FOR ALL TO nexus_runtime
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
