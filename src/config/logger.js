const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const expressWinston = require('express-winston');
const fs = require('fs');
const path = require('path');

// Ensure log directories exist (relative to project root)
const logsDir = path.join(__dirname, '../../logs');
const errorsDir = path.join(__dirname, '../../logs/errors');
[logsDir, errorsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Base logger for manual use in controllers/services
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      level: process.env.NODE_ENV === 'production' ? 'error' : 'info',
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new DailyRotateFile({
      filename: 'http-%DATE%.log',
      dirname: logsDir,
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      level: 'info',
      format: winston.format((info) => {
        return info.level === 'info' ? info : false;
      })(),
    }),

    new DailyRotateFile({
      filename: 'http-error-%DATE%.log',
      dirname: errorsDir,
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      level: 'error',
    }),
  ],
});

const middlewareLogger = expressWinston.logger({
  transports: logger.transports,
  format: logger.format,
  expressFormat: true,
  requestWhitelist: [...expressWinston.requestWhitelist, 'body'],
  responseWhitelist: [...expressWinston.responseWhitelist, 'body'],
  ignoreRoute: (req, res) => ['/api/status', '/ping'].includes(req.path),
});

module.exports = {
  logger,
  middlewareLogger,
};
