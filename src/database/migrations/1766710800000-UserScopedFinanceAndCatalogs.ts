import type { MigrationInterface, QueryRunner } from 'typeorm';
import { CATEGORY_CATALOG, PAYMENT_METHOD_CATALOG } from '../catalogs.js';

export class UserScopedFinanceAndCatalogs1766710800000 implements MigrationInterface {
  name = 'UserScopedFinanceAndCatalogs1766710800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "payment_methods" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(32) NOT NULL,
        "name" character varying(100) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payment_methods_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_payment_methods_code" UNIQUE ("code")
      )
    `);

    for (const method of PAYMENT_METHOD_CATALOG) {
      await queryRunner.query(
        `INSERT INTO "payment_methods" ("code", "name") VALUES ($1, $2) ON CONFLICT ("code") DO NOTHING`,
        [method.code, method.name],
      );
    }

    for (const category of CATEGORY_CATALOG) {
      await queryRunner.query(
        `INSERT INTO "categories" ("name", "color") VALUES ($1, $2) ON CONFLICT ("name") DO NOTHING`,
        [category.name, category.color],
      );
    }

    await queryRunner.query(
      `ALTER TABLE "categories" DROP CONSTRAINT "CHK_categories_limit_positive"`,
    );
    await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "monthly_limit_cents"`);

    await queryRunner.query(`ALTER TABLE "salaries" ADD COLUMN "user_id" uuid`);
    await queryRunner.query(`
      UPDATE "salaries"
      SET "user_id" = (SELECT "id" FROM "users" ORDER BY "created_at" ASC LIMIT 1)
      WHERE "user_id" IS NULL
    `);
    await queryRunner.query(`DELETE FROM "salaries" WHERE "user_id" IS NULL`);
    await queryRunner.query(`ALTER TABLE "salaries" ALTER COLUMN "user_id" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "salaries" DROP CONSTRAINT "UQ_salaries_month"`);
    await queryRunner.query(`
      ALTER TABLE "salaries"
      ADD CONSTRAINT "UQ_salaries_user_month" UNIQUE ("user_id", "month")
    `);
    await queryRunner.query(`
      ALTER TABLE "salaries"
      ADD CONSTRAINT "FK_salaries_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`CREATE INDEX "idx_salaries_user_id" ON "salaries" ("user_id")`);

    await queryRunner.query(`ALTER TABLE "expenses" ADD COLUMN "user_id" uuid`);
    await queryRunner.query(`ALTER TABLE "expenses" ADD COLUMN "payment_method_id" uuid`);
    await queryRunner.query(`
      UPDATE "expenses"
      SET "user_id" = (SELECT "id" FROM "users" ORDER BY "created_at" ASC LIMIT 1)
      WHERE "user_id" IS NULL
    `);
    await queryRunner.query(`
      UPDATE "expenses" AS e
      SET "payment_method_id" = pm."id"
      FROM "payment_methods" AS pm
      WHERE pm."code" = e."payment_method"
    `);
    await queryRunner.query(`
      UPDATE "expenses"
      SET "payment_method_id" = (SELECT "id" FROM "payment_methods" WHERE "code" = 'OTHER')
      WHERE "payment_method_id" IS NULL
    `);
    await queryRunner.query(`DELETE FROM "expenses" WHERE "user_id" IS NULL`);
    await queryRunner.query(`ALTER TABLE "expenses" ALTER COLUMN "user_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "expenses" ALTER COLUMN "payment_method_id" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "payment_method"`);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_payment_method"
      FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_expenses_user_date" ON "expenses" ("user_id", "date")`,
    );

    await queryRunner.query(
      `ALTER TABLE "public"."payment_methods" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          REVOKE ALL ON TABLE "public"."payment_methods" FROM anon;
        END IF;
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
          REVOKE ALL ON TABLE "public"."payment_methods" FROM authenticated;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."payment_methods" DISABLE ROW LEVEL SECURITY`,
    );

    await queryRunner.query(`DROP INDEX "public"."idx_expenses_user_date"`);
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_payment_method"`,
    );
    await queryRunner.query(`ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_user"`);
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD COLUMN "payment_method" character varying(32)`,
    );
    await queryRunner.query(`
      UPDATE "expenses" AS e
      SET "payment_method" = pm."code"
      FROM "payment_methods" AS pm
      WHERE pm."id" = e."payment_method_id"
    `);
    await queryRunner.query(
      `UPDATE "expenses" SET "payment_method" = 'OTHER' WHERE "payment_method" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ALTER COLUMN "payment_method" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "payment_method_id"`);
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "user_id"`);

    await queryRunner.query(`DROP INDEX "public"."idx_salaries_user_id"`);
    await queryRunner.query(`ALTER TABLE "salaries" DROP CONSTRAINT "FK_salaries_user"`);
    await queryRunner.query(
      `ALTER TABLE "salaries" DROP CONSTRAINT "UQ_salaries_user_month"`,
    );
    await queryRunner.query(`ALTER TABLE "salaries" DROP COLUMN "user_id"`);
    await queryRunner.query(`
      ALTER TABLE "salaries" ADD CONSTRAINT "UQ_salaries_month" UNIQUE ("month")
    `);

    await queryRunner.query(
      `ALTER TABLE "categories" ADD COLUMN "monthly_limit_cents" integer`,
    );
    await queryRunner.query(`
      ALTER TABLE "categories"
      ADD CONSTRAINT "CHK_categories_limit_positive"
      CHECK ("monthly_limit_cents" IS NULL OR "monthly_limit_cents" > 0)
    `);

    await queryRunner.query(`DROP TABLE "payment_methods"`);
  }
}
