/**
 * 配置解析器
 * 将用户配置转换为聊天消息列表
 * 新版：使用统一的 members 数组和 senderId 引用
 */

import { ChatGenerationConfig, MessageConfig, Member, isSystemMessage, isSingleChat, isGroupChat, isOwnMessage, getChatType } from '@/types/config'
import { ChatMessage, ChatUser, MessageType, RedPacketStatus, TransferStatus, QuoteInfo } from '@/types'
import { formatWeChatTimestamp, parseTimestamp } from './timeFormatter'

export class ConfigParser {
  private config: ChatGenerationConfig
  private messageMap: Map<string, ChatMessage> = new Map()
  private memberMap: Map<string, Member> = new Map()

  constructor(config: ChatGenerationConfig) {
    this.config = config
    // 构建成员映射，方便快速查找
    this.config.members.forEach(member => {
      this.memberMap.set(member.id, member)
    })
  }

  /**
   * 解析配置并生成聊天消息列表
   */
  parse(): { messages: ChatMessage[], config: ChatGenerationConfig } {
    const messages: ChatMessage[] = []
    const now = new Date()
    let lastShowTimestampTime: Date | null = null
    let currentTime = now

    // 清空消息映射
    this.messageMap.clear()

    this.config.messages.forEach((msgConfig: MessageConfig, index: number) => {
      // 解析时间
      let msgTime: Date
      if (msgConfig.rawTimestamp) {
        msgTime = parseTimestamp(msgConfig.rawTimestamp)
      } else {
        // 使用当前时间
        msgTime = new Date(currentTime.getTime())
        // 根据时间间隔递减
        const interval = (this.config.timeInterval || 1) * 60000
        currentTime = new Date(currentTime.getTime() - interval)
      }

      // 判断是否需要显示时间戳
      if (this.config.autoTimestamp) {
        const shouldShow = lastShowTimestampTime === null ||
                          this.shouldShowTimestampBetween(lastShowTimestampTime, msgTime)
        if (shouldShow) {
          const timestampMsg = this.createTimestampMessage(msgTime, index)
          messages.push(timestampMsg)
          lastShowTimestampTime = msgTime
        }
      }

      // 解析消息
      const message = this.parseMessage(msgConfig, msgTime, now)
      if (message) {
        // 保存到消息映射
        this.messageMap.set(message.id, message)

        // 处理引用关系
        if (msgConfig.quoteMessageId) {
          const quotedMsg = this.messageMap.get(msgConfig.quoteMessageId)
          if (quotedMsg) {
            message.quoteInfo = {
              messageId: quotedMsg.id,
              content: quotedMsg.content,
              senderNickname: quotedMsg.user.nickname
            }
            // 将被引用的消息添加到引用列表
            if (!quotedMsg.quotedBy) {
              quotedMsg.quotedBy = []
            }
            quotedMsg.quotedBy.push(message.id)
          }
        }

        messages.push(message)
      }
    })

    return { messages, config: this.config }
  }

  /**
   * 清理文本中的多余空格
   */
  private cleanContentSpaces(content: string): string {
    return content
      .replace(/\n/g, '__NEWLINE__')
      .replace(/([\u4e00-\u9fff]) +([\u4e00-\u9fff])/g, '$1$2')
      .replace(/__NEWLINE__/g, '\n')
      .trim()
  }

  /**
   * 判断两条消息之间是否需要显示时间戳
   */
  private shouldShowTimestampBetween(prevTime: Date, currTime: Date): boolean {
    const diffMinutes = Math.abs(currTime.getTime() - prevTime.getTime()) / (1000 * 60)
    return diffMinutes >= 5
  }

  /**
   * 创建时间戳消息
   */
  private createTimestampMessage(time: Date, index: number): ChatMessage {
    return {
      id: `time_${Date.now()}_${index}`,
      type: MessageType.TIMESTAMP,
      user: { id: '', nickname: '', avatar: '' },
      role: 'own',
      content: formatWeChatTimestamp(time.getTime()),
      rawTimestamp: time.toISOString(),
      isTimestampMessage: true
    }
  }

  /**
   * 解析单条消息
   */
  private parseMessage(msgConfig: MessageConfig, time: Date, now: Date): ChatMessage | null {
    // 系统消息（senderId === '0'）
    if (isSystemMessage(msgConfig.senderId)) {
      return this.parseSystemMessage(msgConfig, time)
    }

    // 普通消息
    const member = this.memberMap.get(msgConfig.senderId)
    if (!member) {
      console.warn(`找不到成员: ${msgConfig.senderId}`)
      return null
    }

    const isOwn = isOwnMessage(msgConfig.senderId, this.config.currentUserId)
    const content = this.cleanContentSpaces(msgConfig.content || '')

    // 格式化时间戳显示
    const displayTimestamp = msgConfig.rawTimestamp
      ? formatWeChatTimestamp(msgConfig.rawTimestamp, now)
      : formatWeChatTimestamp(time, now)

    const baseMessage: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: msgConfig.type,
      user: {
        id: member.id,
        nickname: member.name,
        avatar: member.avatar,
        role: isOwn ? 'own' : 'other'
      },
      role: isOwn ? 'own' : 'other',
      content,
      rawTimestamp: msgConfig.rawTimestamp || time.toISOString(),
      timestamp: displayTimestamp
    }

    // 根据消息类型添加特定字段
    switch (msgConfig.type) {
      case MessageType.RED_PACKET:
        return {
          ...baseMessage,
          redPacketStatus: msgConfig.redPacketStatus || RedPacketStatus.PENDING,
          redPacketAmount: msgConfig.redPacketAmount || '0.00',
          redPacketRemark: msgConfig.redPacketRemark || '恭喜发财，大吉大利',
          received: msgConfig.redPacketStatus === RedPacketStatus.RECEIVED
        }

      case MessageType.TRANSFER:
        return {
          ...baseMessage,
          transferAmount: msgConfig.transferAmount || '0.00',
          transferStatus: msgConfig.transferStatus,
          received: msgConfig.transferReceived || false,
          rejected: msgConfig.transferRejected || false
        }

      case MessageType.VOICE:
        return {
          ...baseMessage,
          duration: msgConfig.voiceDuration || 1,
          voiceReceived: msgConfig.voiceReceived || false
        }

      case MessageType.AV_INVITE:
        return {
          ...baseMessage,
          inviteType: msgConfig.avInviteType || 'audio',
          state: msgConfig.avInviteState || 'success',
          avDuration: msgConfig.avDuration || '00:00'
        }

      case MessageType.BUSINESS_CARD:
        return {
          ...baseMessage,
          image: msgConfig.businessCardImage || ''
        }

      case MessageType.REVOKE:
        return {
          ...baseMessage,
          isRevoked: true,
          content: isOwn ? '你撤回了一条消息' : `${member.name}撤回了一条消息`
        }

      case MessageType.TIMESTAMP:
        return {
          ...baseMessage,
          content: msgConfig.content || displayTimestamp,
          isTimestampMessage: true
        }

      case MessageType.QUOTE:
        return {
          ...baseMessage,
          quoteInfo: {
            messageId: msgConfig.quoteMessageId || '',
            content: msgConfig.quoteContent || '',
            senderNickname: msgConfig.quoteSenderName || ''
          }
        }

      default:
        return baseMessage
    }
  }

  /**
   * 解析系统消息
   */
  private parseSystemMessage(msgConfig: MessageConfig, time: Date): ChatMessage {
    return {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: msgConfig.type,
      user: { id: '', nickname: '', avatar: '' },
      role: 'other',
      content: msgConfig.content,
      rawTimestamp: time.toISOString(),
      timestamp: formatWeChatTimestamp(time.getTime()),
      isTimestampMessage: msgConfig.type === MessageType.TIMESTAMP
    }
  }
}

/**
 * 从配置对象生成聊天消息
 */
export function generateChatFromConfig(config: ChatGenerationConfig) {
  const parser = new ConfigParser(config)
  return parser.parse()
}
