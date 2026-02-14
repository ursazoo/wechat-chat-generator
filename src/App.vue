<template>
  <div class="app">
    <div class="editor-panel">
      <!-- 编辑模式切换 -->
      <div class="editor-mode-tabs">
        <button :class="{ active: editorMode === 'config' }" @click="editorMode = 'config'">
          ⚙️ 配置编辑
        </button>
        <button :class="{ active: editorMode === 'input' }" @click="editorMode = 'input'">
          ⚡ 快速输入
        </button>
        <button :class="{ active: editorMode === 'ai' }" @click="editorMode = 'ai'">
          🤖 AI 解析
        </button>
        <button :class="{ active: editorMode === 'batch' }" @click="editorMode = 'batch'">
          📦 批量生成
        </button>
        <button :class="{ active: editorMode === 'characters' }" @click="editorMode = 'characters'">
          👥 人物管理
        </button>
      </div>

      <!-- 配置编辑器 -->
      <ConfigEditor v-if="editorMode === 'config'" @generate="handleGenerateConfig" />

      <!-- 快速输入 -->
      <ChatInput v-else-if="editorMode === 'input'" @apply="handleGenerateConfig" />

      <!-- AI智能解析 -->
      <AIChatInput v-else-if="editorMode === 'ai'" @apply="handleGenerateConfig" />

      <!-- 批量生成 -->
      <BatchGenerator
        v-else-if="editorMode === 'batch'"
        @complete="handleBatchComplete"
        @export="handleBatchExport"
      />

      <!-- 人物管理 -->
      <CharacterManager v-else-if="editorMode === 'characters'" />
    </div>
    <div class="preview-panel">
      <ChatPreview
        v-if="generatedMessages.length > 0"
        :messages="generatedMessages"
        :config="currentConfig"
      />
      <div v-else class="empty-state">
        <div class="empty-icon">💬</div>
        <h3>还没有生成聊天记录</h3>
        <p>在左侧选择编辑模式，配置或输入聊天内容</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ConfigEditor from './components/ConfigEditor.vue'
import ChatInput from './components/ChatInput.vue'
import AIChatInput from './components/AIChatInput.vue'
import BatchGenerator from './components/BatchGenerator.vue'
import CharacterManager from './components/CharacterManager.vue'
import ChatPreview from './components/ChatPreview.vue'
import { ChatMessage, ChatGenerationConfig } from './types'
import { generateChatFromConfig } from './utils/configParser'

const editorMode = ref<'config' | 'input' | 'ai' | 'batch' | 'characters'>('config')

const generatedMessages = ref<ChatMessage[]>([])
const currentConfig = ref<ChatGenerationConfig>({
  members: [],
  currentUserId: '',
  messages: []
})

// 处理配置生成
const handleGenerateConfig = (config: ChatGenerationConfig) => {
  try {
    // 验证必要字段
    if (!config.members || config.members.length < 2) {
      throw new Error('至少需要2个成员')
    }
    if (!config.messages || config.messages.length === 0) {
      throw new Error('消息列表不能为空')
    }
    if (!config.currentUserId) {
      throw new Error('必须指定 currentUserId（当前用户ID）')
    }

    // 验证 currentUserId 在 members 中
    const currentUser = config.members.find(m => m.id === config.currentUserId)
    if (!currentUser) {
      throw new Error(`currentUserId "${config.currentUserId}" 不在成员列表中`)
    }

    // 验证消息的 senderId
    config.messages.forEach((msg, index) => {
      if (msg.senderId !== '0') {
        const member = config.members.find(m => m.id === msg.senderId)
        if (!member) {
          throw new Error(`消息 #${index + 1} 的 senderId "${msg.senderId}" 不存在`)
        }
      }
    })

    const result = generateChatFromConfig(config)

    // 验证生成的消息
    if (!result.messages || result.messages.length === 0) {
      throw new Error('生成消息失败，可能是配置格式不正确')
    }

    generatedMessages.value = result.messages
    currentConfig.value = config
  } catch (error) {
    console.error('生成聊天记录失败:', error)
    const errorMsg = error as Error
    let message = '生成聊天记录失败'

    if (errorMsg.message.includes('至少需要2个成员')) {
      message = '生成失败：至少需要2个成员（2人为单聊，3人+为群聊）'
    } else if (errorMsg.message.includes('消息列表不能为空')) {
      message = '生成失败：消息列表不能为空，请至少添加一条消息'
    } else if (errorMsg.message.includes('必须指定 currentUserId')) {
      message = '生成失败：必须指定 currentUserId（标识"我"是谁）'
    } else if (errorMsg.message.includes('不在成员列表中')) {
      message = `生成失败：${errorMsg.message}`
    } else if (errorMsg.message.includes('senderId')) {
      message = `生成失败：${errorMsg.message}`
    } else {
      message = `生成失败：${errorMsg.message}`
    }

    alert(message)
    throw error
  }
}

// 处理批量生成完成
const handleBatchComplete = (configs: ChatGenerationConfig[]) => {
  // 批量处理完成后，预览第一个成功的配置
  if (configs.length > 0) {
    const firstConfig = configs[0]
    try {
      const result = generateChatFromConfig(firstConfig)
      if (result.messages && result.messages.length > 0) {
        generatedMessages.value = result.messages
        currentConfig.value = firstConfig
      }
    } catch (error) {
      console.error('预览批量生成的第一个配置失败:', error)
    }
  }
}

// 处理批量导出
const handleBatchExport = async (config: ChatGenerationConfig, messages: any[]) => {
  try {
    // 生成预览
    generatedMessages.value = messages
    currentConfig.value = config

    // 等待渲染完成
    await new Promise(resolve => setTimeout(resolve, 500))

    // 触发导出（通过 ChatPreview 组件的导出功能）
    const chatBody = document.querySelector('.chat-body') as HTMLElement
    const chatBodySimple = document.querySelector('.chat-body-simple') as HTMLElement
    const scrollContainer = config.showPhoneFrame ? chatBody : chatBodySimple

    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    // 触发 ChatPreview 的 exportImage 方法
    // 由于这是一个自定义事件，需要在 ChatPreview 中监听
    window.dispatchEvent(new CustomEvent('export-chat-image', {
      detail: { config, messages }
    }))

  } catch (error) {
    console.error('批量导出失败:', error)
    alert('导出失败：' + (error as Error).message)
  }
}
</script>

<style scoped>
.app {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.editor-panel {
  width: 500px;
  border-right: 1px solid #e0e0e0;
  background: #f9f9f9;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.editor-mode-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid #e0e0e0;
  background: white;
  flex-shrink: 0;
}

.editor-mode-tabs button {
  flex: 1;
  padding: 12px 16px;
  border: none;
  background: white;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.3s;
  border-bottom: 2px solid transparent;
}

.editor-mode-tabs button:hover {
  background: #f5f5f5;
}

.editor-mode-tabs button.active {
  color: #1890ff;
  border-bottom-color: #1890ff;
  background: #f0f7ff;
}

.editor-panel > *:not(.editor-mode-tabs) {
  flex: 1;
  overflow-y: auto;
}

.preview-panel {
  flex: 1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow-y: auto;
}

.empty-state {
  text-align: center;
  color: white;
  padding: 40px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state h3 {
  margin: 0 0 10px 0;
  font-size: 24px;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
  opacity: 0.8;
}
</style>

<style>
/* 全局样式 */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    'Microsoft YaHei', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}
</style>
