/**
 * @file glmApi.ts
 * @description GLM-4.7 API服务模块，用于智能解析对话内容
 */

import { ChatGenerationConfig } from '@/types/config'

/** API配置 */
const API_CONFIG = {
  baseURL: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
  apiKey: '10f89f63dedf40eb8cd1fb65a62969d1.MTflISzHUxQgusQa',
  model: 'glm-4-flash',
  timeout: 30000
}

/**
 * @function generateJWT
 * @description 生成GLM API所需的JWT token
 */
function generateJWT(apiKey: string): string {
  const [id, secret] = apiKey.split('.')
  if (!id || !secret) {
    throw new Error('Invalid API key format')
  }

  // 简化版：直接使用API key作为Bearer token
  return `Bearer ${apiKey}`
}

/**
 * @function parseConversationWithAI
 * @description 使用AI解析自然语言对话内容
 * @param input - 用户输入的对话描述
 * @param chatType - 聊天类型（单聊/群聊）
 * @returns 解析后的聊天配置
 */
export async function parseConversationWithAI(
  input: string,
  chatType: 'single' | 'group' = 'single',
  selfName?: string,
  selfAvatar?: string
): Promise<Partial<ChatGenerationConfig>> {
  const currentYear = new Date().getFullYear()

  // 构建用户信息提示
  let userInfoHint = ''
  if (selfName) {
    userInfoHint = `【重要】用户信息：你的昵称是"${selfName}"`
    if (selfAvatar) {
      userInfoHint += `，头像URL是"${selfAvatar}"`
    }
    userInfoHint += '。在解析时，如果你的名字出现在消息中，请使用这个信息。'
  }

  const prompt = `你是一个微信聊天记录解析助手。请将以下对话内容转换为标准JSON格式。

对话类型：${chatType === 'single' ? '单聊' : '群聊'}
当前年份：${currentYear}
${userInfoHint}

输入内容：
${input}

【解析要求】
1. 首先识别对话中有哪些人发言了
2. 分析每条消息：谁说的、说了什么、什么时间说的
3. 推断合理的时间戳（格式：YYYY-MM-DD HH:mm:ss），【重要】年份必须是${currentYear}年
4. 每条消息的 content 字段只包含消息内容本身，不要包含时间或发送者信息
5. 返回标准JSON格式，不要其他说明文字

【消息识别规则】
- 时间格式："12点" "12点半" "12:30" "12点32分" → 转换为 HH:mm 格式
- 发送者：识别"某某说"、"某某:"、"某某："等模式
- 消息内容：发送者之后的内容就是消息内容

【示例解析】
输入："12点张三找我借500块，12点半我答应了，12点32分李四和王五也说想借"

解析结果：
- 12:00 张三说："借500块"
- 12:30 我说："答应了"
- 12:32 李四说："也想借"
- 12:32 王五说："+1"

【新格式要求】
- 使用 members 数组管理所有成员
- 使用 senderId 引用成员ID（'user_self' 代表"我"，其他为 'user_名字'）
- 使用 currentUserId 标识"我"是谁（固定为 'user_self'）
- 每个人在 members 中只出现一次

【标准JSON格式】
{
  "title": "对话标题或群名",
  "members": [
    { "id": "user_self", "name": "我", "avatar": "/avatars/avatar-1.jpg" },
    { "id": "user_张三", "name": "张三", "avatar": "/avatars/avatar-2.jpg" },
    { "id": "user_李四", "name": "李四", "avatar": "/avatars/avatar-3.jpg" }
  ],
  "currentUserId": "user_self",
  "messages": [
    { "type": "text", "senderId": "user_张三", "content": "借500块", "rawTimestamp": "${currentYear}-01-15 12:00:00" },
    { "type": "text", "senderId": "user_self", "content": "答应了", "rawTimestamp": "${currentYear}-01-15 12:30:00" },
    { "type": "text", "senderId": "user_李四", "content": "也想借", "rawTimestamp": "${currentYear}-01-15 12:32:00" }
  ]
}

【群聊额外字段】如果是群聊，可以添加 groupMemberCount 字段表示群显示的总人数

请直接返回JSON，不要其他说明文字。`

  try {
    const response = await fetch(API_CONFIG.baseURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': generateJWT(API_CONFIG.apiKey)
      },
      body: JSON.stringify({
        model: API_CONFIG.model,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(`API请求失败: ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()

    if (!data.choices || data.choices.length === 0) {
      throw new Error('API返回数据格式错误')
    }

    const content = data.choices[0].message.content

    // 提取JSON内容（可能包含markdown代码块）
    let jsonStr = content.trim()
    const jsonMatch = jsonStr.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/) ||
                      jsonStr.match(/(\{[\s\S]*\})/)
    if (jsonMatch) {
      jsonStr = jsonMatch[1]
    }

    const result = JSON.parse(jsonStr)

    // 规范化返回的数据
    const normalizedResult = normalizeAIResult(result, chatType, selfName, selfAvatar)

    return normalizedResult
  } catch (error) {
    console.error('AI解析失败:', error)
    throw error
  }
}

/**
 * @function normalizeAIResult
 * @description 规范化AI返回的结果，确保格式正确
 */
function normalizeAIResult(
  result: any,
  chatType: 'single' | 'group',
  selfName?: string,
  selfAvatar?: string
): Partial<ChatGenerationConfig> {
  const currentYear = new Date().getFullYear()

  // 确保有基础配置
  if (!result.title) {
    result.title = chatType === 'single' ? 'AI生成的对话' : 'AI生成的群聊'
  }

  // 收集所有成员
  const memberMap = new Map<string, any>()
  const senderNames = new Set<string>()

  // 确保有 members 数组
  if (!Array.isArray(result.members)) {
    result.members = []
  }

  // 先处理已有的 members（建立名字到ID的映射，用于去重）
  const nameToId = new Map<string, string>()
  result.members.forEach((m: any) => {
    memberMap.set(m.id, m)
    nameToId.set(m.name, m.id)
    senderNames.add(m.name)
  })

  // 规范化消息格式并收集发送者
  if (Array.isArray(result.messages)) {
    result.messages = result.messages.map((msg: any) => {
      // 确保type字段正确
      if (typeof msg.type === 'string') {
        msg.type = msg.type.toLowerCase()
      }

      // 修正时间戳年份为当前年份
      if (msg.rawTimestamp) {
        const match = msg.rawTimestamp.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
        if (match) {
          const originalYear = parseInt(match[1], 10)
          if (originalYear !== currentYear) {
            msg.rawTimestamp = msg.rawTimestamp.replace(/^\d{4}/, currentYear.toString())
          }
        }
      }

      // 处理发送者字段
      if (!msg.senderId) {
        // 兼容旧格式：sender/senderName
        if (msg.sender === 'self' || msg.senderName === selfName || msg.senderName === '我') {
          msg.senderId = 'user_self'
        } else if (msg.sender === 'other') {
          msg.senderId = 'user_other'
        } else if (msg.senderName) {
          msg.senderId = `user_${msg.senderName}`
        } else if (msg.sender) {
          msg.senderId = `user_${msg.sender}`
        } else {
          msg.senderId = 'user_self' // 默认为"我"
        }

        // 删除旧字段
        delete msg.sender
        delete msg.senderName
      }

      // 收集发送者名字
      const senderName = msg.senderId.replace('user_', '')
      if (senderName !== 'self') {
        senderNames.add(senderName)
      }

      return msg
    })
  }

  // 确保"我"在 members 中（只保留一个，user_self）
  if (!memberMap.has('user_self')) {
    memberMap.set('user_self', {
      id: 'user_self',
      name: selfName || '我',
      avatar: selfAvatar || '/avatars/avatar-1.jpg'
    })
    nameToId.set(selfName || '我', 'user_self')
  }

  // 为每个发送者创建成员（如果不存在）
  senderNames.forEach(name => {
    if (name !== 'self' && name !== selfName) {
      // 检查是否已存在同名成员
      if (nameToId.has(name)) {
        // 已存在，跳过
        return
      }
      const id = `user_${name}`
      if (!memberMap.has(id)) {
        // 分配头像
        const existingCount = memberMap.size
        memberMap.set(id, {
          id,
          name,
          avatar: `/avatars/avatar-${(existingCount % 29) + 1}.jpg`
        })
        nameToId.set(name, id)
      }
    }
  })

  // 更新 members 数组
  result.members = Array.from(memberMap.values())

  // 设置 currentUserId
  if (!result.currentUserId) {
    result.currentUserId = 'user_self'
  }

  // 移除旧字段
  delete result.chatType
  delete result.self
  delete result.other
  delete result.groupName
  delete result.showChatName
  delete result.groupMembers

  // 群聊额外处理
  if (chatType === 'group') {
    // 如果没有 groupMemberCount，生成一个合理的数字
    if (!result.groupMemberCount) {
      const actualMembers = result.members.length
      result.groupMemberCount = actualMembers > 2 ? actualMembers + Math.floor(Math.random() * 50) : actualMembers
    }
  }

  // 【头像规则】处理 momo
  result.members.forEach((member: any) => {
    if (member.name === 'momo' || member.name?.includes('momo')) {
      member.avatar = '/avatars/my-avatar.jpg'
    }
  })

  return result
}

/**
 * @function validateChatConfig
 * @description 验证聊天配置是否有效
 */
export function validateChatConfig(config: any): config is ChatGenerationConfig {
  return (
    config &&
    typeof config === 'object' &&
    Array.isArray(config.members) &&
    config.members.length >= 2 &&
    typeof config.currentUserId === 'string' &&
    Array.isArray(config.messages) &&
    config.messages.length > 0
  )
}

/**
 * @function getDefaultConfig
 * @description 获取默认聊天配置
 */
export function getDefaultConfig(): ChatGenerationConfig {
  return {
    title: 'AI生成的对话',
    backgroundColor: '#ededed',
    showPhoneFrame: true,
    darkMode: false,
    members: [
      { id: 'user_self', name: '我', avatar: '/avatars/avatar-1.jpg' },
      { id: 'user_other', name: '对方', avatar: '/avatars/avatar-2.jpg' }
    ],
    currentUserId: 'user_self',
    messages: [],
    autoTimestamp: true,
    timeInterval: 1
  }
}
