/**
 * Test data fixtures
 * Contains reusable test data objects for tests
 */

const createTestProduct = (overrides = {}) => ({
  id: 'prod-123',
  name: 'Test Product',
  price: 1499.0,
  inventory: 100,
  frequency_options: ['monthly', 'quarterly'],
  is_active: true,
  ...overrides,
});

const createTestCustomer = (overrides = {}) => ({
  id: 'cust-123',
  name: 'Test Customer',
  email: 'test@example.com',
  phone: '1234567890',
  ...overrides,
});

const createTestSubscription = (overrides = {}) => ({
  id: 'sub-123',
  customer_id: 'cust-123',
  product_id: 'prod-123',
  status: 'active',
  frequency: 'monthly',
  next_billing_date: '2024-03-20',
  last_billing_date: null,
  createdAt: new Date('2024-02-20'),
  ...overrides,
});

const createTestSubscriptionWithProduct = (overrides = {}) => {
  const { product: productOverrides, ...subscriptionOverrides } = overrides;
  const subscription = createTestSubscription(subscriptionOverrides);
  const product = productOverrides || createTestProduct();
  return {
    ...subscription,
    product: typeof product === 'object' && product.id ? product : createTestProduct(productOverrides || {}),
  };
};

const createTestOrder = (overrides = {}) => ({
  id: 'order-123',
  subscription_id: 'sub-123',
  product_id: 'prod-123',
  status: 'created',
  amount: 1499.0,
  billing_cycle_start: '2024-02-20',
  billing_cycle_end: '2024-03-20',
  ...overrides,
});

module.exports = {
  createTestProduct,
  createTestCustomer,
  createTestSubscription,
  createTestSubscriptionWithProduct,
  createTestOrder,
};
