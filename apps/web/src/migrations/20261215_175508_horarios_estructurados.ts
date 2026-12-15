import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_churches_schedules_days" AS ENUM('SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT');
  CREATE TYPE "public"."enum_churches_schedules_kind" AS ENUM('MASS', 'CONFESSION', 'ADORATION', 'OTHER');
  CREATE TYPE "public"."enum_churches_schedules_frequency" AS ENUM('ALL', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'LAST');
  CREATE TYPE "public"."enum_churches_schedules_language" AS ENUM('ES', 'EN', 'BI', 'LA', 'OTHER');
  CREATE TABLE "churches_schedules_days" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_churches_schedules_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "churches_schedules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_churches_schedules_kind" DEFAULT 'MASS' NOT NULL,
  	"frequency" "enum_churches_schedules_frequency" DEFAULT 'ALL',
  	"start_time" varchar,
  	"end_time" varchar,
  	"language" "enum_churches_schedules_language",
  	"precept" boolean DEFAULT false,
  	"by_appointment" boolean DEFAULT false,
  	"note" varchar
  );
  
  ALTER TABLE "churches_schedules_days" ADD CONSTRAINT "churches_schedules_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."churches_schedules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "churches_schedules" ADD CONSTRAINT "churches_schedules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."churches"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "churches_schedules_days_order_idx" ON "churches_schedules_days" USING btree ("order");
  CREATE INDEX "churches_schedules_days_parent_idx" ON "churches_schedules_days" USING btree ("parent_id");
  CREATE INDEX "churches_schedules_order_idx" ON "churches_schedules" USING btree ("_order");
  CREATE INDEX "churches_schedules_parent_id_idx" ON "churches_schedules" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "churches_schedules_days" CASCADE;
  DROP TABLE "churches_schedules" CASCADE;
  DROP TYPE "public"."enum_churches_schedules_days";
  DROP TYPE "public"."enum_churches_schedules_kind";
  DROP TYPE "public"."enum_churches_schedules_frequency";
  DROP TYPE "public"."enum_churches_schedules_language";`)
}
