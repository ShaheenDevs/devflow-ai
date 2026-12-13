import test from "node:test";import assert from "node:assert/strict";import{createBrowserSession,readBrowserSession,readActiveBrowserSession,clearBrowserSession}from"../src/auth/session.js";
const key="a".repeat(64);
test("session cookie integrity, expiry, CSRF and secure attributes",()=>{const s=createBrowserSession({userId:"user-1",signingKey:key,secure:true,now:1800000000000});assert.match(s.sessionCookie,/^__Host-devflow_session=.*HttpOnly; Secure;/);assert.match(s.csrfCookie,/^devflow_csrf=.*Secure;/);const a=s.sessionCookie.split(";")[0],b=s.csrfCookie.split(";")[0],csrf=decodeURIComponent(b.split("=")[1]),h=a+"; "+b;assert.equal(readBrowserSession({cookieHeader:h,signingKey:key,csrfHeader:csrf,now:1800000001000}).userId,"user-1");assert.equal(readBrowserSession({cookieHeader:h,signingKey:key,csrfHeader:"bad",now:1800000001000}),null);assert.equal(readBrowserSession({cookieHeader:h,signingKey:"b".repeat(64),csrfHeader:csrf,now:1800000001000}),null);assert.equal(readBrowserSession({cookieHeader:h,signingKey:key,csrfHeader:csrf,now:1800030000000}),null);assert.equal(clearBrowserSession().length,2)});
test("local cookie omits Secure and __Host prefix",()=>{const s=createBrowserSession({userId:"u",signingKey:key,secure:false});assert.match(s.sessionCookie,/^devflow_session=/);assert.doesNotMatch(s.sessionCookie,/; Secure/)});

test("server-side session record controls validity and revocation",async()=>{
 const {createHash}=await import("node:crypto");
 const session=createBrowserSession({userId:"user-2",signingKey:key,secure:false});
 const cookieHeader=[session.sessionCookie,session.csrfCookie].map(v=>v.split(";")[0]).join("; ");
 const csrf=decodeURIComponent(session.csrfCookie.split(";")[0].split("=")[1]);
 const row={sessionIdHash:createHash("sha256").update(session.sessionId).digest("hex"),userId:"user-2",expiresAt:session.expiresAt,revokedAt:null};
 const models={BrowserSession:{async findOne({where}){return row.sessionIdHash===where.sessionIdHash&&row.userId===where.userId&&row.revokedAt===null&&row.expiresAt>where.expiresAt[Object.getOwnPropertySymbols(where.expiresAt)[0]]?row:null}}};
 assert.equal((await readActiveBrowserSession({models,cookieHeader,signingKey:key,csrfHeader:csrf})).userId,"user-2");
 row.revokedAt=new Date();
 assert.equal(await readActiveBrowserSession({models,cookieHeader,signingKey:key,csrfHeader:csrf}),null);
});
