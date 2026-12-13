const jwt = require("jsonwebtoken");

function checkAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Authentication required." });
  }

  const secret = process.env.JWT_SECRET;
  if (typeof secret !== "string" || Buffer.byteLength(secret, "utf8") < 32) {
    return res.status(503).json({ error: "Authentication is not configured." });
  }

  const options = { algorithms: ["HS256"] };
  if (process.env.JWT_ISSUER) options.issuer = process.env.JWT_ISSUER;
  if (process.env.JWT_AUDIENCE) options.audience = process.env.JWT_AUDIENCE;

  try {
    const payload = jwt.verify(token, secret, options);
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      return res.status(401).json({ error: "Invalid authentication token." });
    }
    req.userData = {
      userId: payload.sub,
      role: typeof payload.role === "string" ? payload.role : "user",
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

module.exports = checkAuth;
