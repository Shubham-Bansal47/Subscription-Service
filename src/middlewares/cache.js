const { getRedisClient } = require('../config/redis');
const { logger } = require('../config/logger');

/**
 * Cache middleware for GET requests
 * @param {number} ttl - Time to live in seconds (default: 300 = 5 minutes)
 */
const cacheMiddleware = (ttl = 300) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const redisClient = getRedisClient();
    if (!redisClient) {
      return next();
    }

    try {
      const cacheKey = `cache:${req.originalUrl || req.url}`;
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        logger.info(`Cache hit for ${cacheKey}`);
        return res.status(200).json(JSON.parse(cachedData));
      }

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = function (data) {
        // Cache the response
        redisClient
          .setEx(cacheKey, ttl, JSON.stringify(data))
          .catch((err) => {
            logger.error('Failed to cache response', err);
          });

        // Call original json method
        return originalJson(data);
      };

      return next();
    } catch (error) {
      logger.error('Cache middleware error', error);
      return next();
    }
  };
};

/**
 * Invalidate cache for a specific pattern
 * @param {string} pattern - Cache key pattern (e.g., 'cache:/api/subscriptions/*')
 */
const invalidateCache = async (pattern) => {
  const redisClient = getRedisClient();
  if (!redisClient) {
    return;
  }

  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info(`Invalidated ${keys.length} cache keys matching pattern: ${pattern}`);
    }
  } catch (error) {
    logger.error('Failed to invalidate cache', error);
  }
};

/**
 * Invalidate all subscription-related caches
 */
const invalidateSubscriptionCache = async (subscriptionId = null) => {
  const patterns = [
    'cache:/api/subscriptions*',
    'cache:/api/orders/subscription/*',
  ];

  if (subscriptionId) {
    patterns.push(`cache:/api/subscriptions/${subscriptionId}*`);
    patterns.push(`cache:/api/subscriptions/customer/*`);
  }

  for (const pattern of patterns) {
    await invalidateCache(pattern);
  }
};

module.exports = {
  cacheMiddleware,
  invalidateCache,
  invalidateSubscriptionCache,
};
