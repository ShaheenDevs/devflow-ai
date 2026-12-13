"use strict";
module.exports={async up(q,S){await q.addColumn("oauth_states","code_verifier_encrypted",{type:S.DataTypes.TEXT,allowNull:true})},async down(q){await q.removeColumn("oauth_states","code_verifier_encrypted")}};
