/**
 * 批量处理器
 * 支持批量处理多个聊天配置，自动生成并导出截图
 */

import { ChatGenerationConfig } from '@/types/config'
import { generateChatFromConfig } from './configParser'

/** 批量处理结果 */
export interface BatchResult {
  success: boolean
  index: number
  config: ChatGenerationConfig
  messageCount?: number
  error?: string
}

/** 批量处理选项 */
export interface BatchOptions {
  /** 是否自动导出截图 */
  autoExport?: boolean
  /** 进度回调 */
  onProgress?: (current: number, total: number, result: BatchResult) => void
}

/**
 * 批量处理聊天配置
 * @param configs 配置数组
 * @param options 处理选项
 */
export async function processBatchConfigs(
  configs: ChatGenerationConfig[],
  options: BatchOptions = {}
): Promise<BatchResult[]> {
  const {
    autoExport = false,
    onProgress
  } = options

  const results: BatchResult[] = []

  for (let i = 0; i < configs.length; i++) {
    const config = configs[i]

    try {
      // 生成聊天记录
      const result = generateChatFromConfig(config)
      const messageCount = result.messages.length

      // 如果需要自动导出，触发导出事件
      if (autoExport) {
        await new Promise((resolve, reject) => {
          // 触发导出事件，由 ChatPreview 组件处理
          window.dispatchEvent(new CustomEvent('export-chat-image', {
            detail: { config, messages: result.messages }
          }))

          // 等待导出完成（简单延时，实际应该监听导出完成事件）
          setTimeout(resolve, 2500)
        })
      }

      results.push({
        success: true,
        index: i,
        config,
        messageCount
      })

      // 触发进度回调
      if (onProgress) {
        onProgress(i + 1, configs.length, results[i])
      }

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error)

      results.push({
        success: false,
        index: i,
        config,
        error: errorMsg
      })

      // 触发进度回调（失败）
      if (onProgress) {
        onProgress(i + 1, configs.length, results[i])
      }
    }
  }

  return results
}

/**
 * 验证批量配置
 * @param configs 配置数组
 * @returns 验证结果
 */
export function validateBatchConfigs(configs: any[]): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  configs.forEach((config, index) => {
    if (!config.members || config.members.length < 2) {
      errors.push(`配置 #${index + 1}: 至少需要2个成员`)
    }
    if (!config.currentUserId) {
      errors.push(`配置 #${index + 1}: 必须指定 currentUserId`)
    }
    if (!config.messages || config.messages.length === 0) {
      errors.push(`配置 #${index + 1}: 消息列表不能为空`)
    }
  })

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * 从文件加载配置
 * @param file 文件对象
 * @returns 解析后的配置
 */
export async function loadConfigFromFile(file: File): Promise<ChatGenerationConfig> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target?.result as string)
        resolve(config)
      } catch (error) {
        reject(new Error(`文件 ${file.name} 不是有效的JSON格式`))
      }
    }

    reader.onerror = () => {
      reject(new Error(`读取文件 ${file.name} 失败`))
    }

    reader.readAsText(file)
  })
}

/**
 * 批量加载配置文件
 * @param files 文件列表
 * @returns 配置数组
 */
export async function loadConfigFiles(files: File[]): Promise<ChatGenerationConfig[]> {
  const configs: ChatGenerationConfig[] = []

  for (const file of files) {
    try {
      const config = await loadConfigFromFile(file)
      configs.push(config)
    } catch (error) {
      console.error(`加载文件 ${file.name} 失败:`, error)
      // 可以选择继续或中断
    }
  }

  return configs
}

/**
 * 生成默认文件名
 * @param config 配置对象
 * @returns 文件名
 */
export function generateFileName(config: ChatGenerationConfig): string {
  const title = config.title || '聊天'
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  return `${title}-${timestamp}.png`
}
