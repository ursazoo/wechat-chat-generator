import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatMessage, ImportedData, ChatGenerationConfig } from '@/types'
import { MessageType, MessageSender } from '@/types'

export const useChatStore = defineStore('chat', () => {
  // 状态
  const messages = ref<ChatMessage[]>([])
  const config = ref<ChatGenerationConfig>({
    chatType: 'single',
    backgroundColor: '#ededed',
    showPhoneFrame: true,
    darkMode: false,
    messages: [],
    self: {
      name: '我',
      avatar: '',
      role: 'own'
    },
    other: {
      name: '对方',
      avatar: '',
      role: 'other'
    }
  })

  // 计算属性
  const messageCount = computed(() => messages.value.length)

  // 操作
  const addMessage = (message: Omit<ChatMessage, 'id'>) => {
    messages.value.push({
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    })
  }

  const updateMessage = (id: string, updates: Partial<ChatMessage>) => {
    const index = messages.value.findIndex(m => m.id === id)
    if (index !== -1) {
      messages.value[index] = { ...messages.value[index], ...updates }
    }
  }

  const deleteMessage = (id: string) => {
    const index = messages.value.findIndex(m => m.id === id)
    if (index !== -1) {
      messages.value.splice(index, 1)
    }
  }

  const clearMessages = () => {
    messages.value = []
  }

  const updateConfig = (updates: Partial<ChatGenerationConfig>) => {
    config.value = { ...config.value, ...updates }
  }

  const importData = (data: ImportedData) => {
    if (data.messages) {
      clearMessages()
      data.messages.forEach(msg => {
        addMessage(msg)
      })
    }
    if (data.config) {
      updateConfig(data.config)
    }
  }

  // 随机生成消息
  const generateRandomMessages = () => {
    const templates = [
      { sender: MessageSender.OTHER, content: '你好！在吗？' },
      { sender: MessageSender.SELF, content: '在的，有什么事吗？' },
      { sender: MessageSender.OTHER, content: '最近有个想法想和你聊聊' },
      { sender: MessageSender.SELF, content: '好的，你说' },
      { sender: MessageSender.OTHER, content: '我们可以做一个有趣的项目' }
    ]

    clearMessages()
    templates.forEach((tmpl, index) => {
      const timestamp = new Date(Date.now() - (templates.length - index) * 60000).toLocaleString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      })
      addMessage({
        type: MessageType.TEXT,
        sender: tmpl.sender,
        content: tmpl.content,
        timestamp
      })
    })
  }

  return {
    messages,
    config,
    messageCount,
    addMessage,
    updateMessage,
    deleteMessage,
    clearMessages,
    updateConfig,
    importData,
    generateRandomMessages
  }
})
