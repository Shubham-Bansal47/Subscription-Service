module.exports = (sequelize, DataTypes) => {
  const Subscription = sequelize.define(
    'Subscription',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      customer_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'subscription_customers',
          key: 'id',
        },
      },
      product_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'subscription_products',
          key: 'id',
        },
      },
      status: {
        type: DataTypes.ENUM('active', 'paused', 'canceled', 'auto_canceled'),
        allowNull: false,
        defaultValue: 'active',
      },
      frequency: {
        type: DataTypes.ENUM('monthly', 'quarterly'),
        allowNull: false,
      },
      next_billing_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      last_billing_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      soft_deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      timestamps: true,
      underscored: true,
      tableName: 'subscriptions',
      indexes: [
        {
          fields: ['customer_id'],
        },
        {
          fields: ['status'],
        },
        {
          fields: ['next_billing_date'],
        },
      ],
    }
  );

  Subscription.associate = (models) => {
    Subscription.belongsTo(models.SubscriptionCustomer, {
      foreignKey: 'customer_id',
      as: 'customer',
    });
    Subscription.belongsTo(models.SubscriptionProduct, {
      foreignKey: 'product_id',
      as: 'product',
    });
    Subscription.hasMany(models.SubscriptionOrder, {
      foreignKey: 'subscription_id',
      as: 'orders',
    });
    Subscription.hasMany(models.SubscriptionLog, {
      foreignKey: 'subscription_id',
      as: 'logs',
    });
  };

  return Subscription;
};
