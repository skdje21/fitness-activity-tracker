'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Activity, { foreignKey: 'userId', as: 'activities' });
      User.belongsTo(models.AchievementType, {
        foreignKey: 'featuredAchievement', targetKey: 'code', as: 'featured',
      });
    }
  }
  User.init({
    name: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: null,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    failedLoginAttempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    lockUntil: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'user',
    },
    isBlocked: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    featuredAchievement: {
        type: DataTypes.STRING(50),
        allowNull: true,
        defaultValue: null,
    },
}, {
    sequelize,
    modelName: 'User',
});

  return User;
};