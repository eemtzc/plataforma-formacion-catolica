import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_churches_schedules_kind" ADD VALUE 'HOLY_HOUR' BEFORE 'OTHER';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "churches_schedules" ALTER COLUMN "kind" SET DATA TYPE text;
  ALTER TABLE "churches_schedules" ALTER COLUMN "kind" SET DEFAULT 'MASS'::text;
  DROP TYPE "public"."enum_churches_schedules_kind";
  CREATE TYPE "public"."enum_churches_schedules_kind" AS ENUM('MASS', 'CONFESSION', 'ADORATION', 'OTHER');
  ALTER TABLE "churches_schedules" ALTER COLUMN "kind" SET DEFAULT 'MASS'::"public"."enum_churches_schedules_kind";
  ALTER TABLE "churches_schedules" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_churches_schedules_kind" USING "kind"::"public"."enum_churches_schedules_kind";`)
}
