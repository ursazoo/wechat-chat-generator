/**
 * 人物管理状态
 * 统一管理项目中所有人物和头像，确保同一人物在不同群中使用同一头像
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/** 人物数据 */
export interface Character {
  /** 唯一ID */
  id: string
  /** 昵称 */
  name: string
  /** 头像路径（相对路径，如 /avatars/avatar-1.jpg） */
  avatar: string
  /** 备注/描述 */
  description?: string
  /** 标签（如：23级、数学系等） */
  tags?: string[]
}

export const useCharacterStore = defineStore('characters', () => {
  // ===== 状态 =====

  /** 人物列表 */
  const characters = ref<Character[]>([])

  /** 已使用的头像路径集合（用于冲突检测） */
  const usedAvatars = ref<Set<string>>(new Set())

  /** 内置头像库 */
  const builtinAvatars = ref<string[]>([])

  // ===== 计算属性 =====

  /** 人物ID到人物的映射 */
  const characterMap = computed(() => {
    const map = new Map<string, Character>()
    characters.value.forEach(char => {
      map.set(char.id, char)
    })
    return map
  })

  /** 可用的内置头像（未被使用的） */
  const availableAvatars = computed(() => {
    return builtinAvatars.value.filter(path => !usedAvatars.value.has(path))
  })

  // ===== 初始化 =====

  /**
   * 初始化头像库
   * 扫描 public/avatars 目录，获取所有内置头像
   */
  async function initAvatarLibrary() {
    try {
      // 扫描 avatar-1.jpg 到 avatar-29.jpg
      const avatars: string[] = []
      for (let i = 1; i <= 29; i++) {
        // 检查 .jpg 和 .png 两种格式
        const jpgPath = `/avatars/avatar-${i}.jpg`
        const pngPath = `/avatars/avatar-${i}.png`

        // 优先使用 .jpg，如果不存在则使用 .png
        try {
          await fetch(jpgPath, { method: 'HEAD' })
          avatars.push(jpgPath)
        } catch {
          try {
            await fetch(pngPath, { method: 'HEAD' })
            avatars.push(pngPath)
          } catch {
            // 如果两者都不存在，跳过
          }
        }
      }

      builtinAvatars.value = avatars
    } catch (error) {
      console.error('初始化头像库失败:', error)
    }
  }

  /**
   * 从 localStorage 加载人物数据
   */
  function loadFromStorage() {
    try {
      const saved = localStorage.getItem('characters')
      if (saved) {
        const data = JSON.parse(saved)
        characters.value = data.characters || []
        updateUsedAvatars()
      }
    } catch (error) {
      console.error('加载人物数据失败:', error)
    }
  }

  /**
   * 保存到 localStorage
   */
  function saveToStorage() {
    try {
      localStorage.setItem('characters', JSON.stringify({
        characters: characters.value
      }))
    } catch (error) {
      console.error('保存人物数据失败:', error)
    }
  }

  // ===== CRUD 操作 =====

  /**
   * 添加人物
   * @param character 人物数据（不含 id，会自动生成）
   * @returns 新添加的人物（含 id）
   */
  function addCharacter(character: Omit<Character, 'id'>): Character {
    // 生成唯一ID
    const id = `char_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

    const newCharacter: Character = {
      ...character,
      id
    }

    characters.value.push(newCharacter)
    updateUsedAvatars()
    saveToStorage()

    return newCharacter
  }

  /**
   * 更新人物
   * @param id 人物ID
   * @param updates 更新数据
   */
  function updateCharacter(id: string, updates: Partial<Character>) {
    const index = characters.value.findIndex(c => c.id === id)
    if (index !== -1) {
      characters.value[index] = {
        ...characters.value[index],
        ...updates
      }
      updateUsedAvatars()
      saveToStorage()
    }
  }

  /**
   * 删除人物
   * @param id 人物ID
   */
  function deleteCharacter(id: string) {
    const index = characters.value.findIndex(c => c.id === id)
    if (index !== -1) {
      characters.value.splice(index, 1)
      updateUsedAvatars()
      saveToStorage()
    }
  }

  /**
   * 根据 ID 获取人物
   * @param id 人物ID
   * @returns 人物数据，不存在返回 undefined
   */
  function getCharacter(id: string): Character | undefined {
    return characterMap.value.get(id)
  }

  /**
   * 根据名称搜索人物
   * @param name 名称（支持模糊搜索）
   * @returns 匹配的人物列表
   */
  function searchByName(name: string): Character[] {
    const lowerName = name.toLowerCase()
    return characters.value.filter(c =>
      c.name.toLowerCase().includes(lowerName)
    )
  }

  // ===== 头像管理 =====

  /**
   * 检查头像是否已被使用
   * @param avatarPath 头像路径
   * @param excludeId 排除的人物ID（用于编辑时排除自己）
   * @returns 是否已被使用
   */
  function isAvatarUsed(avatarPath: string, excludeId?: string): boolean {
    return characters.value.some(c =>
      c.avatar === avatarPath && c.id !== excludeId
    )
  }

  /**
   * 获取使用某个头像的人物
   * @param avatarPath 头像路径
   * @returns 使用该头像的人物列表
   */
  function getAvatarUsers(avatarPath: string): Character[] {
    return characters.value.filter(c => c.avatar === avatarPath)
  }

  /**
   * 自动分配可用头像
   * @returns 头像路径，如果没有可用头像返回空字符串
   */
  function assignAvatar(): string {
    const available = availableAvatars.value
    if (available.length > 0) {
      // 随机选择一个可用头像
      return available[Math.floor(Math.random() * available.length)]
    }
    // 如果没有可用头像，返回默认头像
    return '/avatars/avatar-1.jpg'
  }

  /**
   * 更新已使用头像集合
   */
  function updateUsedAvatars() {
    usedAvatars.value = new Set(
      characters.value.map(c => c.avatar)
    )
  }

  // ===== 批量操作 =====

  /**
   * 批量导入人物
   * @param charactersData 人物数据数组
   */
  function importCharacters(charactersData: Character[]) {
    charactersData.forEach(char => {
      // 检查是否已存在（根据 ID）
      const exists = characters.value.some(c => c.id === char.id)
      if (!exists) {
        characters.value.push(char)
      }
    })
    updateUsedAvatars()
    saveToStorage()
  }

  /**
   * 导出所有人物
   * @returns 人物数据数组
   */
  function exportCharacters(): Character[] {
    return [...characters.value]
  }

  /**
   * 清空所有人物
   */
  function clearAll() {
    characters.value = []
    updateUsedAvatars()
    saveToStorage()
  }

  // ===== 初始化执行 =====

  // 组件挂载时加载数据
  loadFromStorage()
  initAvatarLibrary()

  return {
    // 状态
    characters,
    builtinAvatars,
    usedAvatars,

    // 计算属性
    characterMap,
    availableAvatars,

    // 方法
    initAvatarLibrary,
    loadFromStorage,
    saveToStorage,
    addCharacter,
    updateCharacter,
    deleteCharacter,
    getCharacter,
    searchByName,
    isAvatarUsed,
    getAvatarUsers,
    assignAvatar,
    updateUsedAvatars,
    importCharacters,
    exportCharacters,
    clearAll
  }
})
