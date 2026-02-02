module.exports = (sequelize, DataTypes) => {
  const SubscriptionProduct = sequelize.define(
    'SubscriptionProduct',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      inventory: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      frequency_options: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      timestamps: true,
      underscored: true,
      tableName: 'subscription_products',
    }
  );

  SubscriptionProduct.associate = (models) => {
    SubscriptionProduct.hasMany(models.Subscription, {
      foreignKey: 'product_id',
      as: 'subscriptions',
    });
    SubscriptionProduct.hasMany(models.SubscriptionOrder, {
      foreignKey: 'product_id',
      as: 'orders',
    });
  };

  return SubscriptionProduct;
};
