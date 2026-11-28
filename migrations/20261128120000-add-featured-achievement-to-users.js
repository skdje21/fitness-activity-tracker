'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Закреплённое достижение — значок, который пользователь показывает
    // рядом со своим именем в рейтинге. Ссылка на справочник достижений:
    // тот же приём, что у Activities.type → ActivityTypes.name.
    await queryInterface.addColumn('Users', 'featuredAchievement', {
      type: Sequelize.STRING(50),
      allowNull: true,
    });

    await queryInterface.addConstraint('Users', {
      fields: ['featuredAchievement'],
      type: 'foreign key',
      name: 'fk_users_featured_achievement',
      references: { table: 'AchievementTypes', field: 'code' },
      onUpdate: 'cascade',   // переименование кода разойдётся по пользователям
      onDelete: 'set null',  // достижение убрали из каталога — значок просто снимается
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('Users', 'fk_users_featured_achievement');
    await queryInterface.removeColumn('Users', 'featuredAchievement');
  },
};
