-- Supabase SQL Editor: run only on an empty public schema.
-- This creates schema objects only; it does not copy or seed data.
-- Exclude concurrent schema changes while running this transaction.

BEGIN;
SET LOCAL search_path = public;

-- All DDL below is limited to a verified empty public schema. Deployment must
-- exclude concurrent schema changes; this check cannot lock out other DDL.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'public') THEN
        RAISE EXCEPTION 'public schema does not exist';
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
    ) OR EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
    ) OR EXISTS (
        SELECT 1 FROM pg_proc o JOIN pg_namespace n ON n.oid = o.pronamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_operator o JOIN pg_namespace n ON n.oid = o.oprnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_collation o JOIN pg_namespace n ON n.oid = o.collnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_conversion o JOIN pg_namespace n ON n.oid = o.connamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_opclass o JOIN pg_namespace n ON n.oid = o.opcnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_opfamily o JOIN pg_namespace n ON n.oid = o.opfnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_ts_config o JOIN pg_namespace n ON n.oid = o.cfgnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_ts_dict o JOIN pg_namespace n ON n.oid = o.dictnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_ts_parser o JOIN pg_namespace n ON n.oid = o.prsnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_ts_template o JOIN pg_namespace n ON n.oid = o.tmplnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_extension o JOIN pg_namespace n ON n.oid = o.extnamespace WHERE n.nspname = 'public'
        UNION ALL SELECT 1 FROM pg_statistic_ext o JOIN pg_namespace n ON n.oid = o.stxnamespace WHERE n.nspname = 'public'
    ) THEN
        RAISE EXCEPTION 'public schema is not empty; bootstrap aborted';
    END IF;
END $$;

-- Legacy schema snapshot
CREATE TYPE "Role" AS ENUM ('ROOT', 'ADMIN');

CREATE TABLE "Banner" (
    "name" TEXT NOT NULL, "image" TEXT NOT NULL, "address" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Banner_pkey" PRIMARY KEY ("name")
);
CREATE TABLE "Activity" (
    "title" TEXT NOT NULL, "image" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Activity_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Course" (
    "name" TEXT NOT NULL, "thumbnail" TEXT NOT NULL, "brief" TEXT NOT NULL,
    "overview" TEXT NOT NULL, "organization" TEXT NOT NULL, "description" TEXT NOT NULL,
    "time" TEXT NOT NULL, "gallery" TEXT[], "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order" INTEGER NOT NULL,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("name")
);
CREATE TABLE "News" (
    "title" TEXT NOT NULL, "thumbnail" TEXT NOT NULL, "content" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "News_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Competition" (
    "title" TEXT NOT NULL, "address" TEXT NOT NULL, "description" TEXT NOT NULL,
    "thumbnail" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Competition_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Contact" (
    "title" TEXT NOT NULL, "address" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Contact_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Faq" (
    "question" TEXT NOT NULL, "answer" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Faq_pkey" PRIMARY KEY ("question")
);
CREATE TABLE "Message" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "phone" TEXT NOT NULL,
    "message" TEXT NOT NULL, "read" BOOLEAN NOT NULL DEFAULT false,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Register" (
    "id" TEXT NOT NULL, "courseId" TEXT NOT NULL, "name" TEXT NOT NULL,
    "parentName" TEXT NOT NULL, "dob" TIMESTAMP(3) NOT NULL, "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL, "time" TEXT NOT NULL, "read" BOOLEAN NOT NULL DEFAULT false,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Register_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Register_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("name") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "User" (
    "username" TEXT NOT NULL, "password" TEXT NOT NULL, "role" "Role" NOT NULL DEFAULT 'ADMIN',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("username")
);

-- Course sections migration
-- NULL keeps legacy course fields as the source until a course is edited.
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "sections" JSONB;

-- Course data editor migration
ALTER TABLE "Course"
    ADD COLUMN "layoutVersion" INTEGER,
    ADD COLUMN "subject" TEXT,
    ADD COLUMN "ageRange" TEXT,
    ADD COLUMN "duration" TEXT,
    ADD COLUMN "level" TEXT,
    ADD COLUMN "levelBars" INTEGER,
    ADD COLUMN "layoutOverview" TEXT,
    ADD COLUMN "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN "outcome" TEXT;

ALTER TABLE "Course" ADD COLUMN "registrationUrl" TEXT;

-- UUIDs are generated by Prisma; IDs are stored as text, like other Prisma UUIDs here.
CREATE TABLE "CourseTopic" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    CONSTRAINT "CourseTopic_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CourseTopic_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("name") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CourseTopic_courseId_position_key" ON "CourseTopic"("courseId", "position");

CREATE TABLE "CourseFaq" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    CONSTRAINT "CourseFaq_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CourseFaq_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("name") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Default privileges may expose newly created tables to API roles. Restrict
-- these two new tables only; leave legacy tables and default ACLs untouched.
REVOKE ALL PRIVILEGES ON TABLE "CourseTopic", "CourseFaq" FROM PUBLIC;
DO $$
DECLARE
    role_name text;
BEGIN
    FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE "CourseTopic", "CourseFaq" FROM %I', role_name);
    END LOOP;
END $$;
CREATE UNIQUE INDEX "CourseFaq_courseId_position_key" ON "CourseFaq"("courseId", "position");


-- Restrict only objects created above, not unrelated resources or default ACLs.
-- There are currently no sequences in the bootstrap, but include any sequences
-- owned by these tables so a future identity/serial column is protected too.
DO $$
DECLARE
    role_name text;
    sequence_name record;
    app_tables constant text := 'public."Banner", public."Activity", public."Course", public."News", public."Competition", public."Contact", public."Faq", public."Message", public."Register", public."User", public."CourseTopic", public."CourseFaq"';
BEGIN
    EXECUTE 'REVOKE ALL PRIVILEGES ON TABLE ' || app_tables || ' FROM PUBLIC';
    FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM %I', app_tables, role_name);
    END LOOP;
    FOR sequence_name IN
        SELECT DISTINCT ns.nspname, seq.relname
        FROM pg_class seq
        JOIN pg_namespace ns ON ns.oid = seq.relnamespace
        JOIN pg_depend dep ON dep.classid = 'pg_class'::regclass AND dep.objid = seq.oid
        JOIN pg_class tbl ON tbl.oid = dep.refobjid AND dep.refclassid = 'pg_class'::regclass
        JOIN pg_namespace tbl_ns ON tbl_ns.oid = tbl.relnamespace
        WHERE seq.relkind = 'S' AND dep.deptype IN ('a', 'i')
          AND tbl_ns.nspname = 'public'
          AND tbl.relname IN ('Banner', 'Activity', 'Course', 'News', 'Competition', 'Contact', 'Faq', 'Message', 'Register', 'User', 'CourseTopic', 'CourseFaq')
    LOOP
        EXECUTE format('REVOKE ALL PRIVILEGES ON SEQUENCE %I.%I FROM PUBLIC', sequence_name.nspname, sequence_name.relname);
        FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
            EXECUTE format('REVOKE ALL PRIVILEGES ON SEQUENCE %I.%I FROM %I', sequence_name.nspname, sequence_name.relname, role_name);
        END LOOP;
    END LOOP;
END $$;

-- PUBLIC is a pseudo-role, not a role accepted by has_*_privilege. Inspect its
-- ACL entries directly; check real API roles with has_*_privilege so inherited
-- memberships, ownership, and superuser privileges are also caught.
DO $$
DECLARE
    obj record;
    api_role record;
    privilege_name text;
BEGIN
    FOR obj IN
        SELECT c.oid, n.nspname, c.relname, c.relkind, c.relowner, c.relacl
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname IN ('Banner', 'Activity', 'Course', 'News', 'Competition', 'Contact', 'Faq', 'Message', 'Register', 'User', 'CourseTopic', 'CourseFaq')
          AND c.relkind IN ('r', 'p')
        UNION
        SELECT seq.oid, ns.nspname, seq.relname, seq.relkind, seq.relowner, seq.relacl
        FROM pg_class seq
        JOIN pg_namespace ns ON ns.oid = seq.relnamespace
        JOIN pg_depend dep ON dep.classid = 'pg_class'::regclass AND dep.objid = seq.oid
        JOIN pg_class tbl ON tbl.oid = dep.refobjid AND dep.refclassid = 'pg_class'::regclass
        JOIN pg_namespace tbl_ns ON tbl_ns.oid = tbl.relnamespace
        WHERE seq.relkind = 'S' AND dep.deptype IN ('a', 'i')
          AND tbl_ns.nspname = 'public'
          AND tbl.relname IN ('Banner', 'Activity', 'Course', 'News', 'Competition', 'Contact', 'Faq', 'Message', 'Register', 'User', 'CourseTopic', 'CourseFaq')
    LOOP
        IF EXISTS (
            SELECT 1 FROM aclexplode(COALESCE(obj.relacl, acldefault(CASE WHEN obj.relkind = 'S' THEN 'S'::"char" ELSE 'r'::"char" END, obj.relowner))) acl
            WHERE acl.grantee = 0
              AND acl.privilege_type = ANY (CASE WHEN obj.relkind = 'S'
                  THEN ARRAY['USAGE', 'SELECT', 'UPDATE']
                  ELSE ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] END)
        ) THEN
            RAISE EXCEPTION 'PUBLIC retains privileges on %.%', obj.nspname, obj.relname;
        END IF;
        FOR api_role IN SELECT oid, rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
            FOREACH privilege_name IN ARRAY CASE WHEN obj.relkind = 'S'
                THEN ARRAY['USAGE', 'SELECT', 'UPDATE']
                ELSE ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] END
            LOOP
                IF (CASE WHEN obj.relkind = 'S'
                    THEN has_sequence_privilege(api_role.oid, obj.oid, privilege_name)
                    ELSE has_table_privilege(api_role.oid, obj.oid, privilege_name) END)
                THEN
                    RAISE EXCEPTION 'Role % retains % privilege on %.%', api_role.rolname, privilege_name, obj.nspname, obj.relname;
                END IF;
            END LOOP;
        END LOOP;
    END LOOP;
END $$;
COMMIT;
