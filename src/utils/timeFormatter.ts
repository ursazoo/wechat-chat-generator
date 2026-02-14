/**
 * 时间格式化工具
 * 按照微信的时间显示规则处理时间戳
 */

/** 时间显示格式 */
export enum TimeDisplayFormat {
  TIME_ONLY = 'HH:mm',           // 仅时间，如 14:30
  WITH_WEEKDAY = 'weekDay_HH:mm', // 星期+时间，如 周三 14:30
  WITH_DATE = 'date_HH:mm'       // 日期+时间，如 1月15日 14:30
}

/**
 * 格式化时间戳，按照微信的显示规则
 * @param timestamp 时间戳字符串，支持格式：YYYY-MM-DD HH:mm:ss 或时间戳数字
 * @param baseTime 基准时间，默认为当前时间
 * @returns 格式化后的时间字符串
 */
export function formatWeChatTimestamp(
  timestamp: string | number,
  baseTime: Date = new Date()
): string {
  let msgTime: Date

  // 解析时间戳
  if (typeof timestamp === 'number') {
    // 如果是数字，判断是秒还是毫秒
    msgTime = new Date(timestamp > 10000000000 ? timestamp : timestamp * 1000)
  } else if (typeof timestamp === 'string') {
    // 如果是字符串，尝试解析
    if (/^\d{10}$/.test(timestamp)) {
      // 时间戳（秒）
      msgTime = new Date(parseInt(timestamp) * 1000)
    } else if (/^\d{13}$/.test(timestamp)) {
      // 时间戳（毫秒）
      msgTime = new Date(parseInt(timestamp))
    } else {
      // ISO 格式或其他格式
      msgTime = new Date(timestamp)
    }
  } else {
    msgTime = new Date()
  }

  // 检查日期是否有效
  if (isNaN(msgTime.getTime())) {
    return timestamp.toString()
  }

  // 计算日期差异（基于日期而非时间差）
  const msgDate = new Date(msgTime.getFullYear(), msgTime.getMonth(), msgTime.getDate())
  const baseDate = new Date(baseTime.getFullYear(), baseTime.getMonth(), baseTime.getDate())
  const diffDays = Math.floor((baseDate.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24))

  // 获取星期几
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[msgTime.getDay()]

  // 获取小时和分钟
  const hours = msgTime.getHours().toString().padStart(2, '0')
  const minutes = msgTime.getMinutes().toString().padStart(2, '0')
  const timeStr = `${hours}:${minutes}`

  // 判断显示格式
  if (diffDays === 0) {
    // 当天消息，只显示时间
    return timeStr
  } else if (diffDays === 1) {
    // 昨天
    return `昨天 ${timeStr}`
  } else if (diffDays < 7) {
    // 一周内，显示星期
    return `${weekday} ${timeStr}`
  } else {
    // 超过一周，需要判断是否跨年
    if (msgTime.getFullYear() !== baseTime.getFullYear()) {
      // 跨年，显示完整年份
      return `${msgTime.getFullYear()}年${msgTime.getMonth() + 1}月${msgTime.getDate()}日 ${timeStr}`
    } else {
      // 同年，只显示月日
      return `${msgTime.getMonth() + 1}月${msgTime.getDate()}日 ${timeStr}`
    }
  }
}

/**
 * 解析时间戳字符串为 Date 对象
 */
export function parseTimestamp(timestamp: string | number): Date {
  if (typeof timestamp === 'number') {
    return new Date(timestamp > 10000000000 ? timestamp : timestamp * 1000)
  }

  if (/^\d{10}$/.test(timestamp)) {
    return new Date(parseInt(timestamp) * 1000)
  }

  if (/^\d{13}$/.test(timestamp)) {
    return new Date(parseInt(timestamp))
  }

  // 支持格式：YYYY-MM-DD HH:mm:ss
  const match = timestamp.match(/(\d{4})-(\d{1,2})-(\d{1,2}) (\d{1,2}):(\d{1,2}):(\d{1,2})/)
  if (match) {
    const [, year, month, day, hour, minute, second] = match
    return new Date(
      parseInt(year),
      parseInt(month) - 1,
      parseInt(day),
      parseInt(hour),
      parseInt(minute),
      parseInt(second)
    )
  }

  // 支持 ISO 格式
  const date = new Date(timestamp)
  if (!isNaN(date.getTime())) {
    return date
  }

  return new Date()
}

/**
 * 判断两条消息之间是否需要显示时间戳
 * @param prevTime 前一条消息的时间
 * @param currTime 当前消息的时间
 * @param intervalMinutes 间隔分钟数，默认 5 分钟
 */
export function shouldShowTimestamp(
  prevTime: Date | string | number,
  currTime: Date | string | number,
  intervalMinutes: number = 5
): boolean {
  const prev = prevTime instanceof Date ? prevTime : parseTimestamp(prevTime)
  const curr = currTime instanceof Date ? currTime : parseTimestamp(currTime)

  const diffMinutes = (curr.getTime() - prev.getTime()) / (1000 * 60)

  return diffMinutes >= intervalMinutes
}

/**
 * 生成时间戳消息
 */
export function createTimestampMessage(
  timestamp: Date | string | number,
  autoId: boolean = false
): { id: string; timestamp: string } {
  const time = timestamp instanceof Date ? timestamp : parseTimestamp(timestamp)
  const id = autoId ? `time_${Date.now()}` : ''

  return {
    id,
    timestamp: formatWeChatTimestamp(time)
  }
}
