module.exports = (sequelize, DataTypes) => {
  const SubscriptionCustomer = sequelize.define(
    'SubscriptionCustomer',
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
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      timestamps: true,
      underscored: true,
      tableName: 'subscription_customers',
    }
  );

  SubscriptionCustomer.associate = (models) => {
    SubscriptionCustomer.hasMany(models.Subscription, {
      foreignKey: 'customer_id',
      as: 'subscriptions',
    });
  };

  return SubscriptionCustomer;
};
