'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'featuredAchievement', {
      type: Sequelize.STRING(50),
      allowNull: true,
    });

    await queryInterface.addConstraint('Users', {
      fields: ['featuredAchievement'],
      type: 'foreign key',
      name: 'fk_users_featured_achievement',
      references: { table: 'AchievementTypes', field: 'code' },
      onUpdate: 'cascade',
      onDelete: 'set null',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('Users', 'fk_users_featured_achievement');
    await queryInterface.removeColumn('Users', 'featuredAchievement');
  },
};
