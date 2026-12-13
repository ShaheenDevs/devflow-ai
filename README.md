# DevFlow AI

DevFlow AI is a public-plugin project for developer workflows across Flutter and Node.js repositories, with per-user GitHub authorization.

> **Build status:** Initial repository scaffold. The personalized standards, production OAuth flow, hosted MCP endpoint, integration tests, and public listing are not complete yet.

## Reference projects
- Flutter: [ShaheenDevs/edge_market_flutter](https://github.com/ShaheenDevs/edge_market_flutter)
- Node.js: [ShaheenDevs/edge_market_node_js](https://github.com/ShaheenDevs/edge_market_node_js)

## Package layout
- `plugin.json`, `mcp.json`: portable plugin metadata and remote MCP connection.
- `skills/`: nine focused workflow skills.
- `mcp-server/`: remote MCP server implementation.
- `references/`: authoritative project-specific standards and master prompt.
- `templates/`: reusable Flutter and Node.js starter templates.

## Required before public release
1. Replace the clearly marked standards placeholders with the owner's complete 10-section Master Prompt and coding standards.
2. Implement and test GitHub OAuth 2.1 with per-user token isolation and least-privilege scopes.
3. Configure the production MCP HTTPS URL and OAuth endpoints in `mcp.json`.
4. Complete security, privacy, functional, and reviewer test-case validation.
5. Build the ZIP package and submit it through the OpenAI plugin directory workflow.

Never commit OAuth client secrets, user access tokens, private keys, or real customer data. See [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md).
