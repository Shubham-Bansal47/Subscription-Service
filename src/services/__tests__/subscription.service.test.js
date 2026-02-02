const subscriptionService = require('../subscription.service');
const APIError = require('../../utils/APIError');
const httpStatus = require('http-status');

// Mock global.sequelize
jest.mock('../../models', () => {
  const mockSubscription = {
    id: 'sub-123',
    customer_id: 'cust-123',
    product_id: 'prod-123',
    status: 'active',
    frequency: 'monthly',
    next_billing_date: '2024-03-20',
    last_billing_date: null,
    save: jest.fn(),
  };

  const mockCustomer = {
    id: 'cust-123',
    name: 'Test Customer',
    email: 'test@example.com',
    findByPk: jest.fn(),
  };

  const mockProduct = {
    id: 'prod-123',
    name: 'Test Product',
    price: 1499.0,
    inventory: 100,
    frequency_options: ['monthly', 'quarterly'],
    is_active: true,
    findByPk: jest.fn(),
    save: jest.fn(),
  };

  const mockSubscriptionLog = {
    create: jest.fn(),
  };

  return {
    SubscriptionCustomer: mockCustomer,
    SubscriptionProduct: mockProduct,
    Subscription: {
      create: jest.fn(),
      findByPk: jest.fn(),
      findAndCountAll: jest.fn(),
      findAll: jest.fn(),
    },
    SubscriptionLog: mockSubscriptionLog,
  };
});

describe('Subscription Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock is already set up, just ensure global.sequelize is available
    if (!global.sequelize) {
      global.sequelize = require('../../models');
    }
  });

  describe('createSubscription', () => {
    it('should create a subscription with valid data', async () => {
      const { SubscriptionCustomer, SubscriptionProduct, Subscription } = global.sequelize;

      SubscriptionCustomer.findByPk.mockResolvedValue({ id: 'cust-123' });
      SubscriptionProduct.findByPk.mockResolvedValue({
        id: 'prod-123',
        is_active: true,
        frequency_options: ['monthly', 'quarterly'],
        inventory: 100,
      });
      Subscription.create.mockResolvedValue({
        id: 'sub-123',
        customer_id: 'cust-123',
        product_id: 'prod-123',
        status: 'active',
        frequency: 'monthly',
      });

      const result = await subscriptionService.createSubscription({
        customerId: 'cust-123',
        productId: 'prod-123',
        frequency: 'monthly',
      });

      expect(result).toBeDefined();
      expect(Subscription.create).toHaveBeenCalled();
    });

    it('should throw error if customer not found', async () => {
      const { SubscriptionCustomer } = global.sequelize;
      SubscriptionCustomer.findByPk.mockResolvedValue(null);

      await expect(
        subscriptionService.createSubscription({
          customerId: 'invalid',
          productId: 'prod-123',
          frequency: 'monthly',
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if product frequency not allowed', async () => {
      const { SubscriptionCustomer, SubscriptionProduct } = global.sequelize;

      SubscriptionCustomer.findByPk.mockResolvedValue({ id: 'cust-123' });
      SubscriptionProduct.findByPk.mockResolvedValue({
        id: 'prod-123',
        is_active: true,
        frequency_options: ['monthly'], // Only monthly allowed
        inventory: 100,
      });

      await expect(
        subscriptionService.createSubscription({
          customerId: 'cust-123',
          productId: 'prod-123',
          frequency: 'quarterly', // Not allowed
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if product out of stock', async () => {
      const { SubscriptionCustomer, SubscriptionProduct } = global.sequelize;

      SubscriptionCustomer.findByPk.mockResolvedValue({ id: 'cust-123' });
      SubscriptionProduct.findByPk.mockResolvedValue({
        id: 'prod-123',
        is_active: true,
        frequency_options: ['monthly', 'quarterly'],
        inventory: 0, // Out of stock
      });

      await expect(
        subscriptionService.createSubscription({
          customerId: 'cust-123',
          productId: 'prod-123',
          frequency: 'monthly',
        })
      ).rejects.toThrow(APIError);
    });
  });

  describe('pauseSubscription', () => {
    it('should pause an active subscription', async () => {
      const { Subscription } = global.sequelize;
      const mockSubscription = {
        id: 'sub-123',
        status: 'active',
        next_billing_date: '2024-03-20',
        save: jest.fn().mockResolvedValue(true),
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      const result = await subscriptionService.pauseSubscription({
        subscriptionId: 'sub-123',
        reason: 'Test pause',
      });

      expect(mockSubscription.status).toBe('paused');
      expect(mockSubscription.save).toHaveBeenCalled();
    });

    it('should throw error if subscription is not active', async () => {
      const { Subscription } = global.sequelize;
      const mockSubscription = {
        id: 'sub-123',
        status: 'paused', // Already paused
        next_billing_date: '2024-03-20',
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      await expect(
        subscriptionService.pauseSubscription({
          subscriptionId: 'sub-123',
        })
      ).rejects.toThrow(APIError);
    });
  });

  describe('resumeSubscription', () => {
    it('should resume a paused subscription', async () => {
      const { Subscription } = global.sequelize;
      const mockSubscription = {
        id: 'sub-123',
        status: 'paused',
        frequency: 'monthly',
        next_billing_date: '2024-03-20',
        save: jest.fn().mockResolvedValue(true),
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      const result = await subscriptionService.resumeSubscription({
        subscriptionId: 'sub-123',
      });

      expect(mockSubscription.status).toBe('active');
      expect(mockSubscription.save).toHaveBeenCalled();
    });

    it('should throw error if subscription is not paused', async () => {
      const { Subscription } = global.sequelize;
      const mockSubscription = {
        id: 'sub-123',
        status: 'active', // Already active
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      await expect(
        subscriptionService.resumeSubscription({
          subscriptionId: 'sub-123',
        })
      ).rejects.toThrow(APIError);
    });
  });
});
