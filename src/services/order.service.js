const { Op, Sequelize } = require('sequelize');
const APIError = require('../utils/APIError');
const httpStatus = require('http-status');
const {
  calculateNextBillingDate,
  formatDateOnly,
  getToday,
} = require('../utils/subscription-date-helper');

const { Subscription, SubscriptionProduct, SubscriptionOrder, SubscriptionLog } =
  global.sequelize;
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
 * Create a subscription log entry (helper function)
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
 * Generate an order for a subscription
 * @param {Object} params - Order generation parameters
 * @param {string} params.subscriptionId - Subscription ID
 * @returns {Object} Created order
 */
const generateOrder = async ({ subscriptionId }) => {
  // Use transaction to ensure ACID properties
  // IMPORTANT: If an error is thrown, Sequelize automatically rolls back the transaction
  // and releases all locks immediately, so locks won't hang even on errors
  return await sequelize.transaction(getTransactionOptions(), async (transaction) => {
    // Set statement timeout at database level to prevent hanging operations
    await sequelize.query(`SET LOCAL statement_timeout = '10s'`, { transaction });

    const subscription = await Subscription.findByPk(subscriptionId, {
      include: [
        {
          model: SubscriptionProduct,
          as: 'product',
          required: true, // Force INNER JOIN instead of LEFT JOIN to allow FOR UPDATE
        },
      ],
      transaction,
      lock: Sequelize.Transaction.LOCK.UPDATE, // Lock the subscription row
    });

    if (!subscription) {
      throw new APIError({
        message: 'Subscription not found',
        status: httpStatus.NOT_FOUND,
      });
    }

    if (subscription.status !== 'active') {
      throw new APIError({
        message: 'Only active subscriptions can generate orders',
        status: httpStatus.BAD_REQUEST,
      });
    }

    // Check for existing order for current billing cycle
    // The billing cycle is defined by the next_billing_date
    // We check if an order already exists with the same billing_cycle_end (next_billing_date)
    const existingOrder = await SubscriptionOrder.findOne({
      where: {
        subscription_id: subscriptionId,
        billing_cycle_end: subscription.next_billing_date,
        status: {
          [Op.in]: ['created', 'pending_stock', 'completed'],
        },
      },
      transaction,
    });

    if (existingOrder) {
      throw new APIError({
        message: 'Order already exists for this billing cycle',
        status: httpStatus.CONFLICT,
      });
    }

    const product = subscription.product;
    // Calculate billing cycle dates
    // billing_cycle_start: last_billing_date or subscription creation date
    // billing_cycle_end: next_billing_date (the date this order is for)
    const billingCycleStart = subscription.last_billing_date || subscription.createdAt.toISOString().split('T')[0];
    const billingCycleEnd = subscription.next_billing_date;

    const orderData = {
      subscription_id: subscriptionId,
      product_id: subscription.product_id,
      amount: parseFloat(product.price),
      billing_cycle_start: billingCycleStart,
      billing_cycle_end: billingCycleEnd,
    };

    // Check inventory
    if (product.inventory > 0) {
      // Create order with status "created" (can be changed to "completed" if needed)
      const order = await SubscriptionOrder.create(
        {
          ...orderData,
          status: 'created',
        },
        { transaction }
      );

      // Decrement inventory (with lock to prevent race conditions)
      await SubscriptionProduct.decrement('inventory', {
        by: 1,
        where: { id: product.id },
        transaction,
      });

      // Update subscription billing dates
      const previousState = {
        last_billing_date: subscription.last_billing_date,
        next_billing_date: subscription.next_billing_date,
      };

      subscription.last_billing_date = subscription.next_billing_date;
      const nextBillingDate = calculateNextBillingDate(
        new Date(subscription.next_billing_date),
        subscription.frequency
      );
      subscription.next_billing_date = formatDateOnly(nextBillingDate);
      await subscription.save({ transaction });

      // Log the billing date update
      await createSubscriptionLog({
        subscriptionId,
        action: 'modify',
        previousState,
        newState: {
          last_billing_date: subscription.last_billing_date,
          next_billing_date: subscription.next_billing_date,
        },
        reason: 'Order generated - billing cycle updated',
        transaction,
      });

      return order;
    } else {
      // Create order with status "pending_stock"
      const order = await SubscriptionOrder.create(
        {
          ...orderData,
          status: 'pending_stock',
        },
        { transaction }
      );

      // DO NOT decrement inventory or update next_billing_date
      return order;
    }
  });
};

/**
 * Get orders for a subscription
 * @param {string} subscriptionId - Subscription ID
 * @returns {Promise<Array>} Promise that resolves to an array of orders
 */
const getOrdersBySubscription = async (subscriptionId) => {
  const subscription = await Subscription.findByPk(subscriptionId);
  if (!subscription) {
    throw new APIError({
      message: 'Subscription not found',
      status: httpStatus.NOT_FOUND,
    });
  }

  const orders = await SubscriptionOrder.findAll({
    where: {
      subscription_id: subscriptionId,
    },
    include: [
      {
        model: SubscriptionProduct,
        as: 'product',
        attributes: ['id', 'name', 'price'],
      },
    ],
    order: [['created_at', 'DESC']],
  });

  return orders;
};

module.exports = {
  generateOrder,
  getOrdersBySubscription,
};
