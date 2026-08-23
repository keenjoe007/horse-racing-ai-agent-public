import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import type { LlmProvider, LlmStructuredOutputRequest } from "./llm-provider";

type ApiErrorLike = {
  status?: number;
  code?: string;
  message?: string;
};

@Injectable()
export class OpenAiProvider implements LlmProvider {
  private client: OpenAI | null = null;
  private model: string | null = null;

  constructor(private readonly configService: ConfigService) {}

  async generateStructured(request: LlmStructuredOutputRequest): Promise<unknown> {
    const { client, model } = this.getClientAndModel();
    let content: string | null | undefined;

    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [{ role: "user", content: request.prompt }],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: request.schemaName ?? "structured_output",
            strict: true,
            schema: request.schema,
          },
        },
      });
      content = completion.choices[0]?.message?.content;
    } catch (error: unknown) {
      throw this.buildRequestError(error);
    }

    if (!content) {
      throw new Error("OpenAI response content is empty.");
    }

    try {
      return JSON.parse(content) as unknown;
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`OpenAI returned invalid JSON content: ${detail}`);
    }
  }

  private buildRequestError(error: unknown): Error {
    if (this.isApiErrorLike(error)) {
      const statusText = error.status ? `status: ${error.status}` : "status: unknown";
      const message = error.message ?? "unknown OpenAI error";
      const quotaExceeded = error.status === 429 || error.code === "insufficient_quota";
      if (quotaExceeded) {
        return new Error(`OpenAI quota exceeded (${statusText}): ${message}`);
      }
      return new Error(`OpenAI request failed (${statusText}): ${message}`);
    }

    if (error instanceof Error) {
      return new Error(`OpenAI request failed: ${error.message}`);
    }

    return new Error("OpenAI request failed with unknown error.");
  }

  private isApiErrorLike(value: unknown): value is ApiErrorLike {
    if (!value || typeof value !== "object") {
      return false;
    }
    return "status" in value || "code" in value || "message" in value;
  }

  private getClientAndModel(): { client: OpenAI; model: string } {
    if (this.client && this.model) {
      return {
        client: this.client,
        model: this.model,
      };
    }

    const apiKey = this.configService.get<string>("OPENAI_API_KEY");
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required.");
    }

    this.client = new OpenAI({
      apiKey,
      timeout: 30_000,
    });
    this.model = this.configService.get<string>("OPENAI_MODEL") ?? "gpt-5.6-terra";
    return {
      client: this.client,
      model: this.model,
    };
  }
}
