const orderService = require('../services/order.service');
const { customizeCatchErrorFunction } = require('../middlewares/error');
const { invalidateSubscriptionCache } = require('../middlewares/cache');

/**
 * Generate an order for a subscription
 */
const generateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await orderService.generateOrder({ subscriptionId: id });

    // Invalidate cache
    await invalidateSubscriptionCache(id);

    return res.status(201).json({
      success: true,
      data: order,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'generateOrder',
    });
  }
};

/**
 * Get orders by subscription ID
 */
const getOrdersBySubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const orders = await orderService.getOrdersBySubscription(subscriptionId);

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    return customizeCatchErrorFunction({
      error,
      req,
      res,
      functionName: 'getOrdersBySubscription',
    });
  }
};

module.exports = {
  generateOrder,
  getOrdersBySubscription,
};
