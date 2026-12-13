import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import {createServer} from "node:http";
import {Op} from "sequelize";
import {createGithubAuthRouter} from "../src/auth/github-router.js";
function fixtures(){
 const states=new Map(),users=new Map(),connections=new Map();
 const models={
  OAuthState:{
   async create(v){const r={id:"s"+states.size,consumedAt:null,...v};states.set(v.stateHash,r);return r},
   async update(v,{where}){const r=states.get(where.stateHash);if(!r||r.consumedAt!==null||r.flow!==where.flow||!(r.expiresAt>where.expiresAt[Op.gt]))return[0];Object.assign(r,v);return[1]},
   async findOne({where}){return states.get(where.stateHash)||null}
  },
  User:{async findOrCreate({where,defaults}){let u=users.get(where.githubUserId);if(!u){u={id:"u-"+where.githubUserId,...defaults,update:async v=>Object.assign(u,v)};users.set(where.githubUserId,u)}return[u,false]}},
  GithubConnection:{
   async findOne({where}){return[...connections.values()].find(c=>c.userId===where[Op.or][0].userId||c.githubUserId===where[Op.or][1].githubUserId)||null},
   async create(v){const c={id:"c1",...v,update:async n=>Object.assign(c,n)};connections.set(c.id,c);return c}
  }
 };
 return{models,states,connections};
}
test("GitHub callback exchanges PKCE once, creates account session and rejects replay",async t=>{
 const{models,states,connections}=fixtures(),key=Buffer.alloc(32,9).toString("base64");
 const env={NODE_ENV:"test",GITHUB_APP_CLIENT_ID:"id",GITHUB_APP_CALLBACK_URL:"http://localhost/auth/github/callback",TOKEN_ENCRYPTION_KEY:key,SESSION_SIGNING_KEY:"s".repeat(64)};
 let exchanges=0;
 const githubClient={
  createAuthorizationUrl({state,codeChallenge}){const u=new URL("https://github.com/login/oauth/authorize");u.searchParams.set("state",state);u.searchParams.set("code_challenge",codeChallenge);return u.toString()},
  async exchangeCode({code,codeVerifier}){exchanges++;assert.equal(code,"oauth-code");assert.ok(codeVerifier.length>=43);return{accessToken:"ghu_demo",refreshToken:"ghr_demo",expiresIn:3600}},
  async fetchAuthenticatedUser({accessToken}){assert.equal(accessToken,"ghu_demo");return{id:987,login:"demo-user"}}
 };
 const app=express();app.use("/auth",createGithubAuthRouter({models,sequelize:{transaction:fn=>fn({LOCK:{UPDATE:"UPDATE"}})},githubClient,env}));
 const server=createServer(app);await new Promise(r=>server.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>server.close(r)));
 const origin="http://127.0.0.1:"+server.address().port;
 const returnTo="/oauth/authorize?response_type=code&state=client-state";
 const start=await fetch(origin+"/auth/github?return_to="+encodeURIComponent(returnTo),{redirect:"manual"});assert.equal(start.status,302);
 const auth=new URL(start.headers.get("location")),state=auth.searchParams.get("state");assert.ok(state);
 const saved=[...states.values()][0];assert.ok(saved.codeVerifierEncrypted);assert.notEqual(saved.codeVerifierEncrypted,saved.codeChallenge);
 const callback=origin+"/auth/github/callback?state="+encodeURIComponent(state)+"&code=oauth-code";
 const response=await fetch(callback,{redirect:"manual"});assert.equal(response.status,302);assert.equal(response.headers.get("location"),returnTo);assert.equal(exchanges,1);assert.equal(connections.size,1);
 const cookies=response.headers.getSetCookie();assert.equal(cookies.length,2);assert.match(cookies[0],/^devflow_session=.*HttpOnly/);assert.match(cookies[1],/^devflow_csrf=/);
 assert.equal((await fetch(callback)).status,400);assert.equal(exchanges,1);
});
test("GitHub callback rejects missing, duplicate and unknown state",async t=>{
 const{models}=fixtures(),key=Buffer.alloc(32,4).toString("base64");
 const env={NODE_ENV:"test",GITHUB_APP_CLIENT_ID:"id",GITHUB_APP_CALLBACK_URL:"https://devflow.example/auth/github/callback",TOKEN_ENCRYPTION_KEY:key,SESSION_SIGNING_KEY:"s".repeat(64)};
 const app=express();app.use("/auth",createGithubAuthRouter({models,sequelize:{transaction:fn=>fn({})},githubClient:{createAuthorizationUrl:()=>"https://github.com"},env}));
 const server=createServer(app);await new Promise(r=>server.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>server.close(r)));
 const url="http://127.0.0.1:"+server.address().port+"/auth/github/callback";
 assert.equal((await fetch(url.replace("/auth/github/callback","/auth/github")+"?return_to="+encodeURIComponent("https://evil.example/"))).status,400);
 assert.equal((await fetch(url+"?code=x")).status,400);assert.equal((await fetch(url+"?state=a&state=b&code=x")).status,400);assert.equal((await fetch(url+"?state=unknown&code=x")).status,400);
});
