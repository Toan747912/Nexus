-- RLS owns authorization; application queries filter deleted_at IS NULL.
-- Keep deleted rows visible to their owner so soft delete and restore can UPDATE.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nexus_runtime') THEN
    CREATE ROLE nexus_runtime NOLOGIN NOBYPASSRLS;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nexus_runtime' AND rolbypassrls) THEN
    RAISE EXCEPTION 'nexus_runtime must not have BYPASSRLS';
  END IF;
END $$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA nexus TO nexus_runtime;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON
  nexus.users, nexus.tags, nexus.learning_courses, nexus.learning_videos,
  nexus.learning_subtitle_cues, nexus.learning_vocabulary TO nexus_runtime;
--> statement-breakpoint
ALTER TABLE nexus.users ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE nexus.tags ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE nexus.learning_courses ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE nexus.learning_videos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE nexus.learning_subtitle_cues ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE nexus.learning_vocabulary ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DO $$ DECLARE p record; BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'nexus' AND tablename IN
      ('users', 'tags', 'learning_courses', 'learning_videos',
       'learning_subtitle_cues', 'learning_vocabulary')
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;
--> statement-breakpoint
CREATE POLICY users_owner ON nexus.users FOR ALL TO nexus_runtime
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
--> statement-breakpoint
CREATE POLICY tags_owner ON nexus.tags FOR ALL TO nexus_runtime
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
--> statement-breakpoint
CREATE POLICY courses_owner ON nexus.learning_courses FOR ALL TO nexus_runtime
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
--> statement-breakpoint
CREATE POLICY videos_owner ON nexus.learning_videos FOR ALL TO nexus_runtime
  USING (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM nexus.learning_courses c
    WHERE c.id = course_id AND c.user_id = auth.uid() AND c.deleted_at IS NULL
  ))
  WITH CHECK (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM nexus.learning_courses c
    WHERE c.id = course_id AND c.user_id = auth.uid() AND c.deleted_at IS NULL
  ));
--> statement-breakpoint
CREATE POLICY cues_owner ON nexus.learning_subtitle_cues FOR ALL TO nexus_runtime
  USING (EXISTS (
    SELECT 1 FROM nexus.learning_videos v
    WHERE v.id = video_id AND v.user_id = auth.uid() AND v.deleted_at IS NULL
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM nexus.learning_videos v
    WHERE v.id = video_id AND v.user_id = auth.uid() AND v.deleted_at IS NULL
  ));
--> statement-breakpoint
CREATE POLICY vocabulary_owner ON nexus.learning_vocabulary FOR ALL TO nexus_runtime
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND (
    source_cue_id IS NULL OR EXISTS (
      SELECT 1 FROM nexus.learning_subtitle_cues s
      WHERE s.id = source_cue_id
    )
  ));
