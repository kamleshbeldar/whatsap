import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Persists CSV upload history and canonical normalized-phone lead records.
 * The guards let restored installations that already have the earlier lead tables start safely.
 */
export class AddLeadImportHistory1785000000000 implements MigrationInterface {
  name = 'AddLeadImportHistory1785000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    const idType = isPostgres ? 'uuid' : 'varchar';
    const dateType = isPostgres ? 'timestamp' : 'datetime';
    const now = isPostgres ? 'NOW()' : "(datetime('now'))";
    const boolType = isPostgres ? 'boolean' : 'integer';
    const falseValue = isPostgres ? 'false' : '0';

    if (!(await queryRunner.hasTable('lead_imports'))) {
      await queryRunner.query(
        `CREATE TABLE "lead_imports" (` +
          `"id" ${idType} PRIMARY KEY NOT NULL, ` +
          `"sessionId" ${idType} NOT NULL, ` +
          `"clientImportKey" varchar(80) NOT NULL, ` +
          `"sourceName" varchar(255), ` +
          `"headers" text NOT NULL, ` +
          `"phoneColumnKey" varchar(120), ` +
          `"defaultCountryCode" varchar(4), ` +
          `"totalRows" integer NOT NULL DEFAULT 0, ` +
          `"newRows" integer NOT NULL DEFAULT 0, ` +
          `"duplicateRows" integer NOT NULL DEFAULT 0, ` +
          `"noPhoneRows" integer NOT NULL DEFAULT 0, ` +
          `"createdAt" ${dateType} NOT NULL DEFAULT ${now}, ` +
          `CONSTRAINT "FK_lead_imports_session" FOREIGN KEY ("sessionId") REFERENCES "sessions" ("id") ON DELETE CASCADE)` ,
      );
    }

    if (!(await queryRunner.hasTable('lead_profiles'))) {
      await queryRunner.query(
        `CREATE TABLE "lead_profiles" (` +
          `"id" ${idType} PRIMARY KEY NOT NULL, ` +
          `"normalizedPhone" varchar(20) NOT NULL, ` +
          `"latestFields" text NOT NULL DEFAULT '{}', ` +
          `"firstImportedAt" ${dateType} NOT NULL, ` +
          `"lastImportedAt" ${dateType} NOT NULL, ` +
          `"importCount" integer NOT NULL DEFAULT 1, ` +
          `"updatedAt" ${dateType} NOT NULL DEFAULT ${now})`,
      );
    }

    if (!(await queryRunner.hasTable('lead_import_rows'))) {
      await queryRunner.query(
        `CREATE TABLE "lead_import_rows" (` +
          `"id" ${idType} PRIMARY KEY NOT NULL, ` +
          `"importId" ${idType} NOT NULL, ` +
          `"sessionId" ${idType} NOT NULL, ` +
          `"sourceRowNumber" integer NOT NULL, ` +
          `"rawPhone" varchar(80), ` +
          `"normalizedPhone" varchar(20), ` +
          `"fields" text NOT NULL, ` +
          `"isDuplicate" ${boolType} NOT NULL DEFAULT ${falseValue}, ` +
          `"leadId" ${idType}, ` +
          `"duplicateLeadId" ${idType}, ` +
          `"createdAt" ${dateType} NOT NULL DEFAULT ${now}, ` +
          `CONSTRAINT "FK_lead_import_rows_import" FOREIGN KEY ("importId") REFERENCES "lead_imports" ("id") ON DELETE CASCADE)`,
      );
    }

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_lead_imports_session_client_key" ON "lead_imports" ("sessionId", "clientImportKey")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_lead_imports_session_created" ON "lead_imports" ("sessionId", "createdAt")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_lead_profiles_normalized_phone" ON "lead_profiles" ("normalizedPhone")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_lead_import_rows_import_row" ON "lead_import_rows" ("importId", "sourceRowNumber")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_lead_import_rows_phone" ON "lead_import_rows" ("normalizedPhone")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lead_import_rows_phone"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lead_import_rows_import_row"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lead_profiles_normalized_phone"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lead_imports_session_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lead_imports_session_client_key"`);
    if (await queryRunner.hasTable('lead_import_rows')) await queryRunner.query(`DROP TABLE "lead_import_rows"`);
    if (await queryRunner.hasTable('lead_profiles')) await queryRunner.query(`DROP TABLE "lead_profiles"`);
    if (await queryRunner.hasTable('lead_imports')) await queryRunner.query(`DROP TABLE "lead_imports"`);
  }
}
