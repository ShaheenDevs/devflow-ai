const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_API_URL = "https://api.github.com";
function requireText(value, name) {
  if (typeof value !== "string" || value.trim() === "") throw new TypeError(name + " is required.");
  return value;
}
async function readJsonResponse(response, operation) {
  let payload;
  try { payload = await response.json(); } catch { throw new Error("GitHub " + operation + " returned an invalid response."); }
  if (!response.ok || payload.error || (payload.message && !payload.id)) throw new Error("GitHub " + operation + " failed.");
  return payload;
}
function validateCallbackUrl(value) {
  const callback = new URL(requireText(value, "GitHub App callback URL"));
  const loopback = callback.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(callback.hostname);
  if ((callback.protocol !== "https:" && !loopback) || callback.username || callback.password || callback.search || callback.hash || (callback.pathname !== "/" && callback.pathname !== "/auth/github/callback" && callback.pathname !== "/github/callback")) {
    throw new TypeError("GitHub callback URL must be a canonical HTTPS callback URL (HTTP is allowed only for loopback development).");
  }
  return callback;
}
export function createGithubOAuthClient({ clientId, clientSecret, redirectUri, fetchImpl = globalThis.fetch }) {
  requireText(clientId, "GitHub App client ID");
  requireText(clientSecret, "GitHub App client secret");
  const callback = validateCallbackUrl(redirectUri);
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  async function requestToken(parameters) {
    const response = await fetchImpl(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...parameters }),
      signal: AbortSignal.timeout(10_000),
    });
    const token = await readJsonResponse(response, "token exchange");
    if (typeof token.access_token !== "string" || token.token_type?.toLowerCase() !== "bearer") throw new Error("GitHub token response is incomplete.");
    return {
      accessToken: token.access_token,
      expiresIn: Number.isInteger(token.expires_in) ? token.expires_in : null,
      refreshToken: typeof token.refresh_token === "string" ? token.refresh_token : null,
      refreshTokenExpiresIn: Number.isInteger(token.refresh_token_expires_in) ? token.refresh_token_expires_in : null,
      scope: typeof token.scope === "string" ? token.scope : "",
      tokenType: "bearer",
    };
  }
  return Object.freeze({
    createAuthorizationUrl({ state, codeChallenge }) {
      requireText(state, "OAuth state");
      if (typeof codeChallenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) throw new TypeError("A valid PKCE S256 challenge is required.");
      const url = new URL(GITHUB_AUTHORIZE_URL);
      url.searchParams.set("client_id", clientId);
      url.searchParams.set("redirect_uri", callback.toString());
      url.searchParams.set("state", state);
      url.searchParams.set("code_challenge", codeChallenge);
      url.searchParams.set("code_challenge_method", "S256");
      url.searchParams.set("scope", "offline_access");
      return url.toString();
    },
    exchangeCode({ code, codeVerifier }) {
      requireText(code, "GitHub authorization code");
      if (typeof codeVerifier !== "string" || codeVerifier.length < 43 || codeVerifier.length > 128 || !/^[A-Za-z0-9._~-]+$/.test(codeVerifier)) throw new TypeError("A valid PKCE code verifier is required.");
      return requestToken({ code, redirect_uri: callback.toString(), code_verifier: codeVerifier });
    },
    refreshAccessToken({ refreshToken }) {
      requireText(refreshToken, "GitHub refresh token");
      return requestToken({ grant_type: "refresh_token", refresh_token: refreshToken });
    },
    async fetchAuthenticatedUser({ accessToken }) {
      requireText(accessToken, "GitHub access token");
      const response = await fetchImpl(GITHUB_API_URL + "/user", {
        headers: { accept: "application/vnd.github+json", authorization: "Bearer " + accessToken, "x-github-api-version": "2022-11-28" },
        signal: AbortSignal.timeout(10_000),
      });
      const user = await readJsonResponse(response, "profile lookup");
      if (!Number.isSafeInteger(user.id) || typeof user.login !== "string" || !user.login) throw new Error("GitHub profile response is incomplete.");
      return { id: user.id, login: user.login, avatarUrl: typeof user.avatar_url === "string" ? user.avatar_url : null };
    },
  });
}
