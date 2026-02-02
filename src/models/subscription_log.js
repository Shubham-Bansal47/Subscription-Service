module.exports = (sequelize, DataTypes) => {
  const SubscriptionLog = sequelize.define(
    'SubscriptionLog',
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
      action: {
        type: DataTypes.ENUM(
          'create',
          'pause',
          'resume',
          'cancel',
          'modify',
          'auto_cancel'
        ),
        allowNull: false,
      },
      previous_state: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      new_state: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      timestamps: true,
      underscored: true,
      tableName: 'subscription_logs',
      indexes: [
        {
          fields: ['subscription_id'],
        },
      ],
    }
  );

  SubscriptionLog.associate = (models) => {
    SubscriptionLog.belongsTo(models.Subscription, {
      foreignKey: 'subscription_id',
      as: 'subscription',
    });
  };

  return SubscriptionLog;
};
