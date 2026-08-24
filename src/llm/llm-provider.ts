export type LlmStructuredOutputRequest = {
  prompt: string;
  schema: Record<string, unknown>;
  schemaName?: string;
};

export interface LlmProvider {
  generateStructured(request: LlmStructuredOutputRequest): Promise<unknown>;
}
