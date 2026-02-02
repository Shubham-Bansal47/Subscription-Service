const cron = require('node-cron');
const subscriptionService = require('./subscription.service');
const orderService = require('./order.service');
const { logger } = require('../config/logger');

/**
 * Daily cron job to process due subscriptions
 * Runs daily at 2:00 AM
 */
const scheduleDailyOrderGeneration = () => {
  // Run daily at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    logger.info('Starting daily order generation cron job');
    try {
      let page = 1;
      const limit = 50;
      let hasMore = true;

      while (hasMore) {
        const result = await subscriptionService.getDueSubscriptions({
          page,
          limit,
        });

        const subscriptions = result.subscriptions;
        logger.info(`Processing ${subscriptions.length} due subscriptions (page ${page})`);

        for (const subscription of subscriptions) {
          try {
            await orderService.generateOrder({
              subscriptionId: subscription.id,
            });
            logger.info(`Generated order for subscription ${subscription.id}`);
          } catch (error) {
            logger.error(
              `Failed to generate order for subscription ${subscription.id}`,
              error
            );
          }
        }

        hasMore = subscriptions.length === limit;
        page += 1;
      }

      logger.info('Daily order generation cron job completed');
    } catch (error) {
      logger.error('Error in daily order generation cron job', error);
    }
  });

  logger.info('Daily order generation cron job scheduled (runs daily at 2:00 AM)');
};

/**
 * Daily cron job to auto-cancel paused subscriptions
 * Runs daily at 3:00 AM
 */
const scheduleAutoCancel = () => {
  // Run daily at 3:00 AM
  cron.schedule('0 3 * * *', async () => {
    logger.info('Starting auto-cancel cron job for paused subscriptions');
    try {
      const result = await subscriptionService.autoCancelPausedSubscriptions();
      logger.info(
        `Auto-canceled ${result.count} subscriptions that were paused for more than 90 days`
      );
    } catch (error) {
      logger.error('Error in auto-cancel cron job', error);
    }
  });

  logger.info('Auto-cancel cron job scheduled (runs daily at 3:00 AM)');
};

/**
 * Initialize all cron jobs
 */
const initCronJobs = () => {
  scheduleDailyOrderGeneration();
  scheduleAutoCancel();
  logger.info('All cron jobs initialized');
};

module.exports = {
  initCronJobs,
  scheduleDailyOrderGeneration,
  scheduleAutoCancel,
};
