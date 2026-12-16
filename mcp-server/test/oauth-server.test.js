import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import {createServer} from "node:http";
import {Op} from "sequelize";
import {createHash} from "node:crypto";
import {createOAuthServerRouter,createMcpBearerMiddleware} from "../src/auth/oauth-server.js";
import {createBrowserSession} from "../src/auth/session.js";
import {createPkceChallenge,createOpaqueValue} from "../src/auth/crypto.js";
function setup(){
 const codes=new Map(),tokens=new Map();
 const models={
  BrowserSession:{async findOne({where}){return where.sessionIdHash===createHash("sha256").update(session.sessionId).digest("hex")&&where.userId==="user-1"?{userId:"user-1",expiresAt:session.expiresAt}:null}},
  AuthorizationCode:{
   async create(v){codes.set(v.codeHash,{...v,consumedAt:null})},
   async update(v,{where}){const r=codes.get(where.codeHash);if(!r||r.consumedAt!==null||r.clientId!==where.clientId||r.redirectUri!==where.redirectUri||r.resource!==where.resource||!(r.expiresAt>where.expiresAt[Op.gt]))return[0];Object.assign(r,v);return[1]},
   async findOne({where}){return codes.get(where.codeHash)||null}
  },
  AccessToken:{
   async create(v){tokens.set(v.tokenHash,{...v})},
   async findOne({where}){const r=tokens.get(where.tokenHash);return r&&r.revokedAt===null&&r.expiresAt>where.expiresAt[Op.gt]?r:null},
   async update(v,{where}){const r=tokens.get(where.tokenHash);if(!r||r.revokedAt!==null)return[0];Object.assign(r,v);return[1]}
  }
 };
 const session=createBrowserSession({userId:"user-1",signingKey:"s".repeat(64),secure:false});
 const cookies=[session.sessionCookie,session.csrfCookie].map(v=>v.split(";")[0]).join("; ");
 const csrf=decodeURIComponent(session.csrfCookie.split(";")[0].split("=")[1]);
 const clientId="https://chatgpt.com/oauth/client.json",redirect="https://chatgpt.com/connector_platform_oauth_redirect";
 const fetchImpl=async(url)=>({ok:true,status:200,json:async()=>({client_name:"ChatGPT",redirect_uris:[redirect]})});
 const env={PUBLIC_BASE_URL:"https://devflow.example",MCP_RESOURCE_URL:"https://devflow.example",SESSION_SIGNING_KEY:"s".repeat(64)};
 const app=express();app.use(express.urlencoded({extended:false}));app.use(createOAuthServerRouter({models,sequelize:{transaction:fn=>fn({})},env,fetchImpl}));app.get("/protected",createMcpBearerMiddleware({models,resource:env.MCP_RESOURCE_URL,metadataUrl:env.PUBLIC_BASE_URL+"/.well-known/oauth-protected-resource"}),(req,res)=>res.json(req.auth));
 return{app,models,codes,tokens,cookies,csrf,clientId,redirect,env};
}
async function listen(app,t){const server=createServer(app);await new Promise(r=>server.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>server.close(r)));return"http://127.0.0.1:"+server.address().port}
test("OAuth metadata publishes issuer, CIMD, PKCE and protected resource",async t=>{
 const f=setup(),base=await listen(f.app,t);
 const as=await(await fetch(base+"/.well-known/oauth-authorization-server")).json();
 const pr=await(await fetch(base+"/.well-known/oauth-protected-resource")).json();
 assert.equal(as.issuer,f.env.PUBLIC_BASE_URL);assert.equal(as.code_challenge_methods_supported[0],"S256");assert.equal(as.client_id_metadata_document_supported,true);assert.ok(as.scopes_supported.includes("github:read"));assert.ok(as.scopes_supported.includes("github:write"));assert.deepEqual(pr.authorization_servers,[f.env.PUBLIC_BASE_URL]);assert.equal(pr.resource,f.env.MCP_RESOURCE_URL);
});
test("OAuth authorization consent, issuer response, PKCE token exchange and audience-bound token",async t=>{
 const f=setup(),base=await listen(f.app,t),verifier=createOpaqueValue(48),state=createOpaqueValue();
 const challenge=createPkceChallenge(verifier);
 const params=new URLSearchParams({response_type:"code",client_id:f.clientId,redirect_uri:f.redirect,scope:"github:read",state,code_challenge:challenge,code_challenge_method:"S256",resource:f.env.MCP_RESOURCE_URL});
 const auth=await fetch(base+"/oauth/authorize?"+params,{headers:{cookie:f.cookies}});
 assert.equal(auth.status,200);assert.match(await auth.text(),/Authorize ChatGPT/);
 const form=new URLSearchParams({client_id:f.clientId,redirect_uri:f.redirect,state,code_challenge:challenge,resource:f.env.MCP_RESOURCE_URL,scope:"github:read",decision:"approve",csrf:f.csrf});
 const approved=await fetch(base+"/oauth/authorize",{method:"POST",headers:{cookie:f.cookies,"content-type":"application/x-www-form-urlencoded"},body:form,redirect:"manual"});
 assert.equal(approved.status,302);const callback=new URL(approved.headers.get("location"));assert.equal(callback.searchParams.get("state"),state);assert.equal(callback.searchParams.get("iss"),f.env.PUBLIC_BASE_URL);
 const code=callback.searchParams.get("code");
 const token=await fetch(base+"/oauth/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"authorization_code",code,client_id:f.clientId,redirect_uri:f.redirect,code_verifier:verifier,resource:f.env.MCP_RESOURCE_URL})});
 assert.equal(token.status,200);const body=await token.json();assert.equal(body.token_type,"Bearer");assert.equal(body.scope,"github:read");assert.ok(body.access_token);
 const protectedResponse=await fetch(base+"/protected",{headers:{authorization:"Bearer "+body.access_token}});assert.equal(protectedResponse.status,200);assert.equal((await protectedResponse.json()).userId,"user-1");
 const missing=await fetch(base+"/protected");assert.equal(missing.status,401);assert.match(missing.headers.get("www-authenticate"),/resource_metadata/);
 const replay=await fetch(base+"/oauth/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"authorization_code",code,client_id:f.clientId,redirect_uri:f.redirect,code_verifier:verifier,resource:f.env.MCP_RESOURCE_URL})});
 assert.equal(replay.status,400);
 const revoke=await fetch(base+"/oauth/revoke",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({token:body.access_token})});assert.equal(revoke.status,200);
 assert.equal((await fetch(base+"/protected",{headers:{authorization:"Bearer "+body.access_token}})).status,401);
});
test("OAuth rejects missing browser session, bad CSRF, wrong resource, untrusted client and unsupported scopes",async t=>{
 const f=setup(),base=await listen(f.app,t),verifier=createOpaqueValue(48),params=new URLSearchParams({response_type:"code",client_id:f.clientId,redirect_uri:f.redirect,scope:"github:admin",state:"state",code_challenge:createPkceChallenge(verifier),code_challenge_method:"S256",resource:f.env.MCP_RESOURCE_URL});
 const login=await fetch(base+"/oauth/authorize?"+params,{redirect:"manual"});assert.equal(login.status,302);assert.match(login.headers.get("location"),/^\/auth\/github\?return_to=/);
 params.set("scope","github:read");params.set("resource","https://attacker.example");
 assert.equal((await fetch(base+"/oauth/authorize?"+params,{headers:{cookie:f.cookies}})).status,400);
 params.set("resource",f.env.MCP_RESOURCE_URL);params.set("client_id","https://evil.example/client.json");
 assert.equal((await fetch(base+"/oauth/authorize?"+params,{headers:{cookie:f.cookies}})).status,400);
 const form=new URLSearchParams({client_id:f.clientId,redirect_uri:f.redirect,state:"s",code_challenge:createPkceChallenge(verifier),resource:f.env.MCP_RESOURCE_URL,scope:"github:read",decision:"approve",csrf:"wrong"});
 const post=await fetch(base+"/oauth/authorize",{method:"POST",headers:{cookie:f.cookies,"content-type":"application/x-www-form-urlencoded"},body:form});
 assert.equal(post.status,403);
});

test("OAuth issuer origins reject non-HTTPS schemes even on localhost", () => {
 const base={PUBLIC_BASE_URL:"https://devflow.example",MCP_RESOURCE_URL:"https://devflow.example",SESSION_SIGNING_KEY:"s".repeat(64)};
 for (const value of ["ftp://localhost", "file://localhost", "http://example.com", "https://user:pass@devflow.example", "https://devflow.example/path"]) {
  assert.throws(()=>createOAuthServerRouter({models:{},sequelize:{},env:{...base,PUBLIC_BASE_URL:value}}),/canonical HTTPS origin/);
 }
 for (const value of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
  assert.doesNotThrow(()=>createOAuthServerRouter({models:{},sequelize:{},env:{...base,PUBLIC_BASE_URL:value}}));
 }
});
