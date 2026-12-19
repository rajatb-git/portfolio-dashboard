import Router from '@koa/router';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import moment from 'moment';
import { listApiRoutes } from '../controller/AgentChatController';
import { AGENT_TOOLS, runAgentTool } from '../controller/agentTools';
import { issueToken } from '../middleware/auth';
import { getLockStatus } from '../models/LockConfigModel';
import { getMcpStatus, isValidMcpKey } from '../models/McpConfigModel';
import { errorBody } from '../utils/error';
import { logger } from '../utils/winston';

// The MCP server lets the user's own agents use the same tools as the in-app
// agent chat (controller/agentTools.ts). Tools run at once, with no approval
// step, so the access key gives full read and write access. The server is off
// until the user turns it on in Settings, where the key is made.

function instructions(): string {
  return `Portfolio Dashboard is the user's own app for tracking their stocks and crypto across their brokerage accounts. Today is ${moment().format('dddd, MMMM D, YYYY')}. Amounts are in US dollars.

- Answer questions about the user's holdings, accounts, gains, taxes, transactions and alerts from these tools, never from the web.
- Use the named tools first, and call_api only for what they don't cover.
- Quote the numbers the tools return. If a tool fails or data is missing, say so. Never invent numbers.
- The record_, alert, note, rebalance-target and IPO-watch tools change the user's data straight away. Only use them for a change the user asked for.`;
}

function listTools() {
  return AGENT_TOOLS.map(({ function: tool }) => ({
    name: tool.name,
    // The in-app chat lists the routes in its system prompt. MCP has no system prompt, so they go here.
    description:
      tool.name === 'call_api'
        ? `Call any other Portfolio Dashboard route by path, e.g. /analytics/correlation. Use the named tools first. Any method other than GET changes data. Routes (":name" is a path parameter):\n${listApiRoutes().join('\n')}`
        : tool.description,
    inputSchema: { type: 'object' as const, ...tool.parameters },
  }));
}

// The tools call the app's own routes. When the app lock is on, those routes
// need a lock token, so each MCP request gets a short-lived one.
async function lockToken(): Promise<string | undefined> {
  if (!(await getLockStatus()).enabled) return undefined;
  const { token } = await issueToken(5 * 60_000);
  return `Bearer ${token}`;
}

export const McpRouter = () => {
  const router = new Router();

  router.post('/mcp', async (ctx) => {
    try {
      if (!(await getMcpStatus()).enabled) {
        ctx.status = 403;
        ctx.body = errorBody('MCP server is off', 'Turn it on in Settings → AI Agent → Agent Access (MCP)');
        return;
      }
      const key = (ctx.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim();
      if (!(await isValidMcpKey(key))) {
        ctx.status = 401;
        ctx.body = errorBody('Unauthorized', 'Send the MCP access key as "Authorization: Bearer <key>"');
        return;
      }

      const authorization = await lockToken();
      const server = new Server(
        { name: 'portfolio-dashboard', version: '1.0.0' },
        { capabilities: { tools: {} }, instructions: instructions() }
      );
      server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: listTools() }));
      server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const call = { function: { name: request.params.name, arguments: request.params.arguments ?? {} } };
        const text = await runAgentTool(call, { limit: 24_000, authorization });
        return { content: [{ type: 'text', text }], isError: text.startsWith('Error:') };
      });

      // A new server and transport for every request, so nothing is kept between requests.
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      ctx.res.on('close', () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      ctx.respond = false; // the transport writes the response itself
      await transport.handleRequest(ctx.req, ctx.res, ctx.request.body);
    } catch (err: any) {
      logger.log({ level: 'error', message: err.message, label: 'MCP request' });
      if (ctx.res.headersSent) return;
      ctx.respond = true;
      ctx.status = 500;
      ctx.body = errorBody('MCP request failed', err.message);
    }
  });

  // MCP clients ask with GET for a stream of server messages. This server sends none.
  router.get('/mcp', (ctx) => {
    ctx.status = 405;
    ctx.body = errorBody('Method not allowed', 'Send MCP requests with POST');
  });

  return router;
};
