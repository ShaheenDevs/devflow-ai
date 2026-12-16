import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { Op } from "sequelize";
import { createOpaqueValue, createPkceChallenge } from "../src/auth/crypto.js";
import { createOAuthState, consumeOAuthState, issueAuthorizationCode, consumeAuthorizationCode, connectGithubAccount, linkGithubAccount, createBrowserSessionRecord, revokeBrowserSession, revokeAllBrowserSessions, rotateGithubCredentials, revokeGithubConnection, decryptGithubCredential, issueMcpAccessToken, validateMcpAccessToken, revokeMcpAccessToken } from "../src/auth/persistence.js";

function sequelizeStub() { return { transaction: async (fn) => fn({ LOCK: { UPDATE: "UPDATE" } }) }; }
function oneTimeModel() {
  const rows = new Map();
  return {
    rows,
    async create(v) { const row = { id: String(rows.size + 1), consumedAt: null, ...v }; rows.set(v.stateHash || v.codeHash, row); return row; },
    async update(v, { where }) {
      const key = where.stateHash || where.codeHash; const row = rows.get(key); const gt = where.expiresAt?.[Op.gt];
      if (!row || row.consumedAt !== null || (where.flow && row.flow !== where.flow) || (where.clientId && row.clientId !== where.clientId) || (where.redirectUri && row.redirectUri !== where.redirectUri) || (where.resource && row.resource !== where.resource) || (gt && !(row.expiresAt > gt))) return [0];
      Object.assign(row, v); return [1];
    },
    async findOne({ where }) { return rows.get(where.stateHash || where.codeHash) || null; },
  };
}

test("first GitHub login state is hash-only, anonymous, expiring and single-use", async () => {
  const OAuthState = oneTimeModel(); const models = { OAuthState }; const state = createOpaqueValue(); const verifier = createOpaqueValue(48);
  await createOAuthState({ models, state, codeChallenge: createPkceChallenge(verifier), redirectUri: "https://devflow.example.com/github/callback" });
  const row = await consumeOAuthState({ models, sequelize: sequelizeStub(), state, flow: "github_login" });
  assert.equal(row.userId, null); assert.equal(row.flow, "github_login");
  assert.equal(OAuthState.rows.has(state), false);
  assert.equal(OAuthState.rows.has(createHash("sha256").update(state).digest("hex")), true);
  await assert.rejects(consumeOAuthState({ models, state, flow: "github_login" }), /already used/);
});

test("PKCE verifier is encrypted at rest and returned only after one-time state consumption", async () => {
  const key = randomBytes(32).toString("base64");
  const models = { OAuthState: oneTimeModel() };
  const state = createOpaqueValue();
  const verifier = createOpaqueValue(48);
  await createOAuthState({ models, state, codeChallenge: createPkceChallenge(verifier), codeVerifier: verifier,
    redirectUri: "https://devflow.example/callback", encryptionKey: key });
  const stored = models.OAuthState.rows.get(createHash("sha256").update(state).digest("hex"));
  assert.notEqual(stored.codeVerifierEncrypted, verifier);
  const consumed = await consumeOAuthState({ models, sequelize: sequelizeStub(), state, flow: "github_login", encryptionKey: key });
  assert.equal(consumed.codeVerifier, verifier);
  await assert.rejects(consumeOAuthState({ models, state, flow: "github_login", encryptionKey: key }), /already used/);
});

test("state cannot be consumed under another flow or after expiry", async () => {
  const models = { OAuthState: oneTimeModel() }; const state = createOpaqueValue(); const now = new Date("2026-12-13T00:00:00Z");
  await createOAuthState({ models, state, codeChallenge: "A".repeat(43), redirectUri: "https://devflow.example.com/cb", now });
  await assert.rejects(consumeOAuthState({ models, state, flow: "mcp_authorize", now }), /invalid, expired/);
  await assert.rejects(consumeOAuthState({ models, state, flow: "github_login", now: new Date(now.getTime() + 11 * 60_000) }), /invalid, expired/);
});

test("authorization code binds client, redirect, resource and PKCE and is one-time", async () => {
  const models = { AuthorizationCode: oneTimeModel() }; const verifier = createOpaqueValue(48);
  const issued = await issueAuthorizationCode({ models, userId: "user-1", clientId: "client-1", redirectUri: "https://client.example/callback", resource: "https://devflow.example/mcp", codeChallenge: createPkceChallenge(verifier), scopes: ["repo:read"] });
  const args = { models, sequelize: sequelizeStub(), code: issued.code, clientId: "client-1", redirectUri: "https://client.example/callback", resource: "https://devflow.example/mcp" };
  assert.deepEqual(await consumeAuthorizationCode({ ...args, codeVerifier: verifier }), { userId: "user-1", clientId: "client-1", resource: "https://devflow.example/mcp", scopes: ["repo:read"] });
  await assert.rejects(consumeAuthorizationCode({ ...args, codeVerifier: verifier }), /already used/);
});

test("failed PKCE burns authorization code", async () => {
  const models = { AuthorizationCode: oneTimeModel() }; const verifier = createOpaqueValue(48);
  const issued = await issueAuthorizationCode({ models, userId: "u", clientId: "c", redirectUri: "https://client.example/cb", resource: "https://devflow.example/mcp", codeChallenge: createPkceChallenge(verifier) });
  const args = { models, sequelize: sequelizeStub(), code: issued.code, clientId: "c", redirectUri: "https://client.example/cb", resource: "https://devflow.example/mcp" };
  await assert.rejects(consumeAuthorizationCode({ ...args, codeVerifier: createOpaqueValue(48) }), /PKCE verification failed/);
  await assert.rejects(consumeAuthorizationCode({ ...args, codeVerifier: verifier }), /already used/);
});

test("GitHub credentials are encrypted and account identities are separated", async () => {
  const key = randomBytes(32).toString("base64"); const users = new Map(); const connections = new Map();
  const models = {
    User: { async findOrCreate({ where, defaults }) { let u = users.get(where.githubUserId); if (!u) { u = { id: "u" + (users.size + 1), ...defaults, update: async (v) => Object.assign(u, v) }; users.set(where.githubUserId, u); } return [u, false]; }, async findByPk(id) { return [...users.values()].find(u=>u.id===id)||null; } },
    GithubConnection: {
      async findOne({ where }) { return [...connections.values()].find(c => c.githubUserId === String(where.githubUserId)) || null; },
      async create(v) { const c = { id: "c" + (connections.size + 1), ...v, update: async (n) => Object.assign(c, n) }; connections.set(c.id, c); return c; },
    },
  };
  const a = await connectGithubAccount({ models, githubUser: { id: 11, login: "alice" }, token: { accessToken: "ghu_a", refreshToken: "ghr_a" }, encryptionKey: key });
  const b = await connectGithubAccount({ models, githubUser: { id: 22, login: "bob" }, token: { accessToken: "ghu_b" }, encryptionKey: key });
  assert.notEqual(a.userId, b.userId);
  const stored = connections.get(a.connectionId);
  assert.equal(decryptGithubCredential(stored.encryptedAccessToken, key), "ghu_a");
  assert.equal(decryptGithubCredential(stored.encryptedRefreshToken, key), "ghr_a");
});

test("refresh rotation rejects replay and disconnect erases stored secrets", async () => {
  const key = randomBytes(32).toString("base64"); const row = { userId: "u", revokedAt: null, encryptedRefreshToken: "old", encryptedAccessToken: "old" };
  const models = { GithubConnection: { async update(values, { where }) { if (row.userId !== where.userId || row.revokedAt !== where.revokedAt || (Object.hasOwn(where, "encryptedRefreshToken") && row.encryptedRefreshToken !== where.encryptedRefreshToken)) return [0]; Object.assign(row, values); return [1]; } } };
  await rotateGithubCredentials({ models, userId: "u", previousEncryptedRefreshToken: "old", token: { accessToken: "new-a", refreshToken: "new-r" }, encryptionKey: key });
  assert.equal(decryptGithubCredential(row.encryptedAccessToken, key), "new-a");
  await assert.rejects(rotateGithubCredentials({ models, userId: "u", previousEncryptedRefreshToken: "old", token: { accessToken: "replay" }, encryptionKey: key }), /changed or were revoked/);
  assert.equal(await revokeGithubConnection({ models, userId: "u" }), true);
  assert.equal(row.encryptedAccessToken, null); assert.equal(row.encryptedRefreshToken, null);
});

test("MCP bearer tokens are opaque, audience-bound, expiring and revocable", async () => {
  const rows=new Map();
  const models={AccessToken:{
    async create(v){rows.set(v.tokenHash,{...v})},
    async findOne({where}){const row=rows.get(where.tokenHash);return row&&row.revokedAt===null&&row.audience===where.audience&&row.expiresAt>where.expiresAt[Op.gt]?row:null},
    async update(v,{where}){const row=rows.get(where.tokenHash);if(!row||row.revokedAt!==null)return[0];Object.assign(row,v);return[1]}
  }};
  const issued=await issueMcpAccessToken({models,userId:"user-a",clientId:"client-a",audience:"https://devflow.example",scopes:["github:read"]});
  assert.equal(issued.accessToken.length,43);
  assert.deepEqual(await validateMcpAccessToken({models,token:issued.accessToken,audience:"https://devflow.example"}),{userId:"user-a",clientId:"client-a",audience:"https://devflow.example",scopes:["github:read"]});
  assert.equal(await validateMcpAccessToken({models,token:issued.accessToken,audience:"https://other.example"}),null);
  assert.equal(await revokeMcpAccessToken({models,token:issued.accessToken}),true);
  assert.equal(await validateMcpAccessToken({models,token:issued.accessToken,audience:"https://devflow.example"}),null);
});


test("a second GitHub identity can be linked to the same DevFlow user but not stolen across users", async () => {
  const key=randomBytes(32).toString("base64"),users=new Map(),connections=new Map();
  const models={
    User:{
      async findOrCreate({where,defaults}){let u=users.get(where.githubUserId);if(!u){u={id:"u-"+where.githubUserId,...defaults,update:async v=>Object.assign(u,v)};users.set(where.githubUserId,u)}return[u,false]},
      async findByPk(id){return [...users.values()].find(u=>u.id===id)||null}
    },
    GithubConnection:{
      async findOne({where}){return [...connections.values()].find(c=>c.githubUserId===String(where.githubUserId))||null},
      async create(v){const c={id:"c"+(connections.size+1),...v,update:async n=>Object.assign(c,n)};connections.set(c.id,c);return c},
      async update(v,{where}){const row=[...connections.values()].find(c=>c.userId===where.userId&&c.githubUserId===where.githubUserId);if(!row)return[0];Object.assign(row,v);return[1]}
    }
  };
  const owner=await connectGithubAccount({models,githubUser:{id:101,login:"owner"},token:{accessToken:"token-1"},encryptionKey:key});
  const linked=await linkGithubAccount({models,userId:owner.userId,githubUser:{id:202,login:"secondary"},token:{accessToken:"token-2"},encryptionKey:key});
  assert.equal(linked.userId,owner.userId);
  assert.equal(connections.size,2);
  assert.equal(connections.get(owner.connectionId).isPrimary,true);
  assert.equal(connections.get(linked.connectionId).isPrimary,false);
  await assert.rejects(linkGithubAccount({models,userId:"another-user",githubUser:{id:202,login:"secondary"},token:{accessToken:"token-3"},encryptionKey:key}),/not found/);
  const other=await connectGithubAccount({models,githubUser:{id:303,login:"other"},token:{accessToken:"token-4"},encryptionKey:key});
  await assert.rejects(linkGithubAccount({models,userId:other.userId,githubUser:{id:202,login:"secondary"},token:{accessToken:"token-5"},encryptionKey:key}),/already linked/);
});

test("browser sessions are stored as hashes and can be revoked individually or account-wide", async () => {
  const {createHash}=await import("node:crypto"),rows=new Map();
  const models={BrowserSession:{
    async create(v){const row={id:"s"+rows.size,...v};rows.set(v.sessionIdHash,row);return row},
    async update(v,{where}){let count=0;for(const row of rows.values()){if((!where.userId||row.userId===where.userId)&&(!where.sessionIdHash||row.sessionIdHash===where.sessionIdHash)&&row.revokedAt===null){Object.assign(row,v);count++}}return[count]}
  }};
  const sessionId="secret-session-id";
  await createBrowserSessionRecord({models,userId:"u-1",sessionId,expiresAt:new Date(Date.now()+60000)});
  const digest=createHash("sha256").update(sessionId).digest("hex");
  assert.equal(rows.has(sessionId),false);assert.equal(rows.has(digest),true);
  assert.equal(await revokeBrowserSession({models,userId:"u-2",sessionId}),false);
  assert.equal(await revokeBrowserSession({models,userId:"u-1",sessionId}),true);
  await createBrowserSessionRecord({models,userId:"u-1",sessionId:"second",expiresAt:new Date(Date.now()+60000)});
  await createBrowserSessionRecord({models,userId:"u-2",sessionId:"third",expiresAt:new Date(Date.now()+60000)});
  assert.equal(await revokeAllBrowserSessions({models,userId:"u-1"}),1);
  assert.equal([...rows.values()].find(r=>r.userId==="u-2").revokedAt,null);
});

test("OAuth callback URLs allow HTTPS or HTTP loopback only", async () => {
  const models={OAuthState:oneTimeModel()};
  const base={models,state:createOpaqueValue(),codeChallenge:"A".repeat(43)};
  for (const redirectUri of ["ftp://localhost/callback","file://localhost/callback","http://example.com/callback"]) {
    await assert.rejects(createOAuthState({...base,state:createOpaqueValue(),redirectUri}),/must use HTTPS/);
  }
  for (const redirectUri of ["https://devflow.example/callback","http://localhost:3000/callback","http://127.0.0.1:3000/callback","http://[::1]:3000/callback"]) {
    await assert.doesNotReject(createOAuthState({...base,state:createOpaqueValue(),redirectUri}));
  }
});
