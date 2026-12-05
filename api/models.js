// Sequelize-модели ресурсов REST API (ПЗ2).
// Переиспользуем то же подключение к PostgreSQL, что и ПЗ1.
const { DataTypes } = require('sequelize');
const { sequelize } = require('../models/pzActivity');

// Длины строк заданы явно — они попадают в схему БД как VARCHAR(n).
// Уникальность email создаётся отдельным именованным ограничением
// (в models/constraints.js), иначе sync({alter:true}) плодит его дубликаты.
const ApiUser = sequelize.define('ApiUser', {
    name:  { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false },
}, { tableName: 'api_users', timestamps: true });

const ApiActivity = sequelize.define('ApiActivity', {
    userId:      { type: DataTypes.INTEGER, allowNull: false },
    date:        { type: DataTypes.DATEONLY, allowNull: false },
    type:        { type: DataTypes.STRING(20), allowNull: false },
    steps:       { type: DataTypes.INTEGER, allowNull: false },
    calories:    { type: DataTypes.FLOAT,   allowNull: false },
    durationMin: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'api_activities', timestamps: true });

const ApiGoal = sequelize.define('ApiGoal', {
    userId:    { type: DataTypes.INTEGER, allowNull: false },
    metric:    { type: DataTypes.STRING(20), allowNull: false },
    target:    { type: DataTypes.FLOAT,   allowNull: false },
    period:    { type: DataTypes.STRING(10), allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate:   { type: DataTypes.DATEONLY, allowNull: false },
}, { tableName: 'api_goals', timestamps: true });

// Связи между ресурсами
ApiUser.hasMany(ApiActivity, { foreignKey: 'userId' });
ApiActivity.belongsTo(ApiUser, { foreignKey: 'userId' });
ApiUser.hasMany(ApiGoal, { foreignKey: 'userId' });
ApiGoal.belongsTo(ApiUser, { foreignKey: 'userId' });

module.exports = { sequelize, ApiUser, ApiActivity, ApiGoal };
