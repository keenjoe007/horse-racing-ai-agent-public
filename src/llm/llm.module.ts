import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LLM_PROVIDER } from "./llm-provider.token";
import { OpenAiProvider } from "./openai-provider";

@Module({
  imports: [ConfigModule],
  providers: [
    OpenAiProvider,
    {
      provide: LLM_PROVIDER,
      useExisting: OpenAiProvider,
    },
  ],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}
