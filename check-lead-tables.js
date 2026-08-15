const { DataSource } = require('typeorm');

async function checkLeadTables() {
  try {
    const dataSource = new DataSource({
      type: 'sqlite',
      database: './data/openwa.sqlite',
      synchronize: false,
      logging: false,
    });

    await dataSource.initialize();
    console.log('Database connected');

    // Check if lead_imports table exists and get count
    try {
      const importCount = await dataSource.query('SELECT COUNT(*) as count FROM lead_imports');
      console.log('���� lead_imports table exists - count:', importCount[0].count);
    } catch (err) {
      console.log('���� lead_imports table does not exist or error:', err.message);
    }

    // Check if lead_profiles table exists and get count
    try {
      const profileCount = await dataSource.query('SELECT COUNT(*) as count FROM lead_profiles');
      console.log('���� lead_profiles table exists - count:', profileCount[0].count);
    } catch (err) {
      console.log('���� lead_profiles table does not exist or error:', err.message);
    }

    // Check if lead_import_rows table exists and get count
    try {
      const rowCount = await dataSource.query('SELECT COUNT(*) as count FROM lead_import_rows');
      console.log('���� lead_import_rows table exists - count:', rowCount[0].count);
    } catch (err) {
      console.log('���� lead_import_rows table does not exist or error:', err.message);
    }

    await dataSource.destroy();
  } catch (error) {
    console.error('Error checking lead tables:', error);
  }
}

checkLeadTables();