/**
 * 聊天配置类型定义
 * 统一的成员管理，通过 senderId 引用成员
 */

import { MessageType, RedPacketStatus, TransferStatus } from './index'

/** 成员配置 */
export interface Member {
  /** 成员唯一ID */
  id: string
  /** 昵称 */
  name: string
  /** 头像URL */
  avatar: string
}

/** 单个消息配置 */
export interface MessageConfig {
  /** 消息类型 */
  type: MessageType
  /** 发送者ID：'0' = 系统通知，否则引用 member.id */
  senderId: string
  /** 消息内容 */
  content: string
  /** 原始时间戳（YYYY-MM-DD HH:mm:ss 格式或时间戳） */
  rawTimestamp?: string | number

  // === 红包相关 ===
  redPacketStatus?: RedPacketStatus
  redPacketAmount?: string
  redPacketRemark?: string

  // === 转账相关 ===
  transferStatus?: TransferStatus
  transferAmount?: string
  transferReceived?: boolean
  transferRejected?: boolean

  // === 语音相关 ===
  voiceDuration?: number
  voiceReceived?: boolean

  // === 音视频相关 ===
  avInviteType?: 'audio' | 'video'
  avInviteState?: 'success' | 'cancel' | 'busy' | 'reject'
  avDuration?: string

  // === 名片相关 ===
  businessCardImage?: string

  // === 引用消息相关 ===
  quoteMessageId?: string
  quoteContent?: string
  quoteSenderName?: string
}

/** 聊天生成配置 */
export interface ChatGenerationConfig {
  // === 基础配置 ===
  /** 对话标题 */
  title?: string
  /** 背景颜色 */
  backgroundColor?: string
  /** 是否显示手机外框 */
  showPhoneFrame?: boolean
  /** 是否深色模式 */
  darkMode?: boolean

  // === 统一的成员管理 ===
  /** 成员列表（2人=单聊，3人+=群聊） */
  members: Member[]
  /** 当前用户ID（标识"我"是谁） */
  currentUserId: string

  // === 群聊特有字段 ===
  /**
   * 群显示的总人数（用于标题显示，自动拼接为 "群名(人数)" 格式）
   * 与 members 数组无关，仅用于标题显示
   * @example title: "技术交流群", groupMemberCount: 327 → 显示为 "技术交流群(327)"
   */
  groupMemberCount?: number

  // === 消息列表 ===
  /** 消息配置列表 */
  messages: MessageConfig[]

  // === 其他配置 ===
  /** 时间间隔（分钟），用于自动生成时间戳 */
  timeInterval?: number
  /** 是否自动插入时间戳（间隔5分钟） */
  autoTimestamp?: boolean

  // === 状态栏配置 ===
  /** 是否使用灵动岛样式（iPhone 14 Pro+） */
  hasDynamicIsland?: boolean
  /** 状态栏时间（格式：HH:mm） */
  statusBarTime?: string
  /** 信号强度（1-4） */
  signalBars?: number
  /** WiFi强度（1-3） */
  wifiSignal?: number
  /** 网络类型 */
  networkType?: 'wifi' | '4G' | '5G' | 'LTE'
  /** 电池电量（0-100） */
  batteryLevel?: number
  /** 是否充电中 */
  isCharging?: boolean
  /** 运营商名称 */
  carrier?: string
}

// === 辅助函数 ===

/** 判断是否为单聊 */
export function isSingleChat(config: ChatGenerationConfig): boolean {
  return config.members.length === 2
}

/** 判断是否为群聊 */
export function isGroupChat(config: ChatGenerationConfig): boolean {
  return config.members.length >= 3
}

/** 判断是否为系统消息 */
export function isSystemMessage(senderId: string): boolean {
  return senderId === '0'
}

/** 判断是否为"我"的消息 */
export function isOwnMessage(senderId: string, currentUserId: string): boolean {
  return senderId === currentUserId
}

/** 获取聊天类型（用于兼容旧代码） */
export function getChatType(config: ChatGenerationConfig): 'single' | 'group' {
  return isSingleChat(config) ? 'single' : 'group'
}

// === 示例配置 ===

/** 单聊示例（2人） */
export const EXAMPLE_SINGLE_CHAT: ChatGenerationConfig = {
  title: '张三',
  backgroundColor: '#ededed',
  showPhoneFrame: true,
  darkMode: false,
  members: [
    { id: 'user_self', name: '我', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=self' },
    { id: 'user_1', name: '张三', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangsan' }
  ],
  currentUserId: 'user_self',
  messages: [
    {
      type: MessageType.TEXT,
      senderId: 'user_1',
      content: '新年快乐！',
      rawTimestamp: '2025-01-15 14:30:00'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_1',
      content: '',
      rawTimestamp: '2025-01-15 14:31:00',
      redPacketStatus: RedPacketStatus.PENDING,
      redPacketRemark: '恭喜发财，大吉大利'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_self',
      content: '',
      rawTimestamp: '2025-01-15 14:32:00',
      redPacketStatus: RedPacketStatus.PENDING,
      redPacketRemark: '新年红包'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_1',
      content: '',
      rawTimestamp: '2025-01-15 14:33:00',
      redPacketStatus: RedPacketStatus.RECEIVED,
      redPacketRemark: '已被抢完的红包'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_self',
      content: '',
      rawTimestamp: '2025-01-15 14:34:00',
      redPacketStatus: RedPacketStatus.RECEIVED,
      redPacketRemark: '感谢老板'
    },
    {
      type: MessageType.TRANSFER,
      senderId: 'user_1',
      content: '还你的钱',
      rawTimestamp: '2025-01-15 14:40:00',
      transferAmount: '520.00',
      transferReceived: false
    },
    {
      type: MessageType.TRANSFER,
      senderId: 'user_self',
      content: '请你喝奶茶',
      rawTimestamp: '2025-01-15 14:41:00',
      transferAmount: '30.00',
      transferReceived: true
    },
    {
      type: MessageType.TEXT,
      senderId: 'user_1',
      content: '还有一个过期的红包',
      rawTimestamp: '2025-01-15 14:42:00'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_1',
      content: '',
      rawTimestamp: '2025-01-15 14:43:00',
      redPacketStatus: RedPacketStatus.EXPIRED,
      redPacketRemark: '24小时未领取，已过期'
    }
  ],
  timeInterval: 1,
  autoTimestamp: true
}

/** 群聊示例（3人+） */
export const EXAMPLE_GROUP_CHAT: ChatGenerationConfig = {
  title: '技术交流群',
  backgroundColor: '#ededed',
  showPhoneFrame: true,
  darkMode: false,
  members: [
    { id: 'user_self', name: '王二狗', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=self' },
    { id: 'user_1', name: '张三', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangsan' },
    { id: 'user_2', name: '李四', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=lisi' },
    { id: 'user_3', name: '王五', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=wangwu' }
  ],
  currentUserId: 'user_self',
  groupMemberCount: 327,
  messages: [
    {
      type: MessageType.TEXT,
      senderId: 'user_1',
      content: '新年快乐！发个红包庆祝一下',
      rawTimestamp: '2025-01-20 09:00:00'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_1',
      content: '',
      rawTimestamp: '2025-01-20 09:01:00',
      redPacketStatus: RedPacketStatus.RECEIVED,
      redPacketRemark: '拼手气红包'
    },
    {
      type: MessageType.TEXT,
      senderId: 'user_2',
      content: '谢谢老板！',
      rawTimestamp: '2025-01-20 09:02:00'
    },
    {
      type: MessageType.TEXT,
      senderId: 'user_3',
      content: '我也来发一个',
      rawTimestamp: '2025-01-20 09:03:00'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_3',
      content: '',
      rawTimestamp: '2025-01-20 09:04:00',
      redPacketStatus: RedPacketStatus.PENDING,
      redPacketRemark: '大家快来抢'
    },
    {
      type: MessageType.TRANSFER,
      senderId: 'user_2',
      content: '请张三喝咖啡',
      rawTimestamp: '2025-01-20 09:05:00',
      transferAmount: '28.88',
      transferReceived: false
    },
    {
      type: MessageType.TEXT,
      senderId: 'user_self',
      content: '我也发个红包',
      rawTimestamp: '2025-01-20 09:06:00'
    },
    {
      type: MessageType.RED_PACKET,
      senderId: 'user_self',
      content: '',
      rawTimestamp: '2025-01-20 09:07:00',
      redPacketStatus: RedPacketStatus.RECEIVED,
      redPacketRemark: '人人有份'
    },
    {
      type: MessageType.TIMESTAMP,
      senderId: '0',
      content: '上午9:00',
      rawTimestamp: '2025-01-20 09:00:00'
    },
    {
      type: MessageType.SYSTEM,
      senderId: '0',
      content: '张三修改了群名为"技术交流群"'
    },
    {
      type: MessageType.TAKE_A_PAT,
      senderId: '0',
      content: '张三拍了拍"我"'
    },
    {
      type: MessageType.REVOKE,
      senderId: '0',
      content: '张三撤回了一条消息'
    }
  ],
  autoTimestamp: true
}
