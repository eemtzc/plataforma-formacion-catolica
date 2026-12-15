import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_churches_type" AS ENUM('CATHEDRAL', 'PARISH', 'MISSION', 'CHURCH');
  CREATE TYPE "public"."enum_churches_zone" AS ENUM('EL_PASO', 'WEST_TEXAS');
  CREATE TABLE "churches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"type" "enum_churches_type" DEFAULT 'PARISH' NOT NULL,
  	"zone" "enum_churches_zone",
  	"published" boolean DEFAULT true,
  	"city" varchar,
  	"address" varchar,
  	"postal_code" varchar,
  	"po_box" varchar,
  	"phone" varchar,
  	"website" varchar,
  	"pastor" varchar,
  	"vicars" varchar,
  	"schedule_text" varchar,
  	"source" varchar,
  	"last_verified_at" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "churches_id" integer;
  CREATE UNIQUE INDEX "churches_slug_idx" ON "churches" USING btree ("slug");
  CREATE INDEX "churches_type_idx" ON "churches" USING btree ("type");
  CREATE INDEX "churches_zone_idx" ON "churches" USING btree ("zone");
  CREATE INDEX "churches_published_idx" ON "churches" USING btree ("published");
  CREATE INDEX "churches_updated_at_idx" ON "churches" USING btree ("updated_at");
  CREATE INDEX "churches_created_at_idx" ON "churches" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_churches_fk" FOREIGN KEY ("churches_id") REFERENCES "public"."churches"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_churches_id_idx" ON "payload_locked_documents_rels" USING btree ("churches_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "churches" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "churches" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_churches_fk";
  
  DROP INDEX "payload_locked_documents_rels_churches_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "churches_id";
  DROP TYPE "public"."enum_churches_type";
  DROP TYPE "public"."enum_churches_zone";`)
}
