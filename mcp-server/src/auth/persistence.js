import { createHash } from "node:crypto";
import { Op } from "sequelize";
import { createOpaqueValue, encryptSecret, decryptSecret, verifyPkceChallenge } from "./crypto.js";

const FLOWS = new Set(["github_login", "github_link", "mcp_authorize"]);
const hash = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const text = (value, name) => { if (typeof value !== "string" || !value.trim()) throw new TypeError(name + " is required."); return value; };
const expires = (now, ms) => new Date(now.getTime() + ms);
function modelsExist(models, names) { for (const name of names) if (!models?.[name]) throw new TypeError("Missing persistence model: " + name); }

export async function createOAuthState({ models, state, userId = null, flow = "github_login", codeChallenge, codeVerifier, redirectUri, resource = null, returnTo = null, now = new Date(), encryptionKey = process.env.TOKEN_ENCRYPTION_KEY }) {
  modelsExist(models, ["OAuthState"]); text(state, "OAuth state");
  if (returnTo !== null && (typeof returnTo !== "string" || returnTo.length > 8192 || !returnTo.startsWith("/oauth/authorize?") || returnTo.startsWith("//") || returnTo.includes("\\\\"))) throw new TypeError("Invalid OAuth return path.");
  if (!FLOWS.has(flow)) throw new TypeError("Unsupported OAuth flow.");
  if (flow === "github_login" ? userId !== null : !userId) throw new TypeError("OAuth state user binding does not match its flow.");
  if (typeof codeChallenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) throw new TypeError("A valid PKCE S256 challenge is required.");
  const callback = new URL(text(redirectUri, "Redirect URI"));
  const localHttp = callback.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(callback.hostname);
  if (callback.protocol !== "https:" && !localHttp) throw new TypeError("Redirect URI must use HTTPS (HTTP is allowed only for loopback development).");
  const row = await models.OAuthState.create({ stateHash: hash(state), userId, flow, codeChallenge, codeVerifierEncrypted: codeVerifier ? encryptSecret(codeVerifier, encryptionKey) : null, redirectUri: callback.toString(), resource, returnTo, expiresAt: expires(now, 600000) });
  return { id: row.id, expiresAt: row.expiresAt };
}

export async function consumeOAuthState({ models, sequelize, state, flow, now = new Date(), encryptionKey = process.env.TOKEN_ENCRYPTION_KEY }) {
  modelsExist(models, ["OAuthState"]); text(state, "OAuth state");
  if (!FLOWS.has(flow)) throw new TypeError("Unsupported OAuth flow.");
  const stateHash = hash(state);
  const consume = async (transaction) => {
    const [count] = await models.OAuthState.update({ consumedAt: now }, { where: { stateHash, flow, consumedAt: null, expiresAt: { [Op.gt]: now } }, transaction, silent: true });
    if (count !== 1) return null;
    return models.OAuthState.findOne({ where: { stateHash, flow }, transaction });
  };
  const row = sequelize ? await sequelize.transaction(consume) : await consume(undefined);
  if (!row) throw new Error("OAuth state is invalid, expired, or already used.");
  return { id: row.id, userId: row.userId, flow: row.flow, codeChallenge: row.codeChallenge, codeVerifier: row.codeVerifierEncrypted ? decryptSecret(row.codeVerifierEncrypted, encryptionKey) : null, redirectUri: row.redirectUri, resource: row.resource, returnTo: row.returnTo || null, expiresAt: row.expiresAt };
}

export async function issueAuthorizationCode({ models, userId, clientId, redirectUri, resource, codeChallenge, scopes = [], now = new Date() }) {
  modelsExist(models, ["AuthorizationCode"]); text(userId, "User ID"); text(clientId, "Client ID"); text(resource, "Resource URI");
  const callback = new URL(text(redirectUri, "Redirect URI"));
  if (typeof codeChallenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) throw new TypeError("A valid PKCE S256 challenge is required.");
  if (!Array.isArray(scopes) || scopes.some((s) => typeof s !== "string" || s.length > 100)) throw new TypeError("Invalid OAuth scopes.");
  const code = createOpaqueValue(32);
  const expiresAt = expires(now, 300000);
  await models.AuthorizationCode.create({ codeHash: hash(code), userId, clientId, redirectUri: callback.toString(), resource, codeChallenge, scopes: [...new Set(scopes)], expiresAt });
  return { code, expiresAt };
}

export async function consumeAuthorizationCode({ models, sequelize, code, clientId, redirectUri, resource, codeVerifier, now = new Date() }) {
  modelsExist(models, ["AuthorizationCode"]); text(code, "Authorization code"); text(clientId, "Client ID"); text(resource, "Resource URI");
  const callback = new URL(text(redirectUri, "Redirect URI")).toString();
  const codeHash = hash(code);
  const consume = async (transaction) => {
    const [count] = await models.AuthorizationCode.update({ consumedAt: now }, { where: { codeHash, clientId, redirectUri: callback, resource, consumedAt: null, expiresAt: { [Op.gt]: now } }, transaction, silent: true });
    if (count !== 1) return null;
    return models.AuthorizationCode.findOne({ where: { codeHash }, transaction });
  };
  // Consume before PKCE verification so a failed verifier cannot be retried.
  const row = sequelize ? await sequelize.transaction(consume) : await consume(undefined);
  if (!row) throw new Error("Authorization code is invalid, expired, or already used.");
  if (!verifyPkceChallenge(codeVerifier, row.codeChallenge)) throw new Error("Authorization code PKCE verification failed.");
  return { userId: row.userId, clientId: row.clientId, resource: row.resource, scopes: row.scopes };
}

function githubCredentialValues({userId,githubUser,token,encryptionKey,now,isPrimary=false}) {
  return {
    userId, githubUserId:String(githubUser.id), isPrimary, githubLogin:githubUser.login, avatarUrl:githubUser.avatarUrl||null,
    encryptedAccessToken:encryptSecret(token.accessToken,encryptionKey),
    encryptedRefreshToken:token.refreshToken?encryptSecret(token.refreshToken,encryptionKey):null,
    accessTokenExpiresAt:token.expiresIn?expires(now,token.expiresIn*1000):null,
    refreshTokenExpiresAt:token.refreshTokenExpiresIn?expires(now,token.refreshTokenExpiresIn*1000):null,
    tokenKeyVersion:"v1", permissions:token.scope?{scope:token.scope}:null,
    connectedAt:now, revokedAt:null,
  };
}

export async function connectGithubAccount({models,sequelize,githubUser,token,encryptionKey,now=new Date()}) {
  modelsExist(models,["User","GithubConnection"]);
  if(!githubUser||!Number.isSafeInteger(githubUser.id)||typeof githubUser.login!=="string")throw new TypeError("A verified GitHub identity is required.");
  if(!token||typeof token.accessToken!=="string"||!token.accessToken)throw new TypeError("A valid GitHub access token is required.");
  const persist=async(transaction)=>{
    let connection=await models.GithubConnection.findOne({where:{githubUserId:String(githubUser.id)},transaction,lock:transaction?.LOCK?.UPDATE});
    let user=connection?await models.User.findByPk(connection.userId,{transaction}):null;
    if(connection&&!user)throw new Error("Linked DevFlow account no longer exists.");
    if(!user){
      [user]=await models.User.findOrCreate({where:{githubUserId:String(githubUser.id)},defaults:{githubUserId:String(githubUser.id),githubLogin:githubUser.login,avatarUrl:githubUser.avatarUrl||null},transaction});
    }
    if (!connection) await user.update({githubLogin:githubUser.login,avatarUrl:githubUser.avatarUrl||null},{transaction});
    if(connection&&connection.userId!==user.id)throw new Error("GitHub account is already linked to another DevFlow identity.");
    const values=githubCredentialValues({userId:user.id,githubUser,token,encryptionKey,now,isPrimary:connection?.isPrimary??true});
    const saved=connection?await connection.update(values,{transaction}):await models.GithubConnection.create(values,{transaction});
    return {userId:user.id,githubUserId:String(githubUser.id),githubLogin:githubUser.login,connectionId:saved.id};
  };
  return sequelize?sequelize.transaction(persist):persist(undefined);
}

export async function linkGithubAccount({models,sequelize,userId,githubUser,token,encryptionKey,now=new Date()}) {
  modelsExist(models,["User","GithubConnection"]);text(userId,"User ID");
  if(!githubUser||!Number.isSafeInteger(githubUser.id)||typeof githubUser.login!=="string")throw new TypeError("A verified GitHub identity is required.");
  if(!token||typeof token.accessToken!=="string"||!token.accessToken)throw new TypeError("A valid GitHub access token is required.");
  const link=async(transaction)=>{
    const user=await models.User.findByPk(userId,{transaction,lock:transaction?.LOCK?.UPDATE});
    if(!user)throw new Error("DevFlow account was not found.");
    const existing=await models.GithubConnection.findOne({where:{githubUserId:String(githubUser.id)},transaction,lock:transaction?.LOCK?.UPDATE});
    if(existing&&existing.userId!==userId)throw new Error("This GitHub account is already linked to a different DevFlow account.");
    const values=githubCredentialValues({userId,githubUser,token,encryptionKey,now,isPrimary:existing?.isPrimary??false});
    const saved=existing?await existing.update(values,{transaction}):await models.GithubConnection.create(values,{transaction});
    return {userId,githubUserId:String(githubUser.id),githubLogin:githubUser.login,connectionId:saved.id};
  };
  return sequelize?sequelize.transaction(link):link(undefined);
}

export async function createBrowserSessionRecord({models,userId,sessionId,expiresAt,now=new Date()}) {
  modelsExist(models,["BrowserSession"]);text(userId,"User ID");text(sessionId,"Session ID");
  const row=await models.BrowserSession.create({sessionIdHash:hash(sessionId),userId,expiresAt,revokedAt:null,createdAt:now});
  return {id:row.id,userId,expiresAt};
}

export async function revokeBrowserSession({models,userId,sessionId,now=new Date()}) {
  modelsExist(models,["BrowserSession"]);text(userId,"User ID");text(sessionId,"Session ID");
  const [count]=await models.BrowserSession.update({revokedAt:now},{where:{sessionIdHash:hash(sessionId),userId,revokedAt:null}});
  return count===1;
}

export async function revokeAllBrowserSessions({models,userId,now=new Date()}) {
  modelsExist(models,["BrowserSession"]);text(userId,"User ID");
  const [count]=await models.BrowserSession.update({revokedAt:now},{where:{userId,revokedAt:null}});
  return count;
}

export async function rotateGithubCredentials({ models, sequelize, userId, previousEncryptedRefreshToken, token, encryptionKey, now = new Date() }) {
  modelsExist(models, ["GithubConnection"]); text(userId, "User ID"); text(previousEncryptedRefreshToken, "Expected refresh-token version");
  if (!token || typeof token.accessToken !== "string" || !token.accessToken) throw new TypeError("New GitHub access token is required.");
  const rotate = async (transaction) => {
    const values = {
      encryptedAccessToken: encryptSecret(token.accessToken, encryptionKey),
      encryptedRefreshToken: token.refreshToken ? encryptSecret(token.refreshToken, encryptionKey) : null,
      accessTokenExpiresAt: token.expiresIn ? expires(now, token.expiresIn * 1000) : null,
      refreshTokenExpiresAt: token.refreshTokenExpiresIn ? expires(now, token.refreshTokenExpiresIn * 1000) : null,
      permissions: token.scope ? { scope: token.scope } : null,
    };
    const [count] = await models.GithubConnection.update(values, { where: { userId, revokedAt: null, encryptedRefreshToken: previousEncryptedRefreshToken }, transaction });
    if (count !== 1) throw new Error("GitHub credentials changed or were revoked; refresh rotation was rejected.");
    return true;
  };
  return sequelize ? sequelize.transaction(rotate) : rotate(undefined);
}

export async function revokeGithubConnection({ models, sequelize, userId, now = new Date() }) {
  modelsExist(models, ["GithubConnection"]); text(userId, "User ID");
  const revoke = async (transaction) => {
    const [count] = await models.GithubConnection.update({ encryptedAccessToken: null, encryptedRefreshToken: null, revokedAt: now }, { where: { userId, revokedAt: null }, transaction });
    return count === 1;
  };
  return sequelize ? sequelize.transaction(revoke) : revoke(undefined);
}
export function decryptGithubCredential(envelope, encryptionKey) { return decryptSecret(envelope, encryptionKey); }

export async function issueMcpAccessToken({models,userId,clientId,audience,scopes=[],now=new Date(),ttlSeconds=3600}) {
  modelsExist(models,["AccessToken"]); text(userId,"User ID"); text(clientId,"Client ID"); text(audience,"Token audience");
  if(!Array.isArray(scopes)||scopes.some(s=>!["github:read","github:write"].includes(s)))throw new TypeError("Unsupported OAuth scope.");
  const accessToken=createOpaqueValue(32);
  await models.AccessToken.create({tokenHash:hash(accessToken),userId,clientId,audience,scopes:[...new Set(scopes)],expiresAt:expires(now,ttlSeconds*1000),revokedAt:null});
  return {accessToken,expiresIn:ttlSeconds};
}
export async function validateMcpAccessToken({models,token,audience,now=new Date()}) {
  modelsExist(models,["AccessToken"]); if(typeof token!=="string"||!token)return null;
  const row=await models.AccessToken.findOne({where:{tokenHash:hash(token),audience,revokedAt:null,expiresAt:{[Op.gt]:now}}});
  if(!row)return null;
  return {userId:row.userId,clientId:row.clientId,audience:row.audience,scopes:row.scopes};
}
export async function revokeMcpAccessToken({models,token,now=new Date()}) {
  modelsExist(models,["AccessToken"]); if(typeof token!=="string"||!token)return false;
  const [count]=await models.AccessToken.update({revokedAt:now},{where:{tokenHash:hash(token),revokedAt:null}});
  return count===1;
}
