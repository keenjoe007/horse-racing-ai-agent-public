import type { ConfigService } from "@nestjs/config";
import { OpenAiProvider } from "./openai-provider";

type ConfigMap = Record<string, string | undefined>;
const mockCreate = jest.fn();
const mockOpenAiCtor = jest.fn();

jest.mock("openai", () => {
  class MockOpenAI {
    chat = {
      completions: {
        create: mockCreate,
      },
    };

    constructor(...args: unknown[]) {
      mockOpenAiCtor(...args);
    }
  }

  return {
    __esModule: true,
    default: MockOpenAI,
  };
});

function createConfigService(values: ConfigMap): ConfigService {
  return {
    get: <T = string>(key: string) => values[key] as T | undefined,
  } as ConfigService;
}

function createProvider(options: { config: ConfigMap }): OpenAiProvider {
  return new OpenAiProvider(createConfigService(options.config));
}

describe("OpenAiProvider", () => {
  afterEach(() => {
    mockCreate.mockReset();
    mockOpenAiCtor.mockReset();
  });

  it("structured output を JSON として返す", async () => {
    mockCreate.mockResolvedValue({
      choices: [{ message: { content: '{"ranking":["A","B"]}' } }],
    });
    const provider = createProvider({
      config: {
        OPENAI_API_KEY: "test-key",
        OPENAI_MODEL: "gpt-5.6-terra",
      },
    });

    const result = await provider.generateStructured({
      prompt: "predict ranking",
      schema: { type: "object" },
      schemaName: "race_prediction",
    });

    expect(result).toEqual({ ranking: ["A", "B"] });
    expect(mockOpenAiCtor).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey: "test-key", timeout: 30_000 }),
    );
    expect(mockCreate).toHaveBeenCalledTimes(1);

    const [requestBody] = mockCreate.mock.calls[0] as Array<{
      model: string;
      messages: Array<{ role: string; content: string }>;
      response_format: {
        json_schema: {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        };
      };
    }>;

    expect(requestBody.model).toBe("gpt-5.6-terra");
    expect(requestBody.messages).toEqual([{ role: "user", content: "predict ranking" }]);
    expect(requestBody.response_format.json_schema).toEqual({
      name: "race_prediction",
      strict: true,
      schema: { type: "object" },
    });
  });

  it("OPENAI_API_KEY がない場合は呼び出し時に失敗する", async () => {
    const provider = createProvider({
      config: {},
    });

    await expect(
      provider.generateStructured({
        prompt: "predict",
        schema: { type: "object" },
      }),
    ).rejects.toThrow("OPENAI_API_KEY is required.");
    expect(mockOpenAiCtor).not.toHaveBeenCalled();
  });

  it("429 は quota exceeded エラーに変換する", async () => {
    mockCreate.mockRejectedValue({
      status: 429,
      code: "insufficient_quota",
      message: "quota reached",
    });
    const provider = createProvider({
      config: { OPENAI_API_KEY: "test-key" },
    });

    await expect(
      provider.generateStructured({
        prompt: "predict",
        schema: { type: "object" },
      }),
    ).rejects.toThrow("OpenAI quota exceeded");
  });

  it("message.content が空の場合は失敗する", async () => {
    mockCreate.mockResolvedValue({ choices: [{ message: { content: "" } }] });
    const provider = createProvider({
      config: { OPENAI_API_KEY: "test-key" },
    });

    await expect(
      provider.generateStructured({
        prompt: "predict",
        schema: { type: "object" },
      }),
    ).rejects.toThrow("OpenAI response content is empty.");
  });

  it("JSON 以外の content を拒否する", async () => {
    mockCreate.mockResolvedValue({ choices: [{ message: { content: "not-json" } }] });
    const provider = createProvider({
      config: { OPENAI_API_KEY: "test-key" },
    });

    await expect(
      provider.generateStructured({
        prompt: "predict",
        schema: { type: "object" },
      }),
    ).rejects.toThrow("OpenAI returned invalid JSON content");
  });
});
