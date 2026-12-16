import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "prayers" ADD COLUMN "image_id" integer;
  ALTER TABLE "prayers" ADD CONSTRAINT "prayers_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "prayers_image_idx" ON "prayers" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "prayers" DROP CONSTRAINT "prayers_image_id_media_id_fk";
  
  DROP INDEX "prayers_image_idx";
  ALTER TABLE "prayers" DROP COLUMN "image_id";`)
}
