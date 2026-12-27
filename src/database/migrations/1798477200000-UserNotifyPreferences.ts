import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserNotifyPreferences1798477200000 implements MigrationInterface {
  name = 'UserNotifyPreferences1798477200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "notify_channel" character varying(16) NOT NULL DEFAULT 'WHATSAPP'`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "summary_frequency" character varying(16) NOT NULL DEFAULT 'WEEKLY'`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "CHK_users_notify_channel" CHECK ("notify_channel" IN ('WHATSAPP', 'EMAIL', 'BOTH'))`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "CHK_users_summary_frequency" CHECK ("summary_frequency" IN ('WEEKLY', 'MONTHLY'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "CHK_users_summary_frequency"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "CHK_users_notify_channel"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "summary_frequency"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "notify_channel"`);
  }
}
