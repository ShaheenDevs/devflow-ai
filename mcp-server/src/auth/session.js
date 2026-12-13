import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Op } from "sequelize";

const SECURE_COOKIE = "__Host-devflow_session";
const LOCAL_COOKIE = "devflow_session";
const CSRF_COOKIE = "devflow_csrf";
const TTL = 28800;
const hash = (value) => createHash("sha256").update(value, "utf8").digest("hex");
function sign(value, key) { return createHmac("sha256", key).update(value).digest("base64url"); }
function equal(a, b) { const x=Buffer.from(String(a||"")), y=Buffer.from(String(b||"")); return x.length===y.length && timingSafeEqual(x,y); }
function parse(header="") { const out={}; for(const part of header.split(";")){const i=part.indexOf("=");if(i<1)continue;try{out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim())}catch{}}return out; }
function cookie(name,value,{httpOnly,secure,maxAge}) { return name+"="+encodeURIComponent(value)+"; Path=/; SameSite=Lax"+(httpOnly?"; HttpOnly":"")+(secure?"; Secure":"")+"; Max-Age="+maxAge; }

export function createBrowserSession({userId,signingKey,secure=true,now=Date.now()}) {
  if(typeof userId!=="string"||!userId||typeof signingKey!=="string"||signingKey.length<32)throw new TypeError("A user ID and 32-character session signing key are required.");
  const sessionId=randomBytes(24).toString("base64url"),csrf=randomBytes(24).toString("base64url");
  const exp=Math.floor(now/1000)+TTL;
  const payload=Buffer.from(JSON.stringify({sub:userId,sid:sessionId,csrf,iat:Math.floor(now/1000),exp})).toString("base64url");
  return {
    sessionId,
    expiresAt:new Date(exp*1000),
    sessionCookie:cookie(secure?SECURE_COOKIE:LOCAL_COOKIE,payload+"."+sign(payload,signingKey),{httpOnly:true,secure,maxAge:TTL}),
    csrfCookie:cookie(CSRF_COOKIE,csrf,{httpOnly:false,secure,maxAge:TTL})
  };
}

export function readBrowserSession({cookieHeader,signingKey,csrfHeader,requireCsrf=true,now=Date.now()}) {
  if(typeof signingKey!=="string"||signingKey.length<32)return null;
  const cookies=parse(cookieHeader),parts=(cookies[SECURE_COOKIE]||cookies[LOCAL_COOKIE]||"").split(".");
  if(parts.length!==2||!equal(parts[1],sign(parts[0],signingKey)))return null;
  let data;try{data=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"))}catch{return null}
  if(!data||typeof data.sub!=="string"||!data.sub||typeof data.sid!=="string"||!data.sid||typeof data.csrf!=="string"||!Number.isInteger(data.exp)||data.exp<=Math.floor(now/1000)||!equal(cookies[CSRF_COOKIE],data.csrf)||(requireCsrf&&!equal(csrfHeader,data.csrf)))return null;
  return {userId:data.sub,sessionId:data.sid,expiresAt:data.exp};
}

export async function readActiveBrowserSession({models,cookieHeader,signingKey,csrfHeader,requireCsrf=true,now=Date.now()}) {
  if(!models?.BrowserSession)return null;
  const session=readBrowserSession({cookieHeader,signingKey,csrfHeader,requireCsrf,now});
  if(!session)return null;
  const row=await models.BrowserSession.findOne({where:{sessionIdHash:hash(session.sessionId),userId:session.userId,revokedAt:null,expiresAt:{[Op.gt]:new Date(now)} }});
  return row?session:null;
}

export function clearBrowserSession({secure=true}={}) {
  return [cookie(secure?SECURE_COOKIE:LOCAL_COOKIE,"",{httpOnly:true,secure,maxAge:0}),cookie(CSRF_COOKIE,"",{httpOnly:false,secure,maxAge:0})];
}
