import { NextResponse } from "next/server";

import { friendlyMcpError, getPrompts, renderPrompt } from "@/lib/mcp";

export const dynamic = "force-dynamic";

interface PromptRequest {
  name?: unknown;
  arguments?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PromptRequest;
    const name = typeof body.name === "string" ? body.name : "";
    if (!name) {
      return NextResponse.json(
        { error: "Не указано имя промпта." },
        { status: 400 },
      );
    }

    const prompts = await getPrompts();
    const prompt = prompts.find((item) => item.name === name);
    if (!prompt) {
      return NextResponse.json(
        { error: "Такого промпта нет на MCP-сервере." },
        { status: 404 },
      );
    }

    const incoming =
      body.arguments && typeof body.arguments === "object"
        ? (body.arguments as Record<string, unknown>)
        : {};
    const args: Record<string, string> = {};

    for (const argument of prompt.arguments) {
      const raw = incoming[argument.name];
      const value = typeof raw === "string" ? raw.trim() : "";
      if (argument.required && !value) {
        return NextResponse.json(
          {
            error: `Заполните аргумент «${argument.description ?? argument.name}».`,
          },
          { status: 400 },
        );
      }
      if (value) {
        args[argument.name] = value;
      }
    }

    const text = await renderPrompt(prompt.name, args);
    if (!text.trim()) {
      return NextResponse.json(
        { error: "MCP-сервер вернул пустой промпт." },
        { status: 502 },
      );
    }
    return NextResponse.json({ text });
  } catch (error) {
    const message =
      error instanceof Error && !/MCP|fetch|connect|socket/i.test(error.message)
        ? error.message
        : friendlyMcpError(error);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
