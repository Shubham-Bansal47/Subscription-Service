const APIError = require('../../utils/APIError');
const { mockCreateMockModels } = require('../../__tests__/fixtures/models.fixture');
const {
  createTestCustomer,
  createTestProduct,
  createTestSubscription,
} = require('../../__tests__/fixtures/test-data.fixture');

// Mock global.sequelize
jest.mock('../../models', () => mockCreateMockModels());

// Set up global.sequelize BEFORE requiring the service
global.sequelize = require('../../models');

const subscriptionService = require('../subscription.service');

describe('Subscription Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createSubscription', () => {
    it('should create a subscription with valid data', async () => {
      // Arrange
      const { SubscriptionCustomer, SubscriptionProduct, Subscription } = global.sequelize;
      const customerId = 'cust-123';
      const productId = 'prod-123';
      const frequency = 'monthly';
      const mockCustomer = createTestCustomer({ id: customerId });
      const mockProduct = createTestProduct({
        id: productId,
        is_active: true,
        frequency_options: ['monthly', 'quarterly'],
        inventory: 100,
      });
      const mockSubscription = createTestSubscription({
        id: 'sub-123',
        customer_id: customerId,
        product_id: productId,
        status: 'active',
        frequency,
      });

      SubscriptionCustomer.findByPk.mockResolvedValue(mockCustomer);
      SubscriptionProduct.findByPk.mockResolvedValue(mockProduct);
      Subscription.create.mockResolvedValue(mockSubscription);

      // Act
      const result = await subscriptionService.createSubscription({
        customerId,
        productId,
        frequency,
      });

      // Assert
      expect(result).toBeDefined();
      expect(Subscription.create).toHaveBeenCalled();
    });

    it('should throw error if customer not found', async () => {
      // Arrange
      const { SubscriptionCustomer } = global.sequelize;
      const customerId = 'invalid';
      const productId = 'prod-123';
      const frequency = 'monthly';

      SubscriptionCustomer.findByPk.mockResolvedValue(null);

      // Act & Assert
      await expect(
        subscriptionService.createSubscription({
          customerId,
          productId,
          frequency,
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if product frequency not allowed', async () => {
      // Arrange
      const { SubscriptionCustomer, SubscriptionProduct } = global.sequelize;
      const customerId = 'cust-123';
      const productId = 'prod-123';
      const frequency = 'quarterly';
      const mockCustomer = createTestCustomer({ id: customerId });
      const mockProduct = createTestProduct({
        id: productId,
        is_active: true,
        frequency_options: ['monthly'],
        inventory: 100,
      });

      SubscriptionCustomer.findByPk.mockResolvedValue(mockCustomer);
      SubscriptionProduct.findByPk.mockResolvedValue(mockProduct);

      // Act & Assert
      await expect(
        subscriptionService.createSubscription({
          customerId,
          productId,
          frequency,
        })
      ).rejects.toThrow(APIError);
    });

    it('should throw error if product out of stock', async () => {
      // Arrange
      const { SubscriptionCustomer, SubscriptionProduct } = global.sequelize;
      const customerId = 'cust-123';
      const productId = 'prod-123';
      const frequency = 'monthly';
      const mockCustomer = createTestCustomer({ id: customerId });
      const mockProduct = createTestProduct({
        id: productId,
        is_active: true,
        frequency_options: ['monthly', 'quarterly'],
        inventory: 0,
      });

      SubscriptionCustomer.findByPk.mockResolvedValue(mockCustomer);
      SubscriptionProduct.findByPk.mockResolvedValue(mockProduct);

      // Act & Assert
      await expect(
        subscriptionService.createSubscription({
          customerId,
          productId,
          frequency,
        })
      ).rejects.toThrow(APIError);
    });
  });

  describe('pauseSubscription', () => {
    it('should pause an active subscription', async () => {
      // Arrange
      const { Subscription } = global.sequelize;
      const subscriptionId = 'sub-123';
      const reason = 'Test pause';
      const mockSubscription = createTestSubscription({
        id: subscriptionId,
        status: 'active',
        next_billing_date: '2024-03-20',
        save: jest.fn().mockResolvedValue(true),
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      // Act
      const result = await subscriptionService.pauseSubscription({
        subscriptionId,
        reason,
      });

      // Assert
      expect(mockSubscription.status).toBe('paused');
      expect(mockSubscription.save).toHaveBeenCalled();
    });

    it('should throw error if subscription is not active', async () => {
      // Arrange
      const { Subscription } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscription({
        id: subscriptionId,
        status: 'paused',
        next_billing_date: '2024-03-20',
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      // Act & Assert
      await expect(
        subscriptionService.pauseSubscription({
          subscriptionId,
        })
      ).rejects.toThrow(APIError);
    });
  });

  describe('resumeSubscription', () => {
    it('should resume a paused subscription', async () => {
      // Arrange
      const { Subscription } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscription({
        id: subscriptionId,
        status: 'paused',
        frequency: 'monthly',
        next_billing_date: '2024-03-20',
        save: jest.fn().mockResolvedValue(true),
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      // Act
      const result = await subscriptionService.resumeSubscription({
        subscriptionId,
      });

      // Assert
      expect(mockSubscription.status).toBe('active');
      expect(mockSubscription.save).toHaveBeenCalled();
    });

    it('should throw error if subscription is not paused', async () => {
      // Arrange
      const { Subscription } = global.sequelize;
      const subscriptionId = 'sub-123';
      const mockSubscription = createTestSubscription({
        id: subscriptionId,
        status: 'active',
      });

      Subscription.findByPk.mockResolvedValue(mockSubscription);

      // Act & Assert
      await expect(
        subscriptionService.resumeSubscription({
          subscriptionId,
        })
      ).rejects.toThrow(APIError);
    });
  });
});
