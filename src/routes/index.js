const router = require('express').Router();
const subscriptionRoutes = require('./subscription.route');
const orderRoutes = require('./order.route');

router.get('/api/status', (req, res) => res.send('OK'));
router.use('/api/subscriptions', subscriptionRoutes);
router.use('/api/orders', orderRoutes);

module.exports = router;
