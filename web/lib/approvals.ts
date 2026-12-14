export const NEEDS_APPROVAL = ["close_shift"] as const;

export function requiresApproval(toolName: string): boolean {
  return (NEEDS_APPROVAL as readonly string[]).includes(toolName);
}
