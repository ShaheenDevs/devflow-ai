import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function createMcpServer() {
  const server = new McpServer({
    name: "devflow-ai",
    version: "0.2.0",
    websiteUrl: "https://github.com/ShaheenDevs/devflow-ai"
  });

  // Public, read-only capability discovery only. GitHub tools remain disabled
  // until per-user OAuth and token isolation have passed security review.
  server.registerTool(
    "devflow_status",
    {
      title: "DevFlow AI Status",
      description: "Return public service capabilities and readiness. Does not access GitHub accounts or repository data.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
    },
    async () => {
      const status = {
        service: "devflow-ai",
        version: "0.2.0",
        capabilities: { mcpTransport: "streamable-http", publicStatus: true, githubAccountAccess: false, githubOAuth: "not_implemented", repositoryTools: "not_available" },
        notice: "GitHub operations are disabled until per-user OAuth, authorization, and encrypted token storage pass security review."
      };
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], structuredContent: status };
    }
  );
  return server;
}
