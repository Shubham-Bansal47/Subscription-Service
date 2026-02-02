const { createClient } = require('redis');
const { redis } = require('./vars');
const { logger } = require('./logger');

let redisClient = null;

/**
 * Initialize Redis client
 */
const initRedis = async () => {
  try {
    if (!redis.uri) {
      logger.warn('Redis URI not configured, caching will be disabled');
      return null;
    }

    redisClient = createClient({
      url: redis.uri,
    });

    redisClient.on('error', (err) => {
      logger.error('Redis Client Error', err);
    });

    redisClient.on('connect', () => {
      logger.info('Redis Client Connected');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    logger.error('Failed to initialize Redis', error);
    return null;
  }
};

/**
 * Get Redis client instance
 */
const getRedisClient = () => {
  return redisClient;
};

/**
 * Close Redis connection
 */
const closeRedis = async () => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
};

module.exports = {
  initRedis,
  getRedisClient,
  closeRedis,
};
