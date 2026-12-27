import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserProfileWhatsapp1798390800000 implements MigrationInterface {
  name = 'UserProfileWhatsapp1798390800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "cpf" character varying(11)`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "phone" character varying(13)`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "birth_date" date`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "UQ_users_cpf" UNIQUE ("cpf")`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "UQ_users_phone" UNIQUE ("phone")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_users_phone"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_users_cpf"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "birth_date"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "phone"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "cpf"`);
  }
}
