/* eslint-disable no-console */
const sequelize = require('../src/config/sequelize');

// Initialize sequelize
sequelize.init();

const syncDatabase = async () => {
  try {
    console.log('Starting database sync...');

    // Force sync will drop and recreate tables (use with caution!)
    // For production, use migrations instead
    const force = process.env.FORCE_SYNC === 'true';

    if (force) {
      console.warn('⚠️  WARNING: FORCE_SYNC is enabled. This will drop existing tables!');
    }

    await global.sequelize.sequelize.sync({ force });

    console.log('Database sync completed successfully!');

    if (force) {
      console.log('Tables have been recreated. Run seed script to populate data.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error syncing database:', error);
    process.exit(1);
  }
};

// Run sync
syncDatabase();
