import { z } from "zod";

export const TOOL_ERROR_CODES = ["INVALID_INPUT", "NOT_FOUND", "INTERNAL_ERROR"] as const;

export type ToolErrorCode = (typeof TOOL_ERROR_CODES)[number];

export const toolFailureSchema = z.strictObject({
  ok: z.literal(false),
  code: z.enum(TOOL_ERROR_CODES),
  message: z.string().min(1),
});

export type ToolFailure = z.infer<typeof toolFailureSchema>;

// Tool は HTTP ステータスではなく結果オブジェクトで成否を表現する（LLM が読める形にするため）
export function toolSuccessSchema<T extends z.ZodType>(dataSchema: T) {
  return z.strictObject({
    ok: z.literal(true),
    data: dataSchema,
  });
}

export type ToolSuccess<T> = { ok: true; data: T };

export type ToolResult<T> = ToolSuccess<T> | ToolFailure;
