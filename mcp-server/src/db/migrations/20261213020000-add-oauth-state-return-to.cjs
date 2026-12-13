"use strict";
module.exports={
 async up(queryInterface,Sequelize){await queryInterface.addColumn("oauth_states","return_to",{type:Sequelize.DataTypes.STRING(8192),allowNull:true})},
 async down(queryInterface){await queryInterface.removeColumn("oauth_states","return_to")}
};
