const { env } = require('./vars');

module.exports = {
  [env]: {
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    host: process.env.DATABASE_HOST_URL,
    dialect: 'postgres',
    logging: false,
    timezone: 'Asia/Calcutta',
  },
};
