const DATABASE_KEYS = ["DB_HOST", "DB_NAME", "DB_USERNAME", "DB_PASSWORD"];

function isCanonicalHttpsOrigin(value) {
  if (typeof value !== "string" || value.length === 0) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username && !url.password &&
      (url.pathname === "/" || url.pathname === "") &&
      !url.search && !url.hash;
  } catch {
    return false;
  }
}

function isValidEncryptionKey(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(value)) return false;
  const decoded = Buffer.from(value, "base64");
  return decoded.length === 32 && decoded.toString("base64") === value;
}

function isValidCallback(value, publicBaseUrl) {
  try {
    const callback = new URL(value);
    const base = new URL(publicBaseUrl);
    return callback.protocol === "https:" &&
      callback.origin === base.origin &&
      callback.pathname === "/auth/github/callback" &&
      !callback.search && !callback.hash &&
      !callback.username && !callback.password;
  } catch {
    return false;
  }
}

export function validateRuntimeConfig(env = process.env) {
  const dbReady = DATABASE_KEYS.every((key) => typeof env[key] === "string" && env[key].length > 0);
  const githubReady = Boolean(
    env.GITHUB_APP_CLIENT_ID &&
    env.GITHUB_APP_CLIENT_SECRET &&
    env.GITHUB_APP_CALLBACK_URL &&
    env.TOKEN_ENCRYPTION_KEY &&
    env.SESSION_SIGNING_KEY,
  );
  const oauthReady = Boolean(env.PUBLIC_BASE_URL && env.SESSION_SIGNING_KEY);

  if (env.NODE_ENV !== "production") return { dbReady, githubReady, oauthReady };

  const errors = [];
  if (!dbReady) errors.push("MySQL credentials");
  if (!env.GITHUB_APP_CLIENT_ID || !env.GITHUB_APP_CLIENT_SECRET) errors.push("GitHub App client credentials");
  if (!isValidEncryptionKey(env.TOKEN_ENCRYPTION_KEY)) errors.push("32-byte base64 TOKEN_ENCRYPTION_KEY");
  if (typeof env.SESSION_SIGNING_KEY !== "string" || env.SESSION_SIGNING_KEY.length < 32) errors.push("SESSION_SIGNING_KEY (minimum 32 characters)");
  if (!isCanonicalHttpsOrigin(env.PUBLIC_BASE_URL)) errors.push("PUBLIC_BASE_URL (canonical HTTPS origin)");
  if (!isCanonicalHttpsOrigin(env.MCP_RESOURCE_URL || env.PUBLIC_BASE_URL)) errors.push("MCP_RESOURCE_URL (canonical HTTPS origin)");
  if (!isValidCallback(env.GITHUB_APP_CALLBACK_URL, env.PUBLIC_BASE_URL)) errors.push("GITHUB_APP_CALLBACK_URL (same-origin /auth/github/callback)");
  const allowedHosts = typeof env.ALLOWED_HOSTS === "string"
    ? env.ALLOWED_HOSTS.split(",").map((host) => host.trim().toLowerCase()).filter(Boolean)
    : [];
  let publicHostname = "";
  try { publicHostname = new URL(env.PUBLIC_BASE_URL).hostname.toLowerCase(); } catch {}
  if (!publicHostname || !allowedHosts.includes(publicHostname)) errors.push("ALLOWED_HOSTS (must include PUBLIC_BASE_URL hostname)");
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("PORT (1-65535)");
  const dbPort = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) errors.push("DB_PORT (1-65535)");

  if (errors.length) {
    throw new Error("Production configuration is incomplete or invalid: " + errors.join(", ") + ".");
  }
  return { dbReady, githubReady, oauthReady };
}
