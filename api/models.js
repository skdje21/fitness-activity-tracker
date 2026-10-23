// Sequelize-модели ресурсов REST API (ПЗ2).
// Переиспользуем то же подключение к PostgreSQL, что и ПЗ1.
const { DataTypes } = require('sequelize');
const { sequelize } = require('../models/pzActivity');

const ApiUser = sequelize.define('ApiUser', {
    name:  { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
}, { tableName: 'api_users', timestamps: true });

const ApiActivity = sequelize.define('ApiActivity', {
    userId:      { type: DataTypes.INTEGER, allowNull: false },
    date:        { type: DataTypes.DATEONLY, allowNull: false },
    type:        { type: DataTypes.STRING,  allowNull: false },
    steps:       { type: DataTypes.INTEGER, allowNull: false },
    calories:    { type: DataTypes.FLOAT,   allowNull: false },
    durationMin: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'api_activities', timestamps: true });

const ApiGoal = sequelize.define('ApiGoal', {
    userId:    { type: DataTypes.INTEGER, allowNull: false },
    metric:    { type: DataTypes.STRING,  allowNull: false },
    target:    { type: DataTypes.FLOAT,   allowNull: false },
    period:    { type: DataTypes.STRING,  allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate:   { type: DataTypes.DATEONLY, allowNull: false },
}, { tableName: 'api_goals', timestamps: true });

// Связи между ресурсами
ApiUser.hasMany(ApiActivity, { foreignKey: 'userId' });
ApiActivity.belongsTo(ApiUser, { foreignKey: 'userId' });
ApiUser.hasMany(ApiGoal, { foreignKey: 'userId' });
ApiGoal.belongsTo(ApiUser, { foreignKey: 'userId' });

module.exports = { sequelize, ApiUser, ApiActivity, ApiGoal };
