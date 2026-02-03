Promise = require('bluebird'); // eslint-disable-line no-global-assign
const { port, env } = require('./src/config/vars');
const sequelize = require('./src/config/sequelize');
const { initRedis } = require('./src/config/redis');
const { logger } = require('./src/config/logger');

// Init sequelize - MUST be called before requiring services that use models
sequelize.init();

const { initCronJobs } = require('./src/services/cron.service');

// Init Redis
initRedis().then((client) => {
  if (client) {
    logger.info('Redis initialized successfully');
  }
});

// Init cron jobs
initCronJobs();

const app = require('./src/config/express');

app.listen(port, () => {
  logger.info(`Server started on port ${port} (${env})`);
  console.info(`server started on port ${port} (${env})`);
});

module.exports = app;
