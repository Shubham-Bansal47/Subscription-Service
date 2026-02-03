const APIError = require('../../utils/APIError');
const { mockCreateMockModels } = require('../../__tests__/fixtures/models.fixture');
const {
  createTestSubscriptionWithProduct,
  createTestOrder,
  createTestProduct,
} = require('../../__tests__/fixtures/test-data.fixture');

// Mock global.sequelize
jest.mock('../../models', () => mockCreateMockModels());

// Set up global.sequelize BEFORE requiring the service
global.sequelize = require('../../models');

const orderService = require('../order.service');

describe('Order Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateOrder', () => {
    it('should generate order when inventory is sufficient', async () => {
      // Arrange
      const { Subscription, SubscriptionProduct, SubscriptionOrder } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscriptionWithProduct({
        id: subscriptionId,
        product: createTestProduct({ inventory: 100 }),
        save: jest.fn().mockResolvedValue(true),
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue(null);
      SubscriptionOrder.create.mockResolvedValue(
        createTestOrder({
          id: 'order-123',
          subscription_id: subscriptionId,
          status: 'created',
          amount: 1499.0,
        })
      );

      // Act
      const result = await orderService.generateOrder({
        subscriptionId,
      });

      // Assert
      expect(result).toBeDefined();
      expect(SubscriptionOrder.create).toHaveBeenCalled();
      expect(SubscriptionProduct.decrement).toHaveBeenCalledWith('inventory', {
        by: 1,
        where: { id: mockSubscription.product.id },
        transaction: expect.anything(),
      });
      expect(mockSubscription.save).toHaveBeenCalled();
    });

    it('should create pending_stock order when inventory is insufficient', async () => {
      // Arrange
      const { Subscription, SubscriptionProduct, SubscriptionOrder } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscriptionWithProduct({
        id: subscriptionId,
        product: createTestProduct({ inventory: 0 }),
        save: jest.fn(),
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue(null);
      SubscriptionOrder.create.mockResolvedValue(
        createTestOrder({
          id: 'order-123',
          status: 'pending_stock',
        })
      );

      // Act
      const result = await orderService.generateOrder({
        subscriptionId,
      });

      // Assert
      expect(result.status).toBe('pending_stock');
      expect(mockSubscription.product.inventory).toBe(0);
      expect(SubscriptionProduct.decrement).not.toHaveBeenCalled();
    });

    it('should throw error if subscription is not active', async () => {
      // Arrange
      const { Subscription } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscriptionWithProduct({
        id: subscriptionId,
        status: 'paused',
        product: {
          ...createTestSubscriptionWithProduct().product,
        },
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      // Act & Assert
      await expect(
        orderService.generateOrder({
          subscriptionId,
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if order already exists for billing cycle', async () => {
      // Arrange
      const { Subscription, SubscriptionOrder } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscriptionWithProduct({
        id: subscriptionId,
        next_billing_date: '2024-03-20',
        product: {
          ...createTestSubscriptionWithProduct().product,
        },
      });
      const existingOrder = createTestOrder({
        id: 'existing-order',
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);
      SubscriptionOrder.findOne.mockResolvedValue(existingOrder);

      // Act & Assert
      await expect(
        orderService.generateOrder({
          subscriptionId,
        })
      ).rejects.toThrow(APIError);
    });
  });
});
