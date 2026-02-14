/** 消息类型 */
export enum MessageType {
  TEXT = 'text',                  // 文本
  IMAGE = 'image',                // 图片
  VOICE = 'voice',                // 语音
  RED_PACKET = 'red_packet',      // 红包
  TRANSFER = 'transfer',          // 转账
  AV_INVITE = 'av_invite',        // 音视频邀请
  BUSINESS_CARD = 'business_card',// 名片
  TAKE_A_PAT = 'take_a_pat',      // 拍一拍
  TIMESTAMP = 'timestamp',        // 时间戳
  REVOKE = 'revoke',              // 撤回消息
  SYSTEM = 'system',              // 系统消息
  RECEIVE = 'receive',            // 领取消息（红包/转账）
  QUOTE = 'quote'                 // 引用消息
}

/** 引用消息 */
export interface QuoteInfo {
  /** 被引用的消息ID */
  messageId: string
  /** 被引用的消息内容 */
  content: string
  /** 被引用消息的发送者昵称 */
  senderNickname: string
}

/** 消息发送方 */
export enum MessageSender {
  SELF = 'self',
  OTHER = 'other'
}

/** 红包状态 */
export enum RedPacketStatus {
  PENDING = 'pending',     // 未领取
  RECEIVED = 'received',   // 已领取
  EXPIRED = 'expired'      // 过期
}

/** 转账状态 */
export enum TransferStatus {
  PENDING = 'pending',     // 待接收
  RECEIVED = 'received',   // 已接收
  EXPIRED = 'expired',     // 过期
  REJECTED = 'rejected'    // 已拒绝
}

/** 用户信息 */
export interface ChatUser {
  id: string
  nickname: string
  avatar: string
  role?: 'own' | 'other'
}

/** 聊天消息 */
export interface ChatMessage {
  id: string
  type: MessageType
  user: ChatUser
  role: 'own' | 'other'
  content: string
  /** 原始时间戳（YYYY-MM-DD HH:mm:ss 格式） */
  rawTimestamp?: string
  /** 显示的时间戳 */
  timestamp?: string
  /** 是否显示为时间戳消息 */
  isTimestampMessage?: boolean
  // 引用消息
  quoteInfo?: QuoteInfo
  // 红包相关
  redPacketStatus?: RedPacketStatus
  redPacketAmount?: string
  redPacketRemark?: string
  received?: boolean  // 是否已领取/接收
  // 转账相关
  transferStatus?: TransferStatus
  transferAmount?: string
  rejected?: boolean  // 是否被拒绝
  // 语音相关
  duration?: number  // 语音时长(秒)
  voiceReceived?: boolean  // 是否已收听
  // 音视频相关
  inviteType?: 'audio' | 'video'
  state?: 'success' | 'cancel' | 'busy' | 'reject'
  avDuration?: string  // 通话时长
  // 名片相关
  image?: string
  // 撤回
  isRevoked?: boolean
  // 群聊相关
  senderName?: string  // 发送者昵称（群聊）
  receivedChatType?: MessageType  // 领取的消息类型（红包/转账）
  /** 消息被哪些消息引用 */
  quotedBy?: string[]
}

// 为了向后兼容，从 config.ts 导出
// 使用类型别名确保单一类型定义来源
export type { ChatGenerationConfig as ChatConfig } from './config'

/** 导入的数据格式 */
export interface ImportedData {
  messages: Array<{
    type: MessageType
    sender: MessageSender
    content: string
    timestamp?: string
  }>
  config?: Partial<ChatConfig>
}
