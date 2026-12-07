import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_catechism_refs" ADD COLUMN "official_url" varchar;
  ALTER TABLE "_articles_v_version_catechism_refs" ADD COLUMN "official_url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_catechism_refs" DROP COLUMN "official_url";
  ALTER TABLE "_articles_v_version_catechism_refs" DROP COLUMN "official_url";`)
}
