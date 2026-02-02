module.exports = (sequelize, DataTypes) => {
  const SubscriptionOrder = sequelize.define(
    'SubscriptionOrder',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      subscription_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'subscriptions',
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
        type: DataTypes.ENUM('created', 'pending_stock', 'completed', 'canceled'),
        allowNull: false,
        defaultValue: 'created',
      },
      amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      billing_cycle_start: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      billing_cycle_end: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
    },
    {
      timestamps: true,
      underscored: true,
      tableName: 'subscription_orders',
      indexes: [
        {
          fields: ['subscription_id'],
        },
      ],
    }
  );

  SubscriptionOrder.associate = (models) => {
    SubscriptionOrder.belongsTo(models.Subscription, {
      foreignKey: 'subscription_id',
      as: 'subscription',
    });
    SubscriptionOrder.belongsTo(models.SubscriptionProduct, {
      foreignKey: 'product_id',
      as: 'product',
    });
  };

  return SubscriptionOrder;
};
