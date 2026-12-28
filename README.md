# Robotics & IoT - HCMUS

> This app is made with 🩵 by Robotics & IoT HCMUS

## How to run

🍓 Clone this repository

```sh
git clone https://github.com/thiennbao/robotics-hcmus.git
```

🍊 Go into the repository and install dependencies

```sh
npm install
```

🍋 Create a file named `.env`

```xml
# Next app
BASE_URL=<domain_url>
POSTGRES_PRISMA_URL=<prisma_url>
JWT_KEY=<jwt_key>

# Cloudinary storage
CLOUDINARY_CLOUD_NAME=<cloud_name>
CLOUDINARY_API_KEY=<api_key>
CLOUDINARY_API_SECRET=<api_secret>
```

- `domain_url`: the url of domain for hosting this app, should use `http://localhost:3000` for local.
- `prisma_url`: postgres connect string.
- `jwt_key`: can be any string, the more complex, the better.
- `cloud_name`, `api_key`, `api_secret`: Cloudinary credentials for media storage.

🥑 Prepare the database and Prisma client

Database changes require explicit confirmation of the exact target and owner authorization.
Do not infer that a database is safe to change from an earlier observation that it was
empty. Set `POSTGRES_PRISMA_URL` in the shell to the confirmed URL; `psql` does not load
`.env`. Inspect the target schema and migration history before choosing a path. This
repository has no Prisma migration baseline: do not blindly run `prisma migrate deploy`,
reset a database, or use `prisma db push --accept-data-loss`.

**New database:** after verifying that the target PostgreSQL `public` schema is
genuinely empty and excluding concurrent schema changes, use psql 10 or newer.
Run this exact command from the repository root, as the intended object owner:

```sh
psql -X "$POSTGRES_PRISMA_URL" -v ON_ERROR_STOP=1 -f prisma/bootstrap/empty-database.sql
```

The wrapper checks for existing tables, views, materialized views, foreign tables,
sequences and user-defined types before any DDL. It runs the legacy bootstrap and
all three additive scripts in **one transaction**, then revokes table and owned-sequence
privileges from `PUBLIC` and, when present, `anon`, `authenticated`, and
`service_role`. The owner retains access. The runtime Prisma database role must
retain the privileges it needs; verify that role and effective grants before
deployment. `-X` prevents local psql startup configuration from changing script
behavior; `ON_ERROR_STOP` and psql conditional/relative-include support are required.
Do not run the individual files as a bootstrap or use a different SQL client. If
any step fails, the connection closes with the transaction uncommitted; inspect the
target before retrying. The script refuses to proceed without `ON_ERROR_STOP`;
psql's `\quit` can return success in that guard, so never omit the required flag.
This only protects the objects created by this bootstrap; every future table or
sequence needs the same privilege review and protection. Default ACLs are not changed.
Check inherited role memberships and effective access as part of deployment review.
The course-data script also revokes these privileges only on its two new child
tables when applied to an existing database; it does not mass-revoke existing
resources. Review effective privileges on existing objects separately.

**Existing database:** first take and verify a backup, inspect the actual schema and
data, and review the scripts against that schema using the controlled deployment
process. Never apply the bootstrap to it. If `Course.sections` is absent, apply the
sections script first. After confirming the new columns and tables do not already
exist and the legacy `Course.name` key is compatible, apply the course-data script:

```sh
psql "$POSTGRES_PRISMA_URL" -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261123000000_course_sections/migration.sql
psql "$POSTGRES_PRISMA_URL" -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261207000000_course_data_editor/migration.sql
psql "$POSTGRES_PRISMA_URL" -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261225000000_course_registration_url/migration.sql
```

The course-data script is deliberately not repeatable: an existing column or table
stops it rather than masking schema drift. It leaves legacy fields and the existing
registration foreign key untouched. Inspect that foreign key's actual update action
before permitting a course rename; do not assume it matches a freshly bootstrapped
database. Verify row counts, legacy values, the nullable `sections` JSONB column,
new columns, and child constraints before deploying the application. Rollback should
restore the verified backup or roll back the application while retaining additive
data; do not drop populated columns or tables.
Apply the registration URL migration only after confirming `Course.registrationUrl`
is absent, including on databases that already have the course-data editor. It adds
a nullable column without changing existing rows. Courses with no URL continue to
use the existing shared registration form; setting a URL replaces it for that course.


These SQL paths do not create Prisma migration history. Regenerate the client with
`npm run prisma:generate`. Seed only an authorized new database if desired:

```sh
npm run prisma:seed
```


🍇 Start the app

```sh
npm run dev
```

🍑 All done, your app is running at

```sh
http://localhost:3000
```

## Run with Docker

🐳 To run this app with docker, see https://hub.docker.com/r/thiennbao/robotics-hcmus for more instruction.
