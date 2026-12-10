// apps/backend/src/ai/ai.service.ts
import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
// import { ChatMoonshot } from '@langchain/community/chat_models/moonshot'; // 不使用这个,这个流式有问题

// 定义支持的 AI供应商类型，方便扩展
export type AIProvider = 'gemini' | 'openai' | 'moonshot' | 'openai_compatible';

/**
 * 推理强度。
 * `none` 是 OpenAI 兼容层（Ollama 等）的扩展值，用于彻底关闭思考模式：
 * 本地 Qwen3.5 等混合推理模型默认会先输出思考内容，思考 token 会占满 maxTokens
 * 导致正文为空，必须显式关闭。官方 OpenAI 接口不支持 `none`，单独透传。
 */
export type AIReasoningEffort = 'none' | 'minimal' | 'low' | 'medium' | 'high';

/** 允许的推理强度取值，用于环境变量校验 */
const VALID_AI_REASONING_EFFORTS: AIReasoningEffort[] = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
];

export interface AIStreamingDebugInfo {
  provider: string;
  modelName?: string;
  baseURL?: string;
  reasoningEffort?: AIReasoningEffort;
}

export interface AIModelRuntimeConfig {
  provider: AIProvider;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

const SUPPORTED_AI_PROVIDERS: AIProvider[] = ['gemini', 'openai', 'moonshot', 'openai_compatible'];

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);

  constructor(private configService: ConfigService) {}

  /**
   * 根据供应商获取一个支持流式的聊天模型实例
   * @param provider AI 供应商
   * @returns 一个实现了 BaseChatModel 的实例
   */
  getStreamingModel(provider: AIProvider): BaseChatModel {
    switch (provider) {
      case 'gemini':
        return new ChatGoogleGenerativeAI({
          apiKey: this.configService.get<string>('GEMINI_API_KEY'),
          modelName: 'gemini-1.5-pro-latest',
          streaming: true,
        });

      case 'openai':
        return this.createOpenAICompatibleModel({
          label: 'OpenAI',
          apiKeyEnvName: 'OPENAI_API_KEY',
          modelName: this.configService.get<string>('OPENAI_MODEL') ?? 'gpt-4-turbo-preview',
        });

      case 'moonshot':
        return this.createOpenAICompatibleModel({
          label: 'Moonshot',
          apiKeyEnvName: 'MOONSHOT_API_KEY',
          modelName: this.configService.get<string>('MOONSHOT_MODEL_NAME') ?? 'moonshot-v1-8k',
          baseURL:
            this.configService.get<string>('MOONSHOT_BASE_URL') ?? 'https://api.moonshot.cn/v1',
          maxTokens: 2000, // 适中的token数量，平衡速度和完整性
          temperature: 0.6, // 稍微提高创造性
        });

      case 'openai_compatible':
        return this.createOpenAICompatibleModel({
          label: 'OpenAI Compatible',
          apiKeyEnvName: 'OPENAI_COMPATIBLE_API_KEY',
          modelName: this.configService.get<string>('OPENAI_COMPATIBLE_MODEL') ?? 'gpt-5.2',
          baseURL: this.getRequiredConfig('OPENAI_COMPATIBLE_BASE_URL'),
          maxTokens: this.getDefaultCompatibleMaxTokens(),
          temperature: 0.6,
          // 推理强度由 OPENAI_COMPATIBLE_REASONING_EFFORT 控制，默认 low；
          // 本地 Ollama 等需要关闭思考时设为 none
          reasoningEffort: this.resolveCompatibleReasoningEffort(),
        });

      default:
        this.logger.error(`不支持的 AI 提供商: ${provider as string}`);
        throw new InternalServerErrorException('AI 提供商配置错误');
    }
  }

  /**
   * 获取默认 AI 提供商
   * 优先读取 AI_PROVIDER；未配置时，如果存在中转站 Key，则默认走 openai_compatible，否则保持 moonshot。
   */
  getDefaultProvider(): AIProvider {
    const configuredProvider = this.resolveConfiguredProvider();

    if (this.isAIProvider(configuredProvider)) {
      return configuredProvider;
    }

    this.logger.error(`不支持的默认 AI 提供商配置: ${configuredProvider}`);
    throw new InternalServerErrorException('AI 提供商配置错误');
  }

  /**
   * 获取默认流式模型
   */
  getDefaultStreamingModel(): BaseChatModel {
    return this.getStreamingModel(this.getDefaultProvider());
  }

  /**
   * 根据项目级配置创建流式模型。
   * @param config 项目保存的模型运行参数
   * @returns 支持流式输出的模型实例
   */
  getConfiguredStreamingModel(config: AIModelRuntimeConfig): BaseChatModel {
    switch (config.provider) {
      case 'gemini':
        return new ChatGoogleGenerativeAI({
          apiKey: this.configService.get<string>('GEMINI_API_KEY'),
          modelName: config.model,
          streaming: true,
          temperature: config.temperature,
          maxOutputTokens: config.maxTokens,
        });

      case 'openai':
        return this.createOpenAICompatibleModel({
          label: 'OpenAI',
          apiKeyEnvName: 'OPENAI_API_KEY',
          modelName: config.model,
          temperature: config.temperature,
          maxTokens: config.maxTokens,
        });

      case 'moonshot':
        return this.createOpenAICompatibleModel({
          label: 'Moonshot',
          apiKeyEnvName: 'MOONSHOT_API_KEY',
          modelName: config.model,
          baseURL:
            this.configService.get<string>('MOONSHOT_BASE_URL') ?? 'https://api.moonshot.cn/v1',
          temperature: config.temperature,
          maxTokens: config.maxTokens,
        });

      case 'openai_compatible':
        return this.createOpenAICompatibleModel({
          label: 'OpenAI Compatible',
          apiKeyEnvName: 'OPENAI_COMPATIBLE_API_KEY',
          modelName: config.model,
          baseURL: this.getRequiredConfig('OPENAI_COMPATIBLE_BASE_URL'),
          temperature: config.temperature,
          maxTokens: config.maxTokens,
          reasoningEffort: this.resolveCompatibleReasoningEffort(),
        });
    }
  }

  /**
   * 获取当前默认流式模型的调试信息
   * 仅用于日志诊断，不会校验配置完整性
   */
  getDefaultStreamingDebugInfo(): AIStreamingDebugInfo {
    const configuredProvider = this.resolveConfiguredProvider();

    if (!this.isAIProvider(configuredProvider)) {
      return { provider: configuredProvider };
    }

    return this.getStreamingDebugInfo(configuredProvider);
  }

  private createOpenAICompatibleModel(options: {
    label: string;
    apiKeyEnvName: string;
    modelName: string;
    baseURL?: string;
    temperature?: number;
    maxTokens?: number;
    reasoningEffort?: AIReasoningEffort;
  }): BaseChatModel {
    const apiKey = this.getRequiredConfig(options.apiKeyEnvName);

    this.logger.log(
      `使用 ${options.label} 模型: ${options.modelName}${options.baseURL ? ` @ ${options.baseURL}` : ''}${options.reasoningEffort ? `, reasoning=${options.reasoningEffort}` : ''}`
    );

    return new ChatOpenAI({
      apiKey,
      modelName: options.modelName,
      configuration: options.baseURL
        ? {
            baseURL: options.baseURL,
          }
        : undefined,
      streaming: true,
      maxTokens: options.maxTokens,
      temperature: options.temperature,
      // `none` 不在 OpenAI SDK 的类型定义内（官方只支持 minimal/low/medium/high），
      // 但 Ollama 等兼容层支持该值来关闭思考，因此改由 modelKwargs 直接透传；
      // 传 undefined 时 LangChain 会把 effort 归一成 null，反而让模型打开思考。
      reasoning:
        options.reasoningEffort && options.reasoningEffort !== 'none'
          ? {
              effort: options.reasoningEffort,
            }
          : undefined,
      modelKwargs:
        options.reasoningEffort === 'none'
          ? {
              reasoning_effort: 'none',
            }
          : undefined,
    });
  }

  /**
   * 解析 OpenAI 兼容层的默认输出 token 上限。
   * 未配置项目级 AI 配置时使用；本地 Ollama 受 num_ctx 限制，可在此调低或调高。
   */
  private getDefaultCompatibleMaxTokens(): number {
    const raw = this.configService.get<string>('OPENAI_COMPATIBLE_MAX_TOKENS');
    const parsed = Number.parseInt(raw ?? '', 10);

    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }

    return 2000;
  }

  /**
   * 解析 OpenAI 兼容层的推理强度配置。
   * 默认 `low`（保持线上中转站原有行为）；本地 Ollama 场景把
   * `OPENAI_COMPATIBLE_REASONING_EFFORT` 设为 `none` 可关闭思考模式。
   */
  private resolveCompatibleReasoningEffort(): AIReasoningEffort {
    const raw = this.configService.get<string>('OPENAI_COMPATIBLE_REASONING_EFFORT')?.trim();

    if (!raw) {
      return 'low';
    }

    const normalized = raw.toLowerCase() as AIReasoningEffort;

    if (VALID_AI_REASONING_EFFORTS.includes(normalized)) {
      return normalized;
    }

    this.logger.warn(
      `无效的 OPENAI_COMPATIBLE_REASONING_EFFORT 取值: ${raw}，已回退为 low（可选值: ${VALID_AI_REASONING_EFFORTS.join('/')}）`
    );

    return 'low';
  }

  private getRequiredConfig(key: string): string {
    const value = this.configService.get<string>(key);

    if (!value) {
      this.logger.error(`缺少 AI 配置项: ${key}`);
      throw new InternalServerErrorException('AI 提供商配置错误');
    }

    return value;
  }

  private isAIProvider(provider: string): provider is AIProvider {
    return SUPPORTED_AI_PROVIDERS.includes(provider as AIProvider);
  }

  private resolveConfiguredProvider(): string {
    const configuredProvider = this.configService.get<string>('AI_PROVIDER');

    if (configuredProvider) {
      return configuredProvider;
    }

    return this.configService.get<string>('OPENAI_COMPATIBLE_API_KEY')
      ? 'openai_compatible'
      : 'moonshot';
  }

  private getStreamingDebugInfo(provider: AIProvider): AIStreamingDebugInfo {
    switch (provider) {
      case 'gemini':
        return {
          provider,
          modelName: 'gemini-1.5-pro-latest',
        };

      case 'openai':
        return {
          provider,
          modelName: this.configService.get<string>('OPENAI_MODEL') ?? 'gpt-4-turbo-preview',
        };

      case 'moonshot':
        return {
          provider,
          modelName: this.configService.get<string>('MOONSHOT_MODEL_NAME') ?? 'moonshot-v1-8k',
          baseURL:
            this.configService.get<string>('MOONSHOT_BASE_URL') ?? 'https://api.moonshot.cn/v1',
        };

      case 'openai_compatible':
        return {
          provider,
          modelName: this.configService.get<string>('OPENAI_COMPATIBLE_MODEL') ?? 'gpt-5.2',
          baseURL: this.configService.get<string>('OPENAI_COMPATIBLE_BASE_URL'),
          reasoningEffort: this.resolveCompatibleReasoningEffort(),
        };
    }
  }
}
