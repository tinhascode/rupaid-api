import type { MigrationInterface, QueryRunner } from 'typeorm';

export class EnableRlsLockdown1766680000000 implements MigrationInterface {
  name = 'EnableRlsLockdown1766680000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const tables = ['users', 'salaries', 'categories', 'expenses', 'migrations'];

    for (const table of tables) {
      await queryRunner.query(`ALTER TABLE "public"."${table}" ENABLE ROW LEVEL SECURITY`);
    }

    // Revoke Data API roles on Supabase (no-op on standard local PostgreSQL)
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
          REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
        END IF;
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
          REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
          REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tables = ['users', 'salaries', 'categories', 'expenses', 'migrations'];

    for (const table of tables) {
      await queryRunner.query(`ALTER TABLE "public"."${table}" DISABLE ROW LEVEL SECURITY`);
    }
  }
}
