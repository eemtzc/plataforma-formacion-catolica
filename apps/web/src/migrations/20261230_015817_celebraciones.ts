import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_celebrations_rank" AS ENUM('SOLEMNITY', 'FEAST', 'MEMORIAL', 'OPTIONAL_MEMORIAL', 'OTHER');
  CREATE TABLE "celebrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"rank" "enum_celebrations_rank" DEFAULT 'MEMORIAL' NOT NULL,
  	"month" numeric NOT NULL,
  	"day" numeric NOT NULL,
  	"year" numeric,
  	"precept" boolean DEFAULT false,
  	"description" varchar,
  	"source" varchar NOT NULL,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "celebrations_id" integer;
  CREATE INDEX "celebrations_month_idx" ON "celebrations" USING btree ("month");
  CREATE INDEX "celebrations_day_idx" ON "celebrations" USING btree ("day");
  CREATE INDEX "celebrations_published_idx" ON "celebrations" USING btree ("published");
  CREATE INDEX "celebrations_updated_at_idx" ON "celebrations" USING btree ("updated_at");
  CREATE INDEX "celebrations_created_at_idx" ON "celebrations" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_celebrations_fk" FOREIGN KEY ("celebrations_id") REFERENCES "public"."celebrations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_celebrations_id_idx" ON "payload_locked_documents_rels" USING btree ("celebrations_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "celebrations" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "celebrations" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_celebrations_fk";
  
  DROP INDEX "payload_locked_documents_rels_celebrations_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "celebrations_id";
  DROP TYPE "public"."enum_celebrations_rank";`)
}
