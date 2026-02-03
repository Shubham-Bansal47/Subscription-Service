/**
 * Fixtures for mocking Sequelize models
 * This file contains all model mocks used across test files
 */

const mockCreateMockModels = () => {
  const mockProduct = {
    id: 'prod-123',
    name: 'Test Product',
    price: 1499.0,
    inventory: 100,
    frequency_options: ['monthly', 'quarterly'],
    is_active: true,
    save: jest.fn(),
    decrement: jest.fn(),
  };

  const mockCustomer = {
    id: 'cust-123',
    name: 'Test Customer',
    email: 'test@example.com',
    phone: '1234567890',
    findByPk: jest.fn(),
  };

  const mockSubscription = {
    id: 'sub-123',
    customer_id: 'cust-123',
    product_id: 'prod-123',
    status: 'active',
    frequency: 'monthly',
    next_billing_date: '2024-03-20',
    last_billing_date: null,
    createdAt: new Date('2024-02-20'),
    save: jest.fn(),
  };

  const mockSubscriptionLog = {
    create: jest.fn(),
  };

  const mockSequelize = {
    transaction: jest.fn(async (options, callback) => {
      const mockTransaction = {};
      return await callback(mockTransaction);
    }),
    query: jest.fn().mockResolvedValue(),
  };

  return {
    SubscriptionCustomer: {
      ...mockCustomer,
      findByPk: jest.fn(),
    },
    SubscriptionProduct: {
      ...mockProduct,
      decrement: jest.fn().mockResolvedValue(),
      findByPk: jest.fn(),
    },
    Subscription: {
      create: jest.fn(),
      findByPk: jest.fn(),
      findAndCountAll: jest.fn(),
      findAll: jest.fn(),
    },
    SubscriptionOrder: {
      create: jest.fn(),
      findOne: jest.fn(),
      findAll: jest.fn(),
    },
    SubscriptionLog: {
      ...mockSubscriptionLog,
      create: jest.fn(),
      findAll: jest.fn(),
    },
    sequelize: mockSequelize,
  };
};

module.exports = {
  createMockModels: mockCreateMockModels,
  mockCreateMockModels,
};
