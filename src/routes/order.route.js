const router = require('express').Router();
const { celebrate: validate } = require('celebrate');
const orderController = require('../controllers/order.controller');
const validation = require('../validators/subscription.validation');
const { cacheMiddleware } = require('../middlewares/cache');

router
  .route('/subscription/:subscriptionId')
  .get(
    cacheMiddleware(300), // Cache for 5 minutes
    validate(validation.getOrdersBySubscription),
    orderController.getOrdersBySubscription
  );

module.exports = router;
