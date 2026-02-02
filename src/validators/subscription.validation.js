const { customJoi } = require('../utils/joi');

const createSubscription = {
  body: customJoi.object().keys({
    customerId: customJoi.string().uuid().required(),
    productId: customJoi.string().uuid().required(),
    frequency: customJoi
      .string()
      .valid('monthly', 'quarterly')
      .required(),
  }),
};

const pauseResumeCancel = {
  params: customJoi.object().keys({
    id: customJoi.string().uuid().required(),
  }),
  body: customJoi.object().keys({
    reason: customJoi.string().optional().allow(null, ''),
  }),
};

const modifySubscription = {
  params: customJoi.object().keys({
    id: customJoi.string().uuid().required(),
  }),
  body: customJoi.object().keys({
    productId: customJoi.string().uuid().optional(),
    frequency: customJoi
      .string()
      .valid('monthly', 'quarterly')
      .optional(),
  }).min(1), // At least one field must be provided
};

const getSubscriptionById = {
  params: customJoi.object().keys({
    id: customJoi.string().uuid().required(),
  }),
};

const getSubscriptionsByCustomer = {
  params: customJoi.object().keys({
    customerId: customJoi.string().uuid().required(),
  }),
  query: customJoi.object().keys({
    status: customJoi
      .string()
      .valid('active', 'paused', 'canceled', 'auto_canceled')
      .optional(),
    page: customJoi.number().integer().min(1).optional(),
    limit: customJoi.number().integer().min(1).max(100).optional(),
  }),
};

const getDueSubscriptions = {
  query: customJoi.object().keys({
    page: customJoi.number().integer().min(1).optional(),
    limit: customJoi.number().integer().min(1).max(100).optional(),
  }),
};

const getSubscriptionLogs = {
  params: customJoi.object().keys({
    id: customJoi.string().uuid().required(),
  }),
};

const generateOrder = {
  params: customJoi.object().keys({
    id: customJoi.string().uuid().required(),
  }),
};

const getOrdersBySubscription = {
  params: customJoi.object().keys({
    subscriptionId: customJoi.string().uuid().required(),
  }),
};

module.exports = {
  createSubscription,
  pauseResumeCancel,
  modifySubscription,
  getSubscriptionById,
  getSubscriptionsByCustomer,
  getDueSubscriptions,
  getSubscriptionLogs,
  generateOrder,
  getOrdersBySubscription,
};
