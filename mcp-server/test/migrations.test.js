import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { DataTypes } from "sequelize";
const require=createRequire(import.meta.url);
const packageJson=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
const migrations=[
 require("../src/db/migrations/20261213000000-create-oauth-schema.cjs"),
 require("../src/db/migrations/20261213010000-add-encrypted-pkce-verifier.cjs"),
 require("../src/db/migrations/20261213020000-add-oauth-state-return-to.cjs"),
 require("../src/db/migrations/20261213030000-add-multiple-github-connections-and-browser-sessions.cjs"),
 require("../src/db/migrations/20261214010000-create-rate-limit-buckets.cjs")
];
function queryInterface({duplicates=[]}={}){
 const calls=[];
 return {calls,sequelize:{async query(sql){calls.push(["query",sql]);if(sql.includes("information_schema.KEY_COLUMN_USAGE"))return [[{CONSTRAINT_NAME:"github_connections_ibfk_1"}],[]];return [duplicates.map(user_id=>({user_id})),[]];}},
  async createTable(name,columns){calls.push(["createTable",name,columns]);},
  async dropTable(name){calls.push(["dropTable",name]);},
  async addColumn(table,name,definition){calls.push(["addColumn",table,name,definition]);},
  async removeColumn(table,name){calls.push(["removeColumn",table,name]);},
  async addIndex(table,fields,options){calls.push(["addIndex",table,fields,options]);},
  async removeIndex(table,name){calls.push(["removeIndex",table,name]);},
  async removeConstraint(table,name){calls.push(["removeConstraint",table,name]);},
  async addConstraint(table,options){calls.push(["addConstraint",table,options]);},
  async showIndex(table){calls.push(["showIndex",table]);return[{name:"github_connections_user_id_unique",unique:true,fields:[{attribute:"user_id"}]},{name:"github_connections_github_user_id_unique",unique:true,fields:[{attribute:"github_user_id"}]}];}
 };
}
test("Sequelize CLI scripts target the committed migration directory",()=>{
 for(const script of ["db:migrate","db:migrate:status","db:migrate:undo"]){
  assert.match(packageJson.scripts[script],/--config config\/config\.cjs/);
  assert.match(packageJson.scripts[script],/--migrations-path src\/db\/migrations/);
 }
});
test("OAuth schema migrations create required tables and add PKCE/session columns in order",async()=>{
 const qi=queryInterface(),S={DataTypes};
 await migrations[0].up(qi,S);
 const created=qi.calls.filter(c=>c[0]==="createTable").map(c=>c[1]);
 assert.deepEqual(created,["users","github_connections","oauth_states","oauth_authorization_codes","oauth_access_tokens","security_audit_events"]);
 const connections=qi.calls.find(c=>c[0]==="createTable"&&c[1]==="github_connections")[2];
 assert.equal(connections.user_id.unique,true);
 assert.equal(connections.github_user_id.unique,true);
 await migrations[1].up(qi,S);await migrations[2].up(qi,S);await migrations[3].up(qi,S);await migrations[4].up(qi,S);
 assert.ok(qi.calls.some(c=>c[0]==="addColumn"&&c[1]==="oauth_states"&&c[2]==="code_verifier_encrypted"));
 assert.ok(qi.calls.some(c=>c[0]==="addColumn"&&c[1]==="oauth_states"&&c[2]==="return_to"));
 assert.ok(qi.calls.some(c=>c[0]==="createTable"&&c[1]==="browser_sessions"));
 assert.ok(qi.calls.some(c=>c[0]==="createTable"&&c[1]==="rate_limit_buckets"));
 assert.ok(qi.calls.some(c=>c[0]==="addIndex"&&c[1]==="rate_limit_buckets"&&c[2][0]==="reset_at"));
 assert.ok(qi.calls.some(c=>c[0]==="removeConstraint"&&c[2]==="github_connections_ibfk_1"));
 assert.ok(qi.calls.some(c=>c[0]==="removeIndex"&&c[2]==="github_connections_user_id_unique"));
 assert.ok(qi.calls.some(c=>c[0]==="addIndex"&&c[1]==="github_connections"&&c[2][0]==="user_id"&&!c[3]?.unique));
 assert.ok(qi.calls.some(c=>c[0]==="addConstraint"&&c[1]==="github_connections"&&c[2].name==="github_connections_user_id_fk"));
});
test("multiple-connection rollback refuses data loss before changing schema",async()=>{
 const qi=queryInterface({duplicates:["user-1"]});
 await assert.rejects(migrations[3].down(qi),/Cannot roll back multiple GitHub connections/);
 assert.equal(qi.calls.some(c=>c[0]==="dropTable"),false);
 assert.equal(qi.calls.some(c=>c[0]==="removeColumn"),false);
});
test("empty multiple-connection rollback restores the original unique user index",async()=>{
 const qi=queryInterface();
 await migrations[4].down(qi);await migrations[3].down(qi);
 assert.ok(qi.calls.some(c=>c[0]==="dropTable"&&c[1]==="rate_limit_buckets"));
 assert.ok(qi.calls.some(c=>c[0]==="dropTable"&&c[1]==="browser_sessions"));
 assert.ok(qi.calls.some(c=>c[0]==="addIndex"&&c[1]==="github_connections"&&c[2][0]==="user_id"&&c[3].unique===true));
 assert.ok(qi.calls.some(c=>c[0]==="removeConstraint"&&c[2]==="github_connections_ibfk_1"));
 assert.ok(qi.calls.some(c=>c[0]==="addConstraint"&&c[1]==="github_connections"&&c[2].name==="github_connections_user_id_fk"));
 assert.ok(qi.calls.some(c=>c[0]==="removeColumn"&&c[2]==="is_primary"));
});
test("all migration down functions drop or remove their own schema additions",async()=>{
 const qi=queryInterface();
 await migrations[4].down(qi);await migrations[3].down(qi);await migrations[2].down(qi);await migrations[1].down(qi);await migrations[0].down(qi);
 const dropped=qi.calls.filter(c=>c[0]==="dropTable").map(c=>c[1]);
 assert.deepEqual(dropped,["rate_limit_buckets","browser_sessions","security_audit_events","oauth_access_tokens","oauth_authorization_codes","oauth_states","github_connections","users"]);
 assert.ok(qi.calls.some(c=>c[0]==="removeColumn"&&c[1]==="oauth_states"&&c[2]==="return_to"));
 assert.ok(qi.calls.some(c=>c[0]==="removeColumn"&&c[1]==="oauth_states"&&c[2]==="code_verifier_encrypted"));
});
