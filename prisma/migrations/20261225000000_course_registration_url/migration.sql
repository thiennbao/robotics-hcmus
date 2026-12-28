-- Existing courses retain the previous registration behavior when no URL is set.
ALTER TABLE "Course" ADD COLUMN "registrationUrl" TEXT;
