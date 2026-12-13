import { Router } from "express";
import { createOpaqueValue, createPkceChallenge } from "./crypto.js";
import { createOAuthState, consumeOAuthState, connectGithubAccount, linkGithubAccount, createBrowserSessionRecord, revokeBrowserSession, revokeAllBrowserSessions } from "./persistence.js";
import { createBrowserSession, readActiveBrowserSession, clearBrowserSession } from "./session.js";
import { recordSecurityAudit } from "../security/audit.js";

const query = (value) => typeof value === "string" && value.length > 0 ? value : null;
function safeReturnTo(value) {
  if (typeof value !== "string" || value.length > 8192 || !value.startsWith("/oauth/authorize?") || value.startsWith("//") || value.includes("\\")) return null;
  try { const url = new URL(value, "https://devflow.invalid"); if (url.origin !== "https://devflow.invalid" || url.pathname !== "/oauth/authorize" || url.hash) return null; return url.pathname + url.search; } catch { return null; }
}
function csrfHeader(req) { return req.get("x-csrf-token") || (typeof req.body?.csrf === "string" ? req.body.csrf : undefined); }
function htmlPage(title, message) {
  return "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + title + "</title><main><h1>" + title + "</h1><p>" + message + "</p><p>You can close this window.</p></main></html>";
}

export function createGithubAuthRouter({ models, sequelize, githubClient, env = process.env }) {
  const router = Router();
  const ready = Boolean(models && sequelize && githubClient && env.TOKEN_ENCRYPTION_KEY && env.SESSION_SIGNING_KEY?.length >= 32 && env.GITHUB_APP_CALLBACK_URL && env.GITHUB_APP_CLIENT_ID);

  router.get("/github", async (req, res) => {
    if (!ready) return res.status(503).json({ error: "github_oauth_unavailable" });
    try {
      if (Array.isArray(req.query.return_to)) return res.status(400).json({ error: "invalid_return_path" });
      const returnTo = req.query.return_to ? safeReturnTo(req.query.return_to) : null;
      if (req.query.return_to && !returnTo) return res.status(400).json({ error: "invalid_return_path" });
      const state = createOpaqueValue(), verifier = createOpaqueValue(48), codeChallenge = createPkceChallenge(verifier);
      await createOAuthState({ models, state, flow: "github_login", codeChallenge, codeVerifier: verifier, redirectUri: env.GITHUB_APP_CALLBACK_URL, returnTo, encryptionKey: env.TOKEN_ENCRYPTION_KEY });
      await recordSecurityAudit({models,eventType:"github.login.started",outcome:"success"});
      res.set("Cache-Control", "no-store");
      return res.redirect(302, githubClient.createAuthorizationUrl({ state, codeChallenge }));
    } catch { return res.status(503).json({ error: "github_oauth_unavailable" }); }
  });

  router.post("/github/link", async (req, res) => {
    if (!ready) return res.status(503).json({ error: "github_oauth_unavailable" });
    const session = await readActiveBrowserSession({ models, cookieHeader: req.headers.cookie, signingKey: env.SESSION_SIGNING_KEY, csrfHeader: csrfHeader(req) });
    if (!session) return res.status(403).json({ error: "session_or_csrf_invalid" });
    try {
      const state = createOpaqueValue(), verifier = createOpaqueValue(48), codeChallenge = createPkceChallenge(verifier);
      await createOAuthState({ models, state, userId: session.userId, flow: "github_link", codeChallenge, codeVerifier: verifier, redirectUri: env.GITHUB_APP_CALLBACK_URL, encryptionKey: env.TOKEN_ENCRYPTION_KEY });
      await recordSecurityAudit({models,userId:session.userId,eventType:"github.link.started",outcome:"success"});
      res.set("Cache-Control", "no-store");
      return res.redirect(302, githubClient.createAuthorizationUrl({ state, codeChallenge }));
    } catch { return res.status(503).json({ error: "github_link_unavailable" }); }
  });

  router.post("/logout", async (req, res) => {
    const session = await readActiveBrowserSession({ models, cookieHeader: req.headers.cookie, signingKey: env.SESSION_SIGNING_KEY, csrfHeader: csrfHeader(req) });
    if (!session) return res.status(403).json({ error: "session_or_csrf_invalid" });
    await revokeBrowserSession({ models, userId: session.userId, sessionId: session.sessionId });
    await recordSecurityAudit({models,userId:session.userId,eventType:"session.logout",outcome:"success"});
    res.setHeader("Set-Cookie", clearBrowserSession({ secure: env.NODE_ENV === "production" || req.secure }));
    res.set("Cache-Control", "no-store");
    return res.status(200).json({ status: "logged_out" });
  });

  router.post("/logout/all", async (req, res) => {
    const session = await readActiveBrowserSession({ models, cookieHeader: req.headers.cookie, signingKey: env.SESSION_SIGNING_KEY, csrfHeader: csrfHeader(req) });
    if (!session) return res.status(403).json({ error: "session_or_csrf_invalid" });
    const revoked = await revokeAllBrowserSessions({ models, userId: session.userId });
    await recordSecurityAudit({models,userId:session.userId,eventType:"session.logout_all",outcome:"success",metadata:{revoked}});
    res.setHeader("Set-Cookie", clearBrowserSession({ secure: env.NODE_ENV === "production" || req.secure }));
    res.set("Cache-Control", "no-store");
    return res.status(200).json({ status: "all_sessions_revoked", revoked });
  });

  router.get("/github/callback", async (req, res) => {
    if (!ready) return res.status(503).json({ error: "github_oauth_unavailable" });
    const state = query(req.query.state), code = query(req.query.code);
    if (!state || Array.isArray(req.query.state) || Array.isArray(req.query.code) || Array.isArray(req.query.error)) return res.status(400).json({ error: "invalid_oauth_callback" });
    try {
      let saved;
      try { saved = await consumeOAuthState({ models, sequelize, state, flow: "github_login", encryptionKey: env.TOKEN_ENCRYPTION_KEY }); }
      catch { saved = await consumeOAuthState({ models, sequelize, state, flow: "github_link", encryptionKey: env.TOKEN_ENCRYPTION_KEY }); }
      if (saved.redirectUri !== new URL(env.GITHUB_APP_CALLBACK_URL).toString() || req.query.error || !code || !saved.codeVerifier) return res.status(400).json({ error: "github_authorization_denied" });
      const token = await githubClient.exchangeCode({ code, codeVerifier: saved.codeVerifier });
      const identity = await githubClient.fetchAuthenticatedUser({ accessToken: token.accessToken });
      if (saved.flow === "github_link") {
        const active = await readActiveBrowserSession({ models, cookieHeader: req.headers.cookie, signingKey: env.SESSION_SIGNING_KEY, requireCsrf: false });
        if (!active || active.userId !== saved.userId) return res.status(401).json({ error: "linking_session_expired" });
        const linked=await linkGithubAccount({ models, sequelize, userId: saved.userId, githubUser: identity, token, encryptionKey: env.TOKEN_ENCRYPTION_KEY });
        await recordSecurityAudit({models,userId:saved.userId,eventType:"github.link.completed",outcome:"success",subjectType:"github_connection",subjectId:linked.connectionId,metadata:{githubUserId:String(identity.id)}});
        res.set("Cache-Control", "no-store").set("Referrer-Policy", "no-referrer");
        return res.status(200).type("html").send(htmlPage("GitHub account linked", "The GitHub account was securely linked to your existing DevFlow identity."));
      }
      const account = await connectGithubAccount({ models, sequelize, githubUser: identity, token, encryptionKey: env.TOKEN_ENCRYPTION_KEY });
      const session = createBrowserSession({ userId: account.userId, signingKey: env.SESSION_SIGNING_KEY, secure: env.NODE_ENV === "production" || req.secure });
      await createBrowserSessionRecord({ models, userId: account.userId, sessionId: session.sessionId, expiresAt: session.expiresAt });
      await recordSecurityAudit({models,userId:account.userId,eventType:"github.login.completed",outcome:"success",subjectType:"github_connection",subjectId:account.connectionId,metadata:{githubUserId:String(identity.id)}});
      res.setHeader("Set-Cookie", [session.sessionCookie, session.csrfCookie]);
      res.set("Cache-Control", "no-store").set("Referrer-Policy", "no-referrer");
      if (saved.returnTo) return res.redirect(302, saved.returnTo);
      return res.status(200).type("html").send(htmlPage("GitHub connected", "Your GitHub account is connected to DevFlow AI."));
    } catch { return res.status(400).json({ error: "github_authorization_failed" }); }
  });

  return router;
}
