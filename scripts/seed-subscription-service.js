/* eslint-disable no-console */
const sequelize = require('../src/config/sequelize');
const { formatDateOnly, calculateNextBillingDate } = require('../src/utils/subscription-date-helper');

// Initialize sequelize
sequelize.init();

const {
  SubscriptionCustomer,
  SubscriptionProduct,
  Subscription,
  SubscriptionOrder,
} = global.sequelize;

const seedData = async () => {
  try {
    console.log('Starting seed process...');

    // Create customers
    const customers = await SubscriptionCustomer.bulkCreate(
      [
        {
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
        },
        {
          name: 'Jane Smith',
          email: 'jane.smith@example.com',
          phone: '+1234567891',
        },
        {
          name: 'Bob Johnson',
          email: 'bob.johnson@example.com',
          phone: '+1234567892',
        },
      ],
      { returning: true }
    );

    console.log(`Created ${customers.length} customers`);

    // Create products
    const products = await SubscriptionProduct.bulkCreate(
      [
        {
          name: 'Hair Care Kit - Basic',
          price: 1499.0,
          inventory: 100,
          frequency_options: ['monthly', 'quarterly'],
          is_active: true,
        },
        {
          name: 'Hair Care Kit - Advanced',
          price: 2499.0,
          inventory: 50,
          frequency_options: ['monthly', 'quarterly'],
          is_active: true,
        },
        {
          name: 'Scalp Treatment Pack',
          price: 999.0,
          inventory: 200,
          frequency_options: ['monthly'],
          is_active: true,
        },
      ],
      { returning: true }
    );

    console.log(`Created ${products.length} products`);

    // Create sample subscriptions
    const today = new Date();
    const nextBillingMonthly = calculateNextBillingDate(today, 'monthly');
    const nextBillingQuarterly = calculateNextBillingDate(today, 'quarterly');

    const subscriptions = await Subscription.bulkCreate(
      [
        {
          customer_id: customers[0].id,
          product_id: products[0].id,
          status: 'active',
          frequency: 'monthly',
          next_billing_date: formatDateOnly(nextBillingMonthly),
          last_billing_date: null,
        },
        {
          customer_id: customers[1].id,
          product_id: products[1].id,
          status: 'active',
          frequency: 'quarterly',
          next_billing_date: formatDateOnly(nextBillingQuarterly),
          last_billing_date: null,
        },
      ],
      { returning: true }
    );

    console.log(`Created ${subscriptions.length} subscriptions`);

    // Create sample orders
    const orders = await SubscriptionOrder.bulkCreate(
      [
        {
          subscription_id: subscriptions[0].id,
          product_id: products[0].id,
          status: 'completed',
          amount: products[0].price,
          billing_cycle_start: formatDateOnly(today),
          billing_cycle_end: formatDateOnly(nextBillingMonthly),
        },
      ],
      { returning: true }
    );

    console.log(`Created ${orders.length} orders`);

    console.log('Seed process completed successfully!');
    console.log('\nSample Data Summary:');
    console.log(`- Customers: ${customers.length}`);
    console.log(`- Products: ${products.length}`);
    console.log(`- Subscriptions: ${subscriptions.length}`);
    console.log(`- Orders: ${orders.length}`);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

// Run seed
seedData();
