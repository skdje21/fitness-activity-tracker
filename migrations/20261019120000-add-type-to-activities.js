'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Activities', 'type', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'Другое',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Activities', 'type');
  }
};
