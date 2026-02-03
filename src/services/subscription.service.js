const { Op, Sequelize } = require('sequelize');
const APIError = require('../utils/APIError');
const httpStatus = require('http-status');
const {
  calculateNextBillingDate,
  formatDateOnly,
  getToday,
  isPausedExceeding90Days,
} = require('../utils/subscription-date-helper');

const {
  SubscriptionCustomer,
  SubscriptionProduct,
  Subscription,
  SubscriptionLog,
} = global.sequelize;
const { sequelize } = global.sequelize;

/**
 * Get transaction options with timeout and isolation level
 * IMPORTANT: Sequelize automatically rolls back transactions when an error is thrown,
 * which releases all locks immediately. The timeout provides additional safety for
 * long-running operations.
 * @param {number} timeoutMs - Transaction timeout in milliseconds (default: 10000)
 * @returns {Object} Transaction options
 */
const getTransactionOptions = (timeoutMs = 10000) => ({
  isolationLevel: Sequelize.Transaction.ISOLATION_LEVELS.READ_COMMITTED,
  // Note: Sequelize doesn't directly support timeout in transaction options for all databases.
  // For PostgreSQL, we rely on database-level statement_timeout or connection timeout.
  // The transaction will automatically rollback on error, releasing all locks.
});

/**
 * Create a subscription log entry
 * @param {Object} params - Log parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @param {string} params.action - Action type
 * @param {Object} params.previousState - Previous state snapshot
 * @param {Object} params.newState - New state snapshot
 * @param {string} params.reason - Optional reason
 * @param {Object} params.transaction - Sequelize transaction object
 */
const createSubscriptionLog = async ({
  subscriptionId,
  action,
  previousState,
  newState,
  reason,
  transaction,
}) => {
  await SubscriptionLog.create(
    {
      subscription_id: subscriptionId,
      action,
      previous_state: previousState || null,
      new_state: newState || null,
      reason: reason || null,
    },
    { transaction }
  );
};

/**
 * Create a new subscription
 * @param {Object} params - Subscription parameters
 * @param {string} params.customerId - Customer ID
 * @param {string} params.productId - Product ID
 * @param {string} params.frequency - 'monthly' or 'quarterly'
 * @returns {Object} Created subscription
 */
const createSubscription = async ({ customerId, productId, frequency }) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    // Validate customer exists
    const customer = await SubscriptionCustomer.findByPk(customerId, {
      transaction,
    });
    if (!customer) {
      throw new APIError({
        message: 'Customer not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    // Validate product exists and is active (with lock to prevent race conditions)
    const product = await SubscriptionProduct.findByPk(productId, {
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE,
    });
    if (!product) {
      throw new APIError({
        message: 'Product not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    if (!product.is_active) {
      throw new APIError({
        message: 'Product is not active',
        status: httpStatus.BAD_REQUEST,
      });
    }

    // Validate frequency is allowed
    if (!product.frequency_options.includes(frequency)) {
      throw new APIError({
        message: `Frequency '${frequency}' is not allowed for this product`,
        status: httpStatus.BAD_REQUEST,
      });
    }

    // Validate inventory
    if (product.inventory <= 0) {
      throw new APIError({
        message: 'Product is out of stock',
        status: httpStatus.BAD_REQUEST,
      });
    }

    // Calculate next billing date
    const today = new Date();
    const nextBillingDate = calculateNextBillingDate(today, frequency);

    // Create subscription
    const subscription = await Subscription.create(
      {
        customer_id: customerId,
        product_id: productId,
        status: 'active',
        frequency,
        next_billing_date: formatDateOnly(nextBillingDate),
        last_billing_date: null,
      },
      { transaction }
    );

    // Create log entry
    await createSubscriptionLog({
      subscriptionId: subscription.id,
      action: 'create',
      previousState: null,
      newState: {
        customer_id: customerId,
        product_id: productId,
        status: 'active',
        frequency,
        next_billing_date: formatDateOnly(nextBillingDate),
      },
      transaction,
    });

    return subscription;
  });
};

/**
 * Get subscription by ID with related data
 * @param {string} id - Subscription ID
 * @returns {Object} Subscription with customer and product
 */
const getSubscriptionById = async (id) => {
  const subscription = await Subscription.findByPk(id, {
    include: [
      {
        model: SubscriptionCustomer,
        as: 'customer',
        attributes: ['id', 'name', 'email', 'phone'],
      },
      {
        model: SubscriptionProduct,
        as: 'product',
        attributes: ['id', 'name', 'price', 'inventory', 'frequency_options'],
      },
    ],
  });

  if (!subscription) {
    throw new APIError({
      message: 'Subscription not found',
      status: httpStatus.NOT_FOUND,
    });
  }

  return subscription;
};

/**
 * Get subscriptions by customer ID
 * @param {Object} params - Query parameters
 * @param {string} params.customerId - Customer ID
 * @param {string} params.status - Optional status filter
 * @param {number} params.page - Page number
 * @param {number} params.limit - Items per page
 * @returns {Object} Paginated subscriptions
 */
const getSubscriptionsByCustomer = async ({
  customerId,
  status,
  page = 1,
  limit = 10,
}) => {
  const offset = (page - 1) * limit;
  const where = { customer_id: customerId };

  if (status) {
    where.status = status;
  }

  const { count, rows } = await Subscription.findAndCountAll({
    where,
    include: [
      {
        model: SubscriptionProduct,
        as: 'product',
        attributes: ['id', 'name', 'price'],
      },
    ],
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    subscriptions: rows,
    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Pause a subscription
 * @param {Object} params - Pause parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @param {string} params.reason - Optional reason
 * @returns {Object} Updated subscription
 */
const pauseSubscription = async ({ subscriptionId, reason }) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    const subscription = await Subscription.findByPk(subscriptionId, {
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE,
    });
    if (!subscription) {
      throw new APIError({
        message: 'Subscription not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    if (subscription.status !== 'active') {
      throw new APIError({
        message: 'Only active subscriptions can be paused',
        status: httpStatus.BAD_REQUEST,
      });
    }

    const previousState = {
      status: subscription.status,
      next_billing_date: subscription.next_billing_date,
    };

    subscription.status = 'paused';
    await subscription.save({ transaction });

    await createSubscriptionLog({
      subscriptionId,
      action: 'pause',
      previousState,
      newState: {
        status: 'paused',
        next_billing_date: subscription.next_billing_date,
      },
      reason,
      transaction,
    });

    return subscription;
  });
};

/**
 * Resume a subscription
 * @param {Object} params - Resume parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @param {string} params.reason - Optional reason
 * @returns {Object} Updated subscription
 */
const resumeSubscription = async ({ subscriptionId, reason }) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    const subscription = await Subscription.findByPk(subscriptionId, {
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE,
    });
    if (!subscription) {
      throw new APIError({
        message: 'Subscription not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    if (subscription.status !== 'paused') {
      throw new APIError({
        message: 'Only paused subscriptions can be resumed',
        status: httpStatus.BAD_REQUEST,
      });
    }

    const previousState = {
      status: subscription.status,
      next_billing_date: subscription.next_billing_date,
    };

    // Recalculate next billing date from today
    const today = new Date();
    const nextBillingDate = calculateNextBillingDate(
      today,
      subscription.frequency
    );

    subscription.status = 'active';
    subscription.next_billing_date = formatDateOnly(nextBillingDate);
    await subscription.save({ transaction });

    await createSubscriptionLog({
      subscriptionId,
      action: 'resume',
      previousState,
      newState: {
        status: 'active',
        next_billing_date: formatDateOnly(nextBillingDate),
      },
      reason,
      transaction,
    });

    return subscription;
  });
};

/**
 * Cancel a subscription
 * @param {Object} params - Cancel parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @param {string} params.reason - Optional reason
 * @returns {Object} Updated subscription
 */
const cancelSubscription = async ({ subscriptionId, reason }) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    const subscription = await Subscription.findByPk(subscriptionId, {
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE,
    });
    if (!subscription) {
      throw new APIError({
        message: 'Subscription not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    if (!['active', 'paused'].includes(subscription.status)) {
      throw new APIError({
        message: 'Only active or paused subscriptions can be canceled',
        status: httpStatus.BAD_REQUEST,
      });
    }

    const previousState = {
      status: subscription.status,
      next_billing_date: subscription.next_billing_date,
    };

    subscription.status = 'canceled';
    subscription.soft_deleted_at = new Date();
    await subscription.save({ transaction });

    await createSubscriptionLog({
      subscriptionId,
      action: 'cancel',
      previousState,
      newState: {
        status: 'canceled',
        soft_deleted_at: subscription.soft_deleted_at,
      },
      reason,
      transaction,
    });

    return subscription;
  });
};

/**
 * Modify a subscription (change product or frequency)
 * @param {Object} params - Modify parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @param {string} params.productId - Optional new product ID
 * @param {string} params.frequency - Optional new frequency
 * @returns {Object} Updated subscription
 */
const modifySubscription = async ({
  subscriptionId,
  productId,
  frequency,
}) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    const subscription = await Subscription.findByPk(subscriptionId, {
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE,
    });
    if (!subscription) {
      throw new APIError({
        message: 'Subscription not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    const previousState = {
      product_id: subscription.product_id,
      frequency: subscription.frequency,
      next_billing_date: subscription.next_billing_date,
    };

    let product = null;
    if (productId) {
      product = await SubscriptionProduct.findByPk(productId, {
        transaction,
        lock: Sequelize.Transaction.LOCK.UPDATE,
      });
      if (!product) {
        throw new APIError({
          message: 'Product not found',
          status: httpStatus.NOT_FOUND,
        });
      }

      if (!product.is_active) {
        throw new APIError({
          message: 'Product is not active',
          status: httpStatus.BAD_REQUEST,
        });
      }

      subscription.product_id = productId;
    }

    // Use existing product if not changing
    if (!product) {
      product = await SubscriptionProduct.findByPk(subscription.product_id, {
        transaction,
      });
    }

    if (frequency) {
      // Validate frequency is allowed for the product
      if (!product.frequency_options.includes(frequency)) {
        throw new APIError({
          message: `Frequency '${frequency}' is not allowed for this product`,
          status: httpStatus.BAD_REQUEST,
        });
      }

      subscription.frequency = frequency;
    }

    // Recalculate next billing date from today
    const today = new Date();
    const finalFrequency = frequency || subscription.frequency;
    const nextBillingDate = calculateNextBillingDate(today, finalFrequency);
    subscription.next_billing_date = formatDateOnly(nextBillingDate);

    await subscription.save({ transaction });

    await createSubscriptionLog({
      subscriptionId,
      action: 'modify',
      previousState,
      newState: {
        product_id: subscription.product_id,
        frequency: subscription.frequency,
        next_billing_date: formatDateOnly(nextBillingDate),
      },
      transaction,
    });

    return subscription;
  });
};

/**
 * Get subscriptions due today (for auto-generation)
 * @param {Object} params - Query parameters
 * @param {number} params.page - Page number
 * @param {number} params.limit - Items per page
 * @returns {Object} Paginated subscriptions
 */
const getDueSubscriptions = async ({ page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;
  const today = getToday();

  const { count, rows } = await Subscription.findAndCountAll({
    where: {
      status: 'active',
      next_billing_date: today,
    },
    include: [
      {
        model: SubscriptionProduct,
        as: 'product',
        attributes: ['id', 'name', 'price', 'inventory'],
      },
    ],
    limit,
    offset,
    order: [['created_at', 'ASC']],
  });

  return {
    subscriptions: rows,
    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Auto-cancel subscriptions paused for more than 90 days
 * @returns {Object} Summary of auto-cancellations
 */
const autoCancelPausedSubscriptions = async () => {
  const subscriptions = await Subscription.findAll({
    where: {
      status: 'paused',
    },
  });

  const autoCanceled = [];
  const today = new Date();

  for (const subscription of subscriptions) {
    // Check if paused for more than 90 days
    // We'll use updated_at as proxy for paused_at since we don't have that field
    // In production, you might want to add a paused_at field
    const pausedAt = subscription.updatedAt;
    if (isPausedExceeding90Days(pausedAt)) {
      // Use transaction for each subscription to ensure ACID properties
      // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
      // and releases all locks immediately, so locks won't hang even on errors
      await sequelize.transaction(getTransactionOptions(), async (transaction) => {
        // Set statement timeout at database level to prevent hanging operations
        await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

        // Reload subscription with lock within transaction
        const lockedSubscription = await Subscription.findByPk(
          subscription.id,
          {
            transaction,
            lock: Sequelize.Transaction.LOCK.UPDATE,
          }
        );

        // Double-check status hasn't changed
        if (lockedSubscription.status === 'paused') {
          lockedSubscription.status = 'auto_canceled';
          lockedSubscription.soft_deleted_at = today;
          await lockedSubscription.save({ transaction });

          await createSubscriptionLog({
            subscriptionId: lockedSubscription.id,
            action: 'auto_cancel',
            previousState: {
              status: 'paused',
            },
            newState: {
              status: 'auto_canceled',
              soft_deleted_at: today,
            },
            reason: 'Pause duration exceeded 90 days',
            transaction,
          });

          autoCanceled.push(lockedSubscription.id);
        }
      });
    }
  }

  return {
    count: autoCanceled.length,
    subscriptionIds: autoCanceled,
  };
};

/**
 * Get subscription logs
 * @param {string} subscriptionId - Subscription ID
 * @returns {Promise<Array>} Promise that resolves to an array of log entries
 */
const getSubscriptionLogs = async (subscriptionId) => {
  const subscription = await Subscription.findByPk(subscriptionId);
  if (!subscription) {
    throw new APIError({
      message: 'Subscription not found',
      status: httpStatus.NOT_FOUND,
    });
  }

  const logs = await SubscriptionLog.findAll({
    where: {
      subscription_id: subscriptionId,
    },
    order: [['created_at', 'DESC']],
  });

  return logs;
};

module.exports = {
  createSubscription,
  getSubscriptionById,
  getSubscriptionsByCustomer,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
  modifySubscription,
  getDueSubscriptions,
  autoCancelPausedSubscriptions,
  getSubscriptionLogs,
};
