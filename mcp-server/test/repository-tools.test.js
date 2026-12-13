import test from "node:test";
import assert from "node:assert/strict";
import { registerRepositoryTools } from "../src/mcp/repository-tools.js";

function register(authContext,api){
 const tools=new Map();
 const server={registerTool(name,config,handler){tools.set(name,{config,handler});}};
 registerRepositoryTools(server,{api,authContext,oauthMetadataUrl:"https://devflow.example/.well-known/oauth-protected-resource"});
 return {tools,call(name,input){const entry=tools.get(name);return entry.handler(entry.config.inputSchema.parse(input));}};
}
test("write tools require github:write and advertise destructive approval metadata",async()=>{
 let called=0;
 const api={async createBranch(){called++;return{branch:"devflow/feature"};}};
 const input={repository:"alice/repo",baseBranch:"main",branchName:"feature",expectedBaseSha:"a".repeat(40),approval:"APPROVE"};
 const readOnly=register({identity:{userId:"user-a",scopes:["github:read"]}},api);
 const writeTool=readOnly.tools.get("github_create_branch");
 assert.equal(writeTool.config.annotations.readOnlyHint,false);
 assert.equal(writeTool.config.annotations.destructiveHint,true);
 assert.deepEqual(writeTool.config._meta.securitySchemes,[{type:"oauth2",scopes:["github:write"]}]);
 const denied=await readOnly.call("github_create_branch",input);
 assert.equal(denied.isError,true);
 assert.match(denied._meta["mcp/www_authenticate"][0],/insufficient_scope/);
 assert.equal(called,0);
 const authorized=register({identity:{userId:"user-a",scopes:["github:write"]}},api);
 const result=await authorized.call("github_create_branch",input);
 assert.equal(result.structuredContent.branch,"devflow/feature");
 assert.equal(called,1);
});
test("write tools fail closed when explicit approval is absent",async()=>{
 let called=0;
 const api={async createPullRequest(){called++;}};
 const tools=register({identity:{userId:"user-a",scopes:["github:write"]}},api);
 assert.throws(()=>tools.call("github_create_pull_request",{repository:"alice/repo",branchName:"feature",baseBranch:"main",title:"Feature"}));
 assert.equal(called,0);
});


test("connection management tools require read/write scopes and explicit primary-change approval",async()=>{
 let selected=null;
 const api={
  async listConnections({userId}){return{connections:[{id:"c1",login:"alice",isPrimary:true}],userId}},
  async setPrimaryConnection(args){if(args.approval!=="APPROVE")throw new Error("approval required");selected=args.connectionId;return{connectionId:selected,isPrimary:true}}
 };
 const read=register({identity:{userId:"user-a",scopes:["github:read"]}},api);
 const listing=await read.call("github_list_connections",{});
 assert.equal(listing.structuredContent.connections[0].login,"alice");
 const noWrite=await read.call("github_set_primary_connection",{connectionId:"11111111-1111-4111-8111-111111111111",approval:"APPROVE"});
 assert.equal(noWrite.isError,true);assert.equal(selected,null);
 const write=register({identity:{userId:"user-a",scopes:["github:write"]}},api);
 const changed=await write.call("github_set_primary_connection",{connectionId:"11111111-1111-4111-8111-111111111111",approval:"APPROVE"});
 assert.equal(changed.structuredContent.isPrimary,true);assert.equal(selected,"11111111-1111-4111-8111-111111111111");
});
