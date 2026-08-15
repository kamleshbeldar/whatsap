const { DataSource } = require('typeorm');

async function checkMigration() {
  try {
    const dataSource = new DataSource({
      type: 'sqlite',
      database: './data/openwa.sqlite',
      synchronize: false,
      logging: false,
    });

    await dataSource.initialize();
    console.log('Database connected');

    // Check migrations table
    const migrations = await dataSource.query(
      'SELECT * FROM migrations ORDER BY id DESC'
    );
    console.log('Applied migrations:', migrations.length);
    migrations.forEach((m, idx) => {
      console.log(`${idx + 1}. ${m.name} - ${m.timestamp}`);
    });

    // Check if our specific migration was applied
    const leadMigration = migrations.find(m => m.name === 'AddLeadImportHistory1785000000000');
    if (leadMigration) {
      console.log('��✅ Lead import migration has been applied');
    } else {
      console.log('��❌ Lead import migration has NOT been applied');
    }

    await dataSource.destroy();
  } catch (error) {
    console.error('Error checking migration:', error);
  }
}

checkMigration();