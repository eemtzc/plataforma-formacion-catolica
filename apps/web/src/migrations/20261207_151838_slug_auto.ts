import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "articles_slug_idx";
  ALTER TABLE "articles_locales" ADD COLUMN "generate_slug" boolean DEFAULT true;
  ALTER TABLE "_articles_v_locales" ADD COLUMN "version_generate_slug" boolean DEFAULT true;
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles_locales" USING btree ("slug","_locale");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "articles_slug_idx";
  CREATE INDEX "articles_slug_idx" ON "articles_locales" USING btree ("slug","_locale");
  ALTER TABLE "articles_locales" DROP COLUMN "generate_slug";
  ALTER TABLE "_articles_v_locales" DROP COLUMN "version_generate_slug";`)
}
