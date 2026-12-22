import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1766368800000 implements MigrationInterface {
  name = 'InitialSchema1766368800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying(255) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "salaries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "month" date NOT NULL,
        "gross_cents" integer NOT NULL,
        "net_cents" integer NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_salaries_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_salaries_month" UNIQUE ("month"),
        CONSTRAINT "CHK_salaries_positive" CHECK ("gross_cents" > 0 AND "net_cents" > 0 AND "net_cents" <= "gross_cents")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "categories" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(100) NOT NULL,
        "color" character varying(7) NOT NULL,
        "monthly_limit_cents" integer,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_categories_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_categories_name" UNIQUE ("name"),
        CONSTRAINT "CHK_categories_limit_positive" CHECK ("monthly_limit_cents" IS NULL OR "monthly_limit_cents" > 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "expenses" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "description" character varying(255) NOT NULL,
        "amount_cents" integer NOT NULL,
        "date" date NOT NULL,
        "category_id" uuid NOT NULL,
        "payment_method" character varying(32) NOT NULL,
        "type" character varying(16) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_expenses_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_expenses_amount_positive" CHECK ("amount_cents" > 0),
        CONSTRAINT "FK_expenses_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_expenses_date_category" ON "expenses" ("date", "category_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_expenses_date_category"`);
    await queryRunner.query(`DROP TABLE "expenses"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "salaries"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
