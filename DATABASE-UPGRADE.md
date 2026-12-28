# Upgrade an existing database

## Identify the database

Confirm the project, environment, host and database with the owner. Connect to that target and run this read-only query:

```sql
SELECT current_database() AS database_name, current_user AS database_user,
       inet_server_addr() AS server_address, inet_server_port() AS server_port;
SELECT
  to_regclass('public."Course"') AS course,
  EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public'
          AND table_name = 'Course' AND column_name = 'sections') AS has_sections,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public'
   AND table_name = 'Course' AND column_name IN
     ('layoutVersion', 'subject', 'ageRange', 'duration', 'level', 'levelBars',
      'layoutOverview', 'skills', 'outcome')) AS editor_columns,
  to_regclass('public."CourseTopic"') AS course_topic,
  to_regclass('public."CourseFaq"') AS course_faq;
SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public'
               AND table_name = 'Course' AND column_name = 'registrationUrl') AS has_registration_url;
```

A possible old database has `Course`, zero editor columns, and neither child table. `sections` may be absent or already present. Nine editor columns and both child tables suggest an already-upgraded database; do not apply the editor upgrade again. Any other combination, a missing `Course`, or unexpected objects indicates a partial or incompatible state: stop and investigate. These checks identify candidates only, not schema compatibility or a complete upgrade.

## Upgrade

1. Obtain the owner's authorization, confirm the target identity above, stop application writes and concurrent schema changes, and use a direct administrative connection with the required ownership and DDL privileges. Take a complete backup and verify it by restoring to an isolated database.
2. Compare the existing schema, data and migration history with `prisma/schema.prisma` and `prisma/bootstrap/legacy-schema.sql`. Review the guard in `prisma/bootstrap/supabase-course-upgrade.sql`: it checks the legacy `Course` columns and primary key, the optional nullable JSONB `sections` column, and conflicting editor objects. It does **not** validate the entire database or repair schema drift. Inspect the existing `Register.courseId` foreign key and update action before allowing course renames. Stop on any mismatch.
3. If the editor columns are absent, in the confirmed Supabase project, open the SQL Editor and execute the **entire** `prisma/bootstrap/supabase-course-upgrade.sql` file as one query. The script locks `Course` and applies both changes in one transaction; its guard rejects existing or partial editor objects. Skip this step if the editor is already installed. It does not record Prisma migration history. Do not use a reset, bootstrap, seed, or `prisma migrate deploy` on this existing database.
4. Confirm `Course.registrationUrl` is absent, then execute the entire `prisma/migrations/20261225000000_course_registration_url/migration.sql` file in the SQL Editor. It adds a nullable column and does not rewrite existing links. If the column already exists, inspect its type and nullability rather than rerunning the migration.
5. Before resuming writes, inspect the resulting schema and compare data with the backup. Verify application access: the editor script revokes privileges on the new child tables from `PUBLIC` and certain API roles, but does not change existing ACLs, default privileges, inherited access, or owner access. Regenerate the Prisma client, deploy the application and resume writes only after verification succeeds. Courses without a URL retain the existing shared registration form until a course-specific URL is saved.

On an error, unexpected schema, or uncertain outcome, stop; do not blindly rerun the non-idempotent editor migration. Roll back a failed SQL Editor transaction before reusing the session, reconnect and inspect the committed state, then resolve the issue with an owner-approved plan or restore the verified backup.
