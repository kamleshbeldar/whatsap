const { DataSource } = require('./src/database/data-source.ts');

async function checkTables() {
  try {
    const dataSource = new DataSource({
      type: 'sqlite',
      database: './data/openwa.sqlite',
      entities: [],
      synchronize: false,
    });

    await dataSource.initialize();
    console.log('Database connected');

    const queryRunner = dataSource.createQueryRunner();

    // Check if lead_imports table exists
    const importsExists = await queryRunner.hasTable('lead_imports');
    console.log('lead_imports table exists:', importsExists);

    // Check if lead_profiles table exists
    const profilesExists = await queryRunner.hasTable('lead_profiles');
    console.log('lead_profiles table exists:', profilesExists);

    // Check if lead_import_rows table exists
    const rowsExists = await queryRunner.hasTable('lead_import_rows');
    console.log('lead_import_rows table exists:', rowsExists);

    await queryRunner.release();
    await dataSource.destroy();
  } catch (error) {
    console.error('Error checking tables:', error);
  }
}

checkTables();