const router = require('express').Router();
const { celebrate: validate } = require('celebrate');
const subscriptionController = require('../controllers/subscription.controller');
const orderController = require('../controllers/order.controller');
const validation = require('../validators/subscription.validation');
const { cacheMiddleware } = require('../middlewares/cache');
const { subscriptionLimiter } = require('../middlewares/rateLimit');

// Subscription Management Routes
router
  .route('/')
  .post(
    subscriptionLimiter,
    validate(validation.createSubscription),
    subscriptionController.createSubscription
  );

router
  .route('/due')
  .get(
    cacheMiddleware(300), // Cache for 5 minutes
    validate(validation.getDueSubscriptions),
    subscriptionController.getDueSubscriptions
  );

router
  .route('/:id')
  .get(
    cacheMiddleware(300), // Cache for 5 minutes
    validate(validation.getSubscriptionById),
    subscriptionController.getSubscriptionById
  )
  .patch(
    subscriptionLimiter,
    validate(validation.modifySubscription),
    subscriptionController.modifySubscription
  );

router
  .route('/customer/:customerId')
  .get(
    cacheMiddleware(300), // Cache for 5 minutes
    validate(validation.getSubscriptionsByCustomer),
    subscriptionController.getSubscriptionsByCustomer
  );

router
  .route('/:id/pause')
  .patch(
    subscriptionLimiter,
    validate(validation.pauseResumeCancel),
    subscriptionController.pauseSubscription
  );

router
  .route('/:id/resume')
  .patch(
    subscriptionLimiter,
    validate(validation.pauseResumeCancel),
    subscriptionController.resumeSubscription
  );

router
  .route('/:id/cancel')
  .patch(
    subscriptionLimiter,
    validate(validation.pauseResumeCancel),
    subscriptionController.cancelSubscription
  );

router
  .route('/:id/generate-order')
  .post(
    validate(validation.generateOrder),
    orderController.generateOrder
  );

router
  .route('/:id/logs')
  .get(
    validate(validation.getSubscriptionLogs),
    subscriptionController.getSubscriptionLogs
  );

module.exports = router;
