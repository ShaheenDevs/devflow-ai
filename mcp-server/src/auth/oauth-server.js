import { Router } from "express";
import { createHash } from "node:crypto";
import { issueAuthorizationCode, consumeAuthorizationCode, issueMcpAccessToken, revokeMcpAccessToken } from "./persistence.js";
import { readActiveBrowserSession } from "./session.js";
import { recordSecurityAudit } from "../security/audit.js";

const SCOPES = new Set(["github:read","github:write"]);
const MAX_CLIENT_METADATA_BYTES = 32 * 1024;
const text = (value) => typeof value === "string" && value.length > 0 ? value : null;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const noStore = (res) => res.set({ "Cache-Control":"no-store", Pragma:"no-cache", "Referrer-Policy":"no-referrer" });
function canonicalBase(value) {
  const url = new URL(value);
  const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !localHttp) || url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) throw new TypeError("PUBLIC_BASE_URL must be a canonical HTTPS origin (HTTP is allowed only for loopback development).");
  return url.origin;
}
function isChatGptCimdUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname === "chatgpt.com" && !u.port && !u.username && !u.password && (u.pathname === "/oauth/client.json" || /^\/oauth\/[A-Za-z0-9_-]+\/client\.json$/.test(u.pathname)) && !u.search && !u.hash;
  } catch { return false; }
}
async function readBoundedJson(response) {
  const declared = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(declared) && declared > MAX_CLIENT_METADATA_BYTES) throw new Error("OAuth client metadata is too large.");
  let raw;
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_CLIENT_METADATA_BYTES) {
          await reader.cancel();
          throw new Error("OAuth client metadata is too large.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    raw = new TextDecoder("utf-8", {fatal:true}).decode(bytes);
  } else if (typeof response.text === "function") {
    raw = await response.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_CLIENT_METADATA_BYTES) throw new Error("OAuth client metadata is too large.");
  } else {
    const data = await response.json();
    raw = JSON.stringify(data);
    if (Buffer.byteLength(raw, "utf8") > MAX_CLIENT_METADATA_BYTES) throw new Error("OAuth client metadata is too large.");
    return data;
  }
  return JSON.parse(raw);
}
async function getClient(clientId, fetchImpl) {
  if (!isChatGptCimdUrl(clientId)) throw new Error("Unsupported OAuth client metadata URL.");
  const response = await fetchImpl(clientId, { headers:{accept:"application/json"}, redirect:"manual", signal:AbortSignal.timeout(5000) });
  if (!response.ok || response.status >= 300) throw new Error("OAuth client metadata could not be retrieved.");
  const data = await readBoundedJson(response);
  if (!data || (data.token_endpoint_auth_method && data.token_endpoint_auth_method !== "none") || !Array.isArray(data.redirect_uris) || data.redirect_uris.length < 1 || data.redirect_uris.length > 20 || data.redirect_uris.some((v) => typeof v !== "string")) throw new Error("OAuth client metadata is invalid.");
  return { name: typeof data.client_name === "string" ? data.client_name.slice(0,120) : "ChatGPT", redirects:new Set(data.redirect_uris) };
}
function validRedirect(uri, client) {
  try { const u=new URL(uri); return u.protocol === "https:" && !u.username && !u.password && !u.hash && client.redirects.has(u.toString()); } catch { return false; }
}
function authError(res, status=400, error="invalid_request") { return noStore(res).status(status).json({error}); }
export function createOAuthServerRouter({models,sequelize,env=process.env,fetchImpl=globalThis.fetch}) {
 const router=Router();
 let issuer,resource;
 issuer=canonicalBase(env.PUBLIC_BASE_URL); resource=canonicalBase(env.MCP_RESOURCE_URL||env.PUBLIC_BASE_URL);
 const metadata={
  issuer, authorization_endpoint:issuer+"/oauth/authorize", token_endpoint:issuer+"/oauth/token", revocation_endpoint:issuer+"/oauth/revoke",
  response_types_supported:["code"], grant_types_supported:["authorization_code"], code_challenge_methods_supported:["S256"],
  token_endpoint_auth_methods_supported:["none"], revocation_endpoint_auth_methods_supported:["none"],
  client_id_metadata_document_supported:true, authorization_response_iss_parameter_supported:true,
  scopes_supported:[...SCOPES], response_modes_supported:["query"]
 };
 router.get("/.well-known/oauth-authorization-server",(_req,res)=>res.json(metadata));
 router.get("/.well-known/oauth-protected-resource",(_req,res)=>res.json({
  resource, authorization_servers:[issuer], scopes_supported:[...SCOPES], bearer_methods_supported:["header"]
 }));
 router.get("/oauth/authorize",async(req,res)=>{
  const responseType=text(req.query.response_type),clientId=text(req.query.client_id),redirectUri=text(req.query.redirect_uri),state=text(req.query.state),challenge=text(req.query.code_challenge),method=text(req.query.code_challenge_method),requestedResource=text(req.query.resource),scopeText=text(req.query.scope)||"";
  if (!responseType||!clientId||!redirectUri||!state||!challenge||!method||!requestedResource||Object.values(req.query).some(Array.isArray)) return authError(res);
  if(responseType!=="code"||method!=="S256"||! /^[A-Za-z0-9_-]{43}$/.test(challenge)||requestedResource!==resource) return authError(res);
  const session=await readActiveBrowserSession({models,cookieHeader:req.headers.cookie,signingKey:env.SESSION_SIGNING_KEY,requireCsrf:false});
  if(!session){const returnTo=req.originalUrl;if(typeof returnTo!=="string"||returnTo.length>8192||!returnTo.startsWith("/oauth/authorize?"))return authError(res,401,"login_required");return noStore(res).redirect(302,"/auth/github?return_to="+encodeURIComponent(returnTo));}
  let client;
  try { client=await getClient(clientId,fetchImpl); } catch { return authError(res,400,"invalid_client"); }
  if(!validRedirect(redirectUri,client))return authError(res,400,"invalid_request");
  const scopes=[...new Set(scopeText.split(/\s+/).filter(Boolean))];
  if(scopes.some(s=>!SCOPES.has(s))){const target=new URL(redirectUri);target.searchParams.set("error","invalid_scope");target.searchParams.set("state",state);target.searchParams.set("iss",issuer);return noStore(res).redirect(302,target.toString())}
  noStore(res);
  const hidden={client_id:clientId,redirect_uri:redirectUri,state,code_challenge:challenge,resource,scope:scopes.join(" ")};
  const fields=Object.entries(hidden).map(([k,v])=>'<input type="hidden" name="'+escapeHtml(k)+'" value="'+escapeHtml(v)+'">').join("");
  const csrfCookie=(req.headers.cookie||"").split(";").map(v=>v.trim()).find(v=>v.startsWith("devflow_csrf=")||v.startsWith("__Host-devflow_csrf="));
  let csrf = "";
  if (csrfCookie) { try { csrf = decodeURIComponent(csrfCookie.slice(csrfCookie.indexOf("=")+1)); } catch { csrf = ""; } }
  return res.status(200).type("html").send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authorize DevFlow AI</title><main><h1>Authorize '+escapeHtml(client.name)+'</h1><p>Allow this client to access DevFlow AI on your behalf?</p><p>Requested permissions: '+escapeHtml(scopes.join(", ")||"No additional permissions")+'</p><form method="post" action="/oauth/authorize">'+fields+'<input type="hidden" name="csrf" value="'+escapeHtml(csrf)+'"><button name="decision" value="approve">Approve</button><button name="decision" value="deny">Deny</button></form></main></html>');
 });
 router.post("/oauth/authorize",async(req,res)=>{
  const {client_id:clientId,redirect_uri:redirectUri,state,code_challenge:challenge,resource:requestedResource,scope:scopeText="",decision,csrf}=req.body||{};
  if([clientId,redirectUri,state,challenge,requestedResource,decision,csrf].some(v=>typeof v!=="string")||Object.values(req.body||{}).some(Array.isArray))return authError(res);
  const session=await readActiveBrowserSession({models,cookieHeader:req.headers.cookie,signingKey:env.SESSION_SIGNING_KEY,csrfHeader:csrf});
  if(!session)return authError(res,403,"access_denied");
  let client;try{client=await getClient(clientId,fetchImpl)}catch{return authError(res,400,"invalid_client")}
  if(!validRedirect(redirectUri,client)||requestedResource!==resource||!/^[A-Za-z0-9_-]{43}$/.test(challenge))return authError(res);
  const scopes=[...new Set(String(scopeText).split(/\s+/).filter(Boolean))];
  if(scopes.some(s=>!SCOPES.has(s)))return authError(res,400,"invalid_scope");
  const target=new URL(redirectUri);target.searchParams.set("state",state);target.searchParams.set("iss",issuer);
  if(decision!=="approve"){await recordSecurityAudit({models,userId:session.userId,eventType:"oauth.consent.denied",outcome:"denied",metadata:{client:"chatgpt"}});target.searchParams.set("error","access_denied");return noStore(res).redirect(302,target.toString())}
  try{
   const issued=await issueAuthorizationCode({models,userId:session.userId,clientId,redirectUri,resource,codeChallenge:challenge,scopes,sequelize});
   await recordSecurityAudit({models,userId:session.userId,eventType:"oauth.consent.approved",outcome:"success",metadata:{scopeCount:scopes.length}});
   target.searchParams.set("code",issued.code);
   return noStore(res).redirect(302,target.toString());
  }catch{return authError(res,500,"server_error")}
 });
 router.post("/oauth/token",async(req,res)=>{
  const b=req.body||{},grant=text(b.grant_type),code=text(b.code),clientId=text(b.client_id),redirectUri=text(b.redirect_uri),verifier=text(b.code_verifier),requestedResource=text(b.resource);
  if(grant!=="authorization_code"||!code||!clientId||!redirectUri||!verifier||!requestedResource||Object.values(b).some(Array.isArray))return authError(res);
  let client;try{client=await getClient(clientId,fetchImpl)}catch{return authError(res,400,"invalid_client")}
  if(!validRedirect(redirectUri,client)||requestedResource!==resource)return authError(res,400,"invalid_grant");
  try{
   const identity=await consumeAuthorizationCode({models,sequelize,code,clientId,redirectUri,resource:requestedResource,codeVerifier:verifier});
   const token=await issueMcpAccessToken({models,userId:identity.userId,clientId,audience:resource,scopes:identity.scopes});
   await recordSecurityAudit({models,userId:identity.userId,eventType:"oauth.token.issued",outcome:"success",metadata:{scopeCount:identity.scopes.length}});
   return noStore(res).status(200).json({access_token:token.accessToken,token_type:"Bearer",expires_in:token.expiresIn,scope:identity.scopes.join(" ")});
  }catch{return authError(res,400,"invalid_grant")}
 });
 router.post("/oauth/revoke",async(req,res)=>{
  const token=text(req.body?.token);
  if(token){const revoked=await revokeMcpAccessToken({models,token}).catch(()=>false);await recordSecurityAudit({models,eventType:"oauth.token.revocation_requested",outcome:"success",metadata:{revoked}});}
  return noStore(res).status(200).send("");
 });
 return router;
}
export function createMcpBearerMiddleware({models,resource,metadataUrl}) {
 return async(req,res,next)=>{
  const header=req.get("authorization")||"";
  if(!/^Bearer [A-Za-z0-9_-]{40,}$/.test(header)){
   res.set("WWW-Authenticate",'Bearer resource_metadata="'+metadataUrl+'"').status(401).json({error:"unauthorized"});return;
  }
  try{
   const identity=await import("./persistence.js").then(m=>m.validateMcpAccessToken({models,token:header.slice(7),audience:resource}));
   if(!identity){res.set("WWW-Authenticate",'Bearer error="invalid_token", resource_metadata="'+metadataUrl+'"').status(401).json({error:"invalid_token"});return}
   req.auth=identity;next();
  }catch{res.status(500).json({error:"authorization_unavailable"})}
 };
}
