-- NULL keeps legacy course fields as the source until a course is edited.
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "sections" JSONB;
