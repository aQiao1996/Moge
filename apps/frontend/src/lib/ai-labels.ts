import type { AiJobStatus, AiTaskType } from '@moge/types';

/**
 * AI 任务类型的中文文案
 *
 * 后端 taskType 是英文枚举，界面上必须映射成用户能看懂的文案，
 * 不要把原始枚举值直接渲染出来。
 */
export const AI_TASK_LABELS: Record<AiTaskType, string> = {
  OUTLINE_GENERATE: '大纲生成',
  MANUSCRIPT_CONTINUE: '续写',
  MANUSCRIPT_POLISH: '润色',
  MANUSCRIPT_EXPAND: '扩写',
  CHAPTER_SUMMARIZE: '章节摘要',
};

/**
 * AI 任务状态的展示配置（文案 + 颜色）
 */
export const AI_JOB_STATUS_CONFIG: Record<AiJobStatus, { label: string; className: string }> = {
  PENDING: { label: '待入队', className: 'bg-gray-100 text-gray-600' },
  QUEUED: { label: '排队中', className: 'bg-blue-100 text-blue-600' },
  RUNNING: { label: '运行中', className: 'bg-amber-100 text-amber-700' },
  SUCCESS: { label: '已完成', className: 'bg-emerald-100 text-emerald-700' },
  FAILED: { label: '失败', className: 'bg-red-100 text-red-700' },
  CANCELED: { label: '已取消', className: 'bg-gray-100 text-gray-500' },
  PARTIAL_SUCCESS: { label: '部分完成', className: 'bg-cyan-100 text-cyan-700' },
};

/**
 * AI 服务商展示名称
 *
 * provider 是配置用的英文标识（openai_compatible 这类还带下划线），
 * 界面上统一走这里转换。
 */
const AI_PROVIDER_LABELS: Record<string, string> = {
  gemini: 'Gemini',
  openai: 'OpenAI',
  moonshot: 'Moonshot',
  openai_compatible: '自定义兼容接口',
  ollama: 'Ollama',
};

const FALLBACK_STATUS_CONFIG = { label: '未知状态', className: 'bg-gray-100 text-gray-600' };

/**
 * 获取 AI 任务类型文案
 * @param taskType 后端返回的任务类型枚举
 * @returns 中文文案，未收录的类型返回“其他”
 */
export function getAiTaskLabel(taskType: string): string {
  return AI_TASK_LABELS[taskType as AiTaskType] ?? '其他';
}

/**
 * 获取 AI 任务状态展示配置
 * @param status 后端返回的状态枚举
 * @returns 中文文案与颜色类名，未收录的状态退回“未知状态”
 */
export function getAiJobStatusConfig(status: string): {
  label: string;
  className: string;
} {
  return AI_JOB_STATUS_CONFIG[status as AiJobStatus] ?? FALLBACK_STATUS_CONFIG;
}

/**
 * 获取 AI 服务商展示名称
 * @param provider 后端返回的服务商标识
 * @returns 展示名称，未收录的标识原样返回
 */
export function getAiProviderLabel(provider: string | null | undefined): string {
  if (!provider) {
    return '未知服务商';
  }

  return AI_PROVIDER_LABELS[provider] ?? provider;
}
