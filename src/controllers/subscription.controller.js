const subscriptionService = require('../services/subscription.service');
const { customizeCatchErrorFunction } = require('../middlewares/error');
const { invalidateSubscriptionCache } = require('../middlewares/cache');

/**
 * Create a new subscription
 */
const createSubscription = async (req, res) => {
  try {
    const { customerId, productId, frequency } = req.body;
    const subscription = await subscriptionService.createSubscription({
      customerId,
      productId,
      frequency,
    });

    // Invalidate cache
    await invalidateSubscriptionCache();

    return res.status(201).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'createSubscription',
    });
  }
};

/**
 * Get subscription by ID
 */
const getSubscriptionById = async (req, res) => {
  try {
    const { id } = req.params;
    const subscription = await subscriptionService.getSubscriptionById(id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'getSubscriptionById',
    });
  }
};

/**
 * Get subscriptions by customer ID
 */
const getSubscriptionsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { status, page = 1, limit = 10 } = req.query;

    const result = await subscriptionService.getSubscriptionsByCustomer({
      customerId,
      status,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });

    return res.status(200).json({
      success: true,
      data: result.subscriptions,
      pagination: result.pagination,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'getSubscriptionsByCustomer',
    });
  }
};

/**
 * Pause a subscription
 */
const pauseSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const subscription = await subscriptionService.pauseSubscription({
      subscriptionId: id,
      reason,
    });

    // Invalidate cache
    await invalidateSubscriptionCache(id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'pauseSubscription',
    });
  }
};

/**
 * Resume a subscription
 */
const resumeSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const subscription = await subscriptionService.resumeSubscription({
      subscriptionId: id,
      reason,
    });

    // Invalidate cache
    await invalidateSubscriptionCache(id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'resumeSubscription',
    });
  }
};

/**
 * Cancel a subscription
 */
const cancelSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const subscription = await subscriptionService.cancelSubscription({
      subscriptionId: id,
      reason,
    });

    // Invalidate cache
    await invalidateSubscriptionCache(id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'cancelSubscription',
    });
  }
};

/**
 * Modify a subscription
 */
const modifySubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { productId, frequency } = req.body;

    const subscription = await subscriptionService.modifySubscription({
      subscriptionId: id,
      productId,
      frequency,
    });

    // Invalidate cache
    await invalidateSubscriptionCache(id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'modifySubscription',
    });
  }
};

/**
 * Get subscriptions due today
 */
const getDueSubscriptions = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await subscriptionService.getDueSubscriptions({
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });

    return res.status(200).json({
      success: true,
      data: result.subscriptions,
      pagination: result.pagination,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'getDueSubscriptions',
    });
  }
};

/**
 * Get subscription logs
 */
const getSubscriptionLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const logs = await subscriptionService.getSubscriptionLogs(id);

    return res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'getSubscriptionLogs',
    });
  }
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
  getSubscriptionLogs,
};
