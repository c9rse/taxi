import { checkModelConnection } from "@/lib/llm";
import { checkMcpConnection } from "@/lib/mcp";

export const dynamic = "force-dynamic";

export async function GET() {
  const [mcp, model] = await Promise.all([
    checkMcpConnection(),
    checkModelConnection(),
  ]);
  return Response.json({ mcp, model });
}
