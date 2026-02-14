/**
 * 头像生成工具
 * 支持本地随机头像和 DiceBear API
 */

/** 本地头像数量 */
const LOCAL_AVATAR_COUNT = 28

/** 是否使用本地头像 */
export const USE_LOCAL_AVATAR = true

/** 头像风格 */
export enum AvatarStyle {
  AVATAAARS = 'avataaars',       // 默认风格
  NOTIONISTS = 'notionists',     // Notion 风格
  MICAH = 'micah',               // Micah 风格
  LORELEI = 'lorelei',           // Lorelei 风格
  OPENPEEPS = 'open-peeps',      // Open Peeps 风格
  PERSONAS = 'personas',         // Personas 风格
}

/**
 * 根据字符串生成随机索引（0 到 LOCAL_AVATAR_COUNT-1）
 * @param seed 种子值
 * @returns 随机索引
 */
function getRandomIndex(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash) % LOCAL_AVATAR_COUNT
}

/**
 * 生成本地随机头像 URL
 * @param seed 种子值（通常是用户名、昵称等唯一标识）
 * @returns 本地头像 URL
 */
export function generateLocalAvatarUrl(seed: string): string {
  const index = getRandomIndex(seed || 'default') + 1
  return `/avatars/avatar-${index}.jpg`
}

/**
 * 根据种子生成随机头像 URL（优先使用本地）
 * @param seed 种子值（通常是用户名、昵称等唯一标识）
 * @param style 头像风格（仅在使用 DiceBear 时生效）
 * @param forceLocal 是否强制使用本地头像
 * @returns 头像 URL
 */
export function generateAvatarUrl(
  seed: string,
  style: AvatarStyle = AvatarStyle.AVATAAARS,
  forceLocal: boolean = USE_LOCAL_AVATAR
): string {
  if (forceLocal) {
    return generateLocalAvatarUrl(seed)
  }
  const encodedSeed = encodeURIComponent(seed)
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodedSeed}`
}

/**
 * 为用户生成头像（如果用户没有头像）
 * @param name 用户昵称
 * @param existingAvatar 现有头像 URL
 * @param style 头像风格
 * @param forceLocal 是否强制使用本地头像
 * @returns 头像 URL
 */
export function ensureAvatar(
  name: string,
  existingAvatar?: string,
  style: AvatarStyle = AvatarStyle.AVATAAARS,
  forceLocal: boolean = USE_LOCAL_AVATAR
): string {
  if (existingAvatar && existingAvatar.trim()) {
    return existingAvatar
  }
  return generateAvatarUrl(name || 'default', style, forceLocal)
}

/**
 * 批量生成头像
 * @param names 用户名列表
 * @param style 头像风格
 * @param forceLocal 是否强制使用本地头像
 * @returns 头像 URL 列表
 */
export function generateAvatarUrls(
  names: string[],
  style: AvatarStyle = AvatarStyle.AVATAAARS,
  forceLocal: boolean = USE_LOCAL_AVATAR
): string[] {
  return names.map(name => generateAvatarUrl(name, style, forceLocal))
}

/**
 * 获取 DiceBear API 的完整风格列表
 */
export const AVATAR_STYLES = [
  { value: AvatarStyle.AVATAAARS, label: '默认风格', preview: 'https://api.dicebear.com/7.x/avataaars/svg?seed=preview' },
  { value: AvatarStyle.NOTIONISTS, label: 'Notion 风格', preview: 'https://api.dicebear.com/7.x/notionists/svg?seed=preview' },
  { value: AvatarStyle.MICAH, label: 'Micah 风格', preview: 'https://api.dicebear.com/7.x/micah/svg?seed=preview' },
  { value: AvatarStyle.LORELEI, label: 'Lorelei 风格', preview: 'https://api.dicebear.com/7.x/lorelei/svg?seed=preview' },
  { value: AvatarStyle.OPENPEEPS, label: 'Open Peeps 风格', preview: 'https://api.dicebear.com/7.x/open-peeps/svg?seed=preview' },
  { value: AvatarStyle.PERSONAS, label: 'Personas 风格', preview: 'https://api.dicebear.com/7.x/personas/svg?seed=preview' },
]
