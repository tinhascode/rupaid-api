import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ExpenseRecurrence1798300800000 implements MigrationInterface {
  name = 'ExpenseRecurrence1798300800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD COLUMN "recurrence" character varying(16) NOT NULL DEFAULT 'NONE'
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD COLUMN "cancelled_at" date
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "CHK_expenses_recurrence"
      CHECK ("recurrence" IN ('NONE', 'MONTHLY', 'YEARLY'))
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "CHK_expenses_cancelled_recurrence"
      CHECK ("cancelled_at" IS NULL OR "recurrence" <> 'NONE')
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "CHK_expenses_cancelled_after_start"
      CHECK ("cancelled_at" IS NULL OR "cancelled_at" >= "date")
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_expenses_user_recurrence"
      ON "expenses" ("user_id", "recurrence")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_expenses_user_recurrence"`);
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "CHK_expenses_cancelled_after_start"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "CHK_expenses_cancelled_recurrence"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "CHK_expenses_recurrence"`,
    );
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "cancelled_at"`);
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "recurrence"`);
  }
}
