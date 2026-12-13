import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import {createServer} from "node:http";
import {Op} from "sequelize";
import {createGithubAuthRouter} from "../src/auth/github-router.js";
function fixtures(){
 const states=new Map(),users=new Map(),connections=new Map(),sessions=new Map();
 const models={
  OAuthState:{
   async create(v){const r={id:"s"+states.size,consumedAt:null,...v};states.set(v.stateHash,r);return r},
   async update(v,{where}){const r=states.get(where.stateHash);if(!r||r.consumedAt!==null||r.flow!==where.flow||!(r.expiresAt>where.expiresAt[Op.gt]))return[0];Object.assign(r,v);return[1]},
   async findOne({where}){return states.get(where.stateHash)||null}
  },
  User:{async findOrCreate({where,defaults}){let u=users.get(where.githubUserId);if(!u){u={id:"u-"+where.githubUserId,...defaults,update:async v=>Object.assign(u,v)};users.set(where.githubUserId,u)}return[u,false]},async findByPk(id){return [...users.values()].find(u=>u.id===id)||null}},
  GithubConnection:{
   async findOne({where}){return [...connections.values()].find(c=>c.githubUserId===String(where.githubUserId))||null},
   async create(v){const c={id:"c"+(connections.size+1),...v,update:async n=>Object.assign(c,n)};connections.set(c.id,c);return c}
  },
  BrowserSession:{
   async create(v){const row={id:"s"+(sessions.size+1),...v};sessions.set(v.sessionIdHash,row);return row},
   async findOne({where}){const row=sessions.get(where.sessionIdHash);return row&&row.userId===where.userId&&row.revokedAt===null&&row.expiresAt>where.expiresAt[Op.gt]?row:null},
   async update(v,{where}){let n=0;for(const row of sessions.values()){if(row.userId===where.userId&&(!where.sessionIdHash||row.sessionIdHash===where.sessionIdHash)&&row.revokedAt===null){Object.assign(row,v);n++}}return[n]}
  }
 };
 return{models,states,connections,sessions,users};
}
test("GitHub callback exchanges PKCE once, creates account session and rejects replay",async t=>{
 const{models,states,connections,sessions}=fixtures(),key=Buffer.alloc(32,9).toString("base64");
 const env={NODE_ENV:"test",GITHUB_APP_CLIENT_ID:"id",GITHUB_APP_CALLBACK_URL:"http://localhost/auth/github/callback",TOKEN_ENCRYPTION_KEY:key,SESSION_SIGNING_KEY:"s".repeat(64)};
 let exchanges=0;
 const githubClient={
  createAuthorizationUrl({state,codeChallenge}){const u=new URL("https://github.com/login/oauth/authorize");u.searchParams.set("state",state);u.searchParams.set("code_challenge",codeChallenge);return u.toString()},
  async exchangeCode({code,codeVerifier}){exchanges++;assert.ok(codeVerifier.length>=43);return{accessToken:code==="link-code"?"ghu_secondary":"ghu_demo",refreshToken:"ghr_demo",expiresIn:3600}},
  async fetchAuthenticatedUser({accessToken}){return accessToken==="ghu_secondary"?{id:988,login:"secondary-user"}:{id:987,login:"demo-user"}}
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
 const cookies=response.headers.getSetCookie();assert.equal(cookies.length,2);assert.match(cookies[0],/^devflow_session=.*HttpOnly/);assert.match(cookies[1],/^devflow_csrf=/);assert.equal(sessions.size,1);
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


test("an authenticated user can link a second GitHub identity and revoke browser sessions",async t=>{
 const{models,connections,sessions}=fixtures(),key=Buffer.alloc(32,7).toString("base64");
 const env={NODE_ENV:"test",GITHUB_APP_CLIENT_ID:"id",GITHUB_APP_CALLBACK_URL:"http://localhost/auth/github/callback",TOKEN_ENCRYPTION_KEY:key,SESSION_SIGNING_KEY:"s".repeat(64)};
 const githubClient={
  createAuthorizationUrl({state,codeChallenge}){const u=new URL("https://github.com/login/oauth/authorize");u.searchParams.set("state",state);u.searchParams.set("code_challenge",codeChallenge);return u.toString()},
  async exchangeCode({code}){return{accessToken:code==="link-code"?"ghu_secondary":"ghu_demo"}},
  async fetchAuthenticatedUser({accessToken}){return accessToken==="ghu_secondary"?{id:988,login:"secondary-user"}:{id:987,login:"demo-user"}}
 };
 const app=express();app.use(express.urlencoded({extended:false}));app.use("/auth",createGithubAuthRouter({models,sequelize:{transaction:fn=>fn({LOCK:{UPDATE:"UPDATE"}})},githubClient,env}));
 const server=createServer(app);await new Promise(r=>server.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>server.close(r)));
 const origin="http://127.0.0.1:"+server.address().port;
 const start=await fetch(origin+"/auth/github",{redirect:"manual"}),state=new URL(start.headers.get("location")).searchParams.get("state");
 const login=await fetch(origin+"/auth/github/callback?state="+state+"&code=login-code",{redirect:"manual"});
 const set=login.headers.getSetCookie(),cookieHeader=set.map(v=>v.split(";")[0]).join("; ");
 const csrfCookie=set.find(v=>v.startsWith("devflow_csrf=")).split(";")[0],csrf=decodeURIComponent(csrfCookie.slice(csrfCookie.indexOf("=")+1));
 const linkedStart=await fetch(origin+"/auth/github/link",{method:"POST",headers:{cookie:cookieHeader,"x-csrf-token":csrf},redirect:"manual"});
 assert.equal(linkedStart.status,302);
 const linkState=new URL(linkedStart.headers.get("location")).searchParams.get("state");
 const linked=await fetch(origin+"/auth/github/callback?state="+linkState+"&code=link-code",{headers:{cookie:cookieHeader},redirect:"manual"});
 assert.equal(linked.status,200);assert.equal(connections.size,2);
 assert.equal(new Set([...connections.values()].map(v=>v.userId)).size,1);
 const logout=await fetch(origin+"/auth/logout",{method:"POST",headers:{cookie:cookieHeader,"x-csrf-token":csrf}});
 assert.equal(logout.status,200);assert.equal((await logout.json()).status,"logged_out");
 const after=await fetch(origin+"/auth/github/link",{method:"POST",headers:{cookie:cookieHeader,"x-csrf-token":csrf}});
 assert.equal(after.status,403);
 assert.equal([...sessions.values()][0].revokedAt!==null,true);
});
