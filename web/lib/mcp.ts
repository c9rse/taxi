import "server-only";

import { createMCPClient } from "@ai-sdk/mcp";

import type {
  ConnectionState,
  Order,
  OrdersPayload,
  PromptInfo,
  ReferencePayload,
  ToolResult,
} from "@/types";

class McpUnavailableError extends Error {}

type McpClient = Awaited<ReturnType<typeof createMCPClient>>;

export async function openMcp(): Promise<McpClient> {
  const url = process.env.MCP_URL;
  const token = process.env.MCP_TOKEN;

  if (!url || !token) {
    const missing = [!url && "MCP_URL", !token && "MCP_TOKEN"]
      .filter(Boolean)
      .join(" и ");
    throw new McpUnavailableError(
      `В web/.env.local не заданы ${missing}. Скопируйте .env.example в .env.local.`,
    );
  }

  try {
    return await createMCPClient({
      transport: {
        type: "http",
        url,
        headers: { Authorization: `Bearer ${token}` },
      },
      initializationOptions: { timeout: 15_000 },
    });
  } catch {
    throw new McpUnavailableError(
      "MCP-сервер недоступен. Запустите его командой python server.py в папке mcp-server и обновите страницу.",
    );
  }
}

export async function closeMcp(client: McpClient): Promise<void> {
  await client.close().catch(() => undefined);
}

export function friendlyMcpError(error: unknown): string {
  if (error instanceof McpUnavailableError) {
    return error.message;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (/401|unauthorized|forbidden/i.test(message)) {
    return "MCP-сервер отклонил токен. Проверьте, что MCP_TOKEN в web/.env.local совпадает с mcp-server/.env.";
  }
  if (/fetch failed|ECONNREFUSED|connect|socket/i.test(message)) {
    return "MCP-сервер не отвечает. Проверьте, что он запущен на 127.0.0.1:8000.";
  }
  return "Не удалось получить данные от MCP-сервера. Подробности есть в журнале сервера.";
}

function firstText(
  contents: Array<{ text?: string; blob?: string }> | undefined,
): string {
  return (contents ?? [])
    .map((item) => item.text ?? "")
    .filter(Boolean)
    .join("\n");
}

function toolResultText(result: unknown): string {
  const content = (result as { content?: unknown }).content;
  if (!Array.isArray(content)) {
    return "";
  }
  return content
    .map((item) =>
      item && typeof item === "object" && "text" in item
        ? String(item.text)
        : "",
    )
    .filter(Boolean)
    .join("\n");
}

export async function callToolText(
  name: string,
  args: Record<string, unknown>,
): Promise<ToolResult> {
  const client = await openMcp();
  try {
    const result = await client.callTool({ name, arguments: args });
    return {
      text: toolResultText(result),
      isError: Boolean(result.isError),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { text: message, isError: true };
  } finally {
    await closeMcp(client);
  }
}

async function readJsonResource<T>(uri: string): Promise<T> {
  const client = await openMcp();
  try {
    const result = await client.readResource({ uri });
    const text = firstText(result.contents);
    if (!text) {
      throw new Error(`Ресурс ${uri} вернул пустой ответ.`);
    }
    return JSON.parse(text) as T;
  } finally {
    await closeMcp(client);
  }
}

export async function getOrders(): Promise<Order[]> {
  const payload = await readJsonResource<OrdersPayload>("taxi://orders");
  return payload.orders;
}

export async function getOrderById(id: number): Promise<Order | null> {
  try {
    return await readJsonResource<Order>(`taxi://orders/${id}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/не найден|not found|Invalid URI|no such/i.test(message)) {
      return null;
    }
    throw error;
  }
}

export async function getReference(): Promise<ReferencePayload> {
  return readJsonResource<ReferencePayload>("taxi://reference");
}

export async function getPrompts(): Promise<PromptInfo[]> {
  const client = await openMcp();
  try {
    const result = await client.experimental_listPrompts();
    return result.prompts.map((prompt) => ({
      name: prompt.name,
      title: prompt.title,
      description: prompt.description,
      arguments: (prompt.arguments ?? []).map((argument) => ({
        name: argument.name,
        description: argument.description,
        required: argument.required ?? false,
      })),
    }));
  } finally {
    await closeMcp(client);
  }
}

export async function renderPrompt(
  name: string,
  args: Record<string, string>,
): Promise<string> {
  const client = await openMcp();
  try {
    const result = await client.experimental_getPrompt({
      name,
      arguments: args,
    });
    return result.messages
      .map((message) => {
        const content = message.content;
        return content.type === "text" ? content.text : "";
      })
      .filter(Boolean)
      .join("\n\n");
  } finally {
    await closeMcp(client);
  }
}

export async function checkMcpConnection(): Promise<ConnectionState> {
  try {
    const orders = await getOrders();
    return { ok: true, message: `Парк доступен: нарядов ${orders.length}.` };
  } catch (error) {
    return { ok: false, message: friendlyMcpError(error) };
  }
}
