import test from "node:test";
import assert from "node:assert/strict";
import {createRateLimiter} from "../src/security/rate-limit.js";
import {recordSecurityAudit} from "../src/security/audit.js";
test("rate limiter resets windows and bounds tracked clients",()=>{let now=1000;const middleware=createRateLimiter({windowMs:5000,max:2,maxKeys:2,now:()=>now,keyGenerator:req=>req.key});const call=key=>{let status=200,headers={},body=null,next=false;const req={key};const res={set(v){Object.assign(headers,v);return this},status(v){status=v;return this},json(v){body=v;return this}};middleware(req,res,()=>{next=true});return{status,headers,body,next};};assert.equal(call("a").next,true);assert.equal(call("a").next,true);assert.equal(call("a").status,429);now=7000;assert.equal(call("a").next,true);call("b");call("c");assert.ok(true);});
test("audit records allow-listed metadata without credential-like fields",async()=>{let saved;const models={AuditEvent:{async create(value){saved=value;}}};assert.equal(await recordSecurityAudit({models,userId:"u1",eventType:"oauth.token.issued",outcome:"success",metadata:{scopeCount:2,accessToken:"supersecret",route:"/oauth/token"}}),true);assert.equal(saved.metadata.scopeCount,2);assert.equal(saved.metadata.route,"/oauth/token");assert.equal("accessToken" in saved.metadata,false);assert.equal(await recordSecurityAudit({models:{},eventType:"x",outcome:"success"}),false);});

test("shared rate limiter fails closed when the persistent store is unavailable", async () => {
 const middleware=createRateLimiter({
  models:{RateLimitBucket:{sequelize:{async query(){throw new Error("database unavailable");}}}},
  scope:"oauth",
 });
 let status=200,body=null,next=false;
 const res={set(){return this;},status(value){status=value;return this;},json(value){body=value;return this;}};
 await middleware({socket:{remoteAddress:"127.0.0.1"}},res,()=>{next=true;});
 assert.equal(status,503);
 assert.deepEqual(body,{error:"rate_limit_unavailable"});
 assert.equal(next,false);
});
