import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_pages_page_layout" ADD VALUE 'standard';
  ALTER TYPE "public"."enum_pages_page_layout" ADD VALUE 'artikel';
  ALTER TYPE "public"."enum__pages_v_version_page_layout" ADD VALUE 'standard';
  ALTER TYPE "public"."enum__pages_v_version_page_layout" ADD VALUE 'artikel';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ALTER COLUMN "page_layout" SET DATA TYPE text;
  ALTER TABLE "pages" ALTER COLUMN "page_layout" SET DEFAULT 'default'::text;
  DROP TYPE "public"."enum_pages_page_layout";
  CREATE TYPE "public"."enum_pages_page_layout" AS ENUM('default', 'landing', 'full-width');
  ALTER TABLE "pages" ALTER COLUMN "page_layout" SET DEFAULT 'default'::"public"."enum_pages_page_layout";
  ALTER TABLE "pages" ALTER COLUMN "page_layout" SET DATA TYPE "public"."enum_pages_page_layout" USING "page_layout"::"public"."enum_pages_page_layout";
  ALTER TABLE "_pages_v" ALTER COLUMN "version_page_layout" SET DATA TYPE text;
  ALTER TABLE "_pages_v" ALTER COLUMN "version_page_layout" SET DEFAULT 'default'::text;
  DROP TYPE "public"."enum__pages_v_version_page_layout";
  CREATE TYPE "public"."enum__pages_v_version_page_layout" AS ENUM('default', 'landing', 'full-width');
  ALTER TABLE "_pages_v" ALTER COLUMN "version_page_layout" SET DEFAULT 'default'::"public"."enum__pages_v_version_page_layout";
  ALTER TABLE "_pages_v" ALTER COLUMN "version_page_layout" SET DATA TYPE "public"."enum__pages_v_version_page_layout" USING "version_page_layout"::"public"."enum__pages_v_version_page_layout";`)
}
