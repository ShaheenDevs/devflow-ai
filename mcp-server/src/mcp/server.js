import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { registerRepositoryTools } from "./repository-tools.js";

export function createMcpServer({models=null,authContext=null,githubApi=null,oauthMetadataUrl="https://devflow.example/.well-known/oauth-protected-resource"}={}) {
  const server = new McpServer({
    name: "devflow-ai",
    version: "0.6.0",
    websiteUrl: "https://github.com/ShaheenDevs/devflow-ai"
  });
  server.registerTool(
    "devflow_status",
    {
      title: "DevFlow AI Status",
      description: "Return public service capabilities and readiness. Does not access GitHub accounts or repository data.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: { securitySchemes: [{ type: "noauth" }] }
    },
    async () => {
      const status = {
        service: "devflow-ai",
        version: "0.6.0",
        capabilities: { mcpTransport: "streamable-http", publicStatus: true, githubOAuth: "authorization_server_available_when_configured", authenticatedProfile: true, repositoryTools: githubApi ? "repository_tools_available" : "not_configured" },
        notice: "Repository reads and approval-gated writes use the authenticated developer's own GitHub connection; write operations require github:write and GitHub App permissions."
      };
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], structuredContent: status };
    }
  );
  server.registerTool(
    "devflow_profile",
    {
      title: "Connected GitHub Profile",
      description: "Return the authenticated DevFlow user and selected primary GitHub account. Requires the github:read permission; never returns access tokens.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: {
        "openai/profile": true,
        securitySchemes: [{ type: "oauth2", scopes: ["github:read"] }]
      }
    },
    async () => {
      const challenge = 'Bearer resource_metadata="' + oauthMetadataUrl + '", error="invalid_token", error_description="Connect your GitHub account to use this tool"';
      if (!authContext?.identity) {
        return { isError: true, content: [{ type: "text", text: "Authentication is required to view the connected profile." }], _meta: { "mcp/www_authenticate": [challenge] } };
      }
      if (!authContext.identity.scopes?.includes("github:read")) {
        const insufficient = 'Bearer resource_metadata="' + oauthMetadataUrl + '", error="insufficient_scope", error_description="The github:read permission is required"';
        return { isError: true, content: [{ type: "text", text: "The github:read permission is required." }], _meta: { "mcp/www_authenticate": [insufficient] } };
      }
      try {
        const user = await models.User.findByPk(authContext.identity.userId);
        if (!user) return { isError: true, content: [{ type: "text", text: "The connected DevFlow identity is unavailable." }] };
        const connection = await models.GithubConnection.findOne({ where: { userId: user.id, isPrimary: true, revokedAt: null } });
        if (!connection) return { isError: true, content: [{ type: "text", text: "No active GitHub account is linked. Reconnect GitHub before continuing." }] };
        const profile = {
          devflowUserId: user.id,
          github: { id: String(connection.githubUserId), login: connection.githubLogin || user.githubLogin, avatarUrl: connection.avatarUrl || user.avatarUrl || null, connectedAt: connection.connectedAt }
        };
        return { content: [{ type: "text", text: JSON.stringify(profile, null, 2) }], structuredContent: profile };
      } catch {
        return { isError: true, content: [{ type: "text", text: "The connected profile could not be loaded." }] };
      }
    }
  );
  if (githubApi) registerRepositoryTools(server, { api: githubApi, authContext, oauthMetadataUrl, models });
  return server;
}
