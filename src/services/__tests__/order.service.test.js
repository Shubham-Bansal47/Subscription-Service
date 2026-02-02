const orderService = require('../order.service');
const APIError = require('../../utils/APIError');
const httpStatus = require('http-status');

// Mock global.sequelize
jest.mock('../../models', () => {
  const mockProduct = {
    id: 'prod-123',
    name: 'Test Product',
    price: 1499.0,
    inventory: 100,
    save: jest.fn(),
  };

  const mockSubscription = {
    id: 'sub-123',
    status: 'active',
    product_id: 'prod-123',
    frequency: 'monthly',
    next_billing_date: '2024-03-20',
    last_billing_date: null,
    created_at: new Date('2024-02-20'),
    save: jest.fn(),
  };

  return {
    Subscription: {
      findByPk: jest.fn(),
    },
    SubscriptionProduct: mockProduct,
    SubscriptionOrder: {
      create: jest.fn(),
      findOne: jest.fn(),
      findAll: jest.fn(),
    },
    SubscriptionLog: {
      create: jest.fn(),
    },
  };
});

describe('Order Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock is already set up, just ensure global.sequelize is available
    if (!global.sequelize) {
      global.sequelize = require('../../models');
    }
  });

  describe('generateOrder', () => {
    it('should generate order when inventory is sufficient', async () => {
      const { Subscription, SubscriptionProduct, SubscriptionOrder } = global.sequelize;

      const mockSubscription = {
        id: 'sub-123',
        status: 'active',
        product_id: 'prod-123',
        frequency: 'monthly',
        next_billing_date: '2024-03-20',
        last_billing_date: null,
        created_at: new Date('2024-02-20'),
        product: {
          id: 'prod-123',
          price: 1499.0,
          inventory: 100,
          save: jest.fn(),
        },
        save: jest.fn(),
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue(null); // No existing order
      SubscriptionOrder.create.mockResolvedValue({
        id: 'order-123',
        subscription_id: 'sub-123',
        status: 'created',
        amount: 1499.0,
      });

      const result = await orderService.generateOrder({
        subscriptionId: 'sub-123',
      });

      expect(result).toBeDefined();
      expect(SubscriptionOrder.create).toHaveBeenCalled();
      expect(mockSubscription.product.inventory).toBe(99); // Decremented
      expect(mockSubscription.product.save).toHaveBeenCalled();
    });

    it('should create pending_stock order when inventory is insufficient', async () => {
      const { Subscription, SubscriptionOrder } = global.sequelize;

      const mockSubscription = {
        id: 'sub-123',
        status: 'active',
        product_id: 'prod-123',
        frequency: 'monthly',
        next_billing_date: '2024-03-20',
        last_billing_date: null,
        created_at: new Date('2024-02-20'),
        product: {
          id: 'prod-123',
          price: 1499.0,
          inventory: 0, // Out of stock
        },
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue(null);
      SubscriptionOrder.create.mockResolvedValue({
        id: 'order-123',
        status: 'pending_stock',
      });

      const result = await orderService.generateOrder({
        subscriptionId: 'sub-123',
      });

      expect(result.status).toBe('pending_stock');
      expect(mockSubscription.product.inventory).toBe(0); // Not decremented
    });

    it('should throw error if subscription is not active', async () => {
      const { Subscription } = global.sequelize;

      const mockSubscription = {
        id: 'sub-123',
        status: 'paused', // Not active
        product: {
          id: 'prod-123',
          price: 1499.0,
        },
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      await expect(
        orderService.generateOrder({
          subscriptionId: 'sub-123',
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if order already exists for billing cycle', async () => {
      const { Subscription, SubscriptionOrder } = global.sequelize;

      const mockSubscription = {
        id: 'sub-123',
        status: 'active',
        next_billing_date: '2024-03-20',
        product: {
          id: 'prod-123',
          price: 1499.0,
        },
      };

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue({
        id: 'existing-order',
      }); // Existing order found

      await expect(
        orderService.generateOrder({
          subscriptionId: 'sub-123',
        })
      ).rejects.toThrow(APIError);
    });
  });
});
