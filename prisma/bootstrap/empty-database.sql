-- Run with psql -X -v ON_ERROR_STOP=1 -f prisma/bootstrap/empty-database.sql.
-- psql 10+ is required for conditional commands; never execute this with another client.
\if :ON_ERROR_STOP
\else
\echo 'ERROR: ON_ERROR_STOP must be enabled; bootstrap aborted.'
\quit
\endif

BEGIN;
SET LOCAL search_path = public, pg_catalog;

-- All DDL below is limited to a verified empty public schema. Deployment must
-- exclude concurrent schema changes; this check cannot lock out other DDL.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'public') THEN
        RAISE EXCEPTION 'public schema does not exist';
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
    ) OR EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public' AND t.typtype IN ('e', 'd', 'c', 'r', 'm')
    ) THEN
        RAISE EXCEPTION 'public schema is not empty; bootstrap aborted';
    END IF;
END $$;

\ir legacy-schema.sql
\ir ../migrations/20261123000000_course_sections/migration.sql
\ir ../migrations/20261207000000_course_data_editor/migration.sql
\ir ../migrations/20261225000000_course_registration_url/migration.sql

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
