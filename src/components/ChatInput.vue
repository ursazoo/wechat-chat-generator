<template>
  <div class="chat-input">
    <h3>快速输入对话</h3>

    <div class="input-mode-tabs">
      <button :class="{ active: inputMode === 'simple' }" @click="inputMode = 'simple'">
        简单格式
      </button>
      <button :class="{ active: inputMode === 'detailed' }" @click="inputMode = 'detailed'">
        详细格式
      </button>
    </div>

    <!-- 简单格式输入 -->
    <div v-if="inputMode === 'simple'" class="simple-input">
      <div class="form-group">
        <label>对话类型</label>
        <select v-model="chatType" @change="handleConvert">
          <option value="single">单聊</option>
          <option value="group">群聊</option>
        </select>
      </div>

      <div class="form-group">
        <label>
          输入对话内容（每行一条消息）
          <span class="hint">格式：发送者: 内容 或 [时间] 发送者: 内容</span>
        </label>
        <textarea
          v-model="rawInput"
          rows="15"
          placeholder="张三: 你好&#10;我: 在的，有什么事吗？&#10;[14:35] 张三: 帮我个忙&#10;我: 好的，你说"
          class="input-textarea"
          @input="handleConvert"
        ></textarea>
      </div>

      <div class="form-group" v-if="chatType === 'single'">
        <label>自己名称</label>
        <input v-model="selfName" type="text" placeholder="我" @input="handleConvert">
      </div>
    </div>

    <!-- 详细格式输入 -->
    <div v-else class="detailed-input">
      <div class="form-group">
        <label>
          每行一条消息，支持以下字段（用 | 分隔）：
          <span class="hint">时间|发送者|消息类型|内容|额外参数</span>
        </label>
        <div class="format-examples">
          <div class="example-item">
            <strong>示例：</strong>
          </div>
          <div class="example-item">14:30|张三|text|你好</div>
          <div class="example-item">14:31|我|quote|好的|quoteContent:你好|quoteSender:张三</div>
          <div class="example-item">14:32|张三|red_packet|恭喜发财|amount:8.88|remark:恭喜发财</div>
          <div class="example-item">14:33|我|transfer|100元|amount:100.00</div>
        </div>
      </div>

      <div class="form-group">
        <label>输入对话内容</label>
        <textarea
          v-model="detailedInput"
          rows="15"
          placeholder="14:30|张三|text|你好&#10;14:31|我|text|在的&#10;14:32|张三|red_packet|恭喜发财|amount:8.88|remark:恭喜发财"
          class="input-textarea"
          @input="handleDetailedConvert"
        ></textarea>
      </div>
    </div>

    <!-- 转换结果 -->
    <div class="convert-result">
      <div class="result-header">
        <h4>JSON 预览</h4>
        <div class="result-actions">
          <button @click="copyToClipboard" class="btn-copy" :disabled="!jsonOutput">
            📋 复制 JSON
          </button>
          <button @click="applyConfig" class="btn-apply" :disabled="!jsonOutput">
            ✅ 应用配置
          </button>
        </div>
      </div>
      <div class="form-group">
        <textarea
          v-model="jsonOutput"
          rows="20"
          readonly
          class="output-textarea"
        ></textarea>
      </div>
      <div v-if="copySuccess" class="success-message">✓ 已复制到剪贴板</div>
      <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MessageType, MessageSender } from '@/types'
import { ChatGenerationConfig } from '@/types/config'
import { generateAvatarUrl } from '@/utils/avatarGenerator'

const emit = defineEmits<{
  apply: [config: ChatGenerationConfig]
}>()

const inputMode = ref<'simple' | 'detailed'>('simple')
const chatType = ref<'single' | 'group'>('single')
const selfName = ref('我')
const rawInput = ref('')
const detailedInput = ref('')
const jsonOutput = ref('')
const copySuccess = ref(false)
const errorMessage = ref('')

// 时间正则：匹配 [HH:mm] 或 [HH:mm:ss]
const timeRegex = /^\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*/

// 简单格式转 JSON
const handleConvert = () => {
  try {
    errorMessage.value = ''
    const lines = rawInput.value.split('\n').filter(line => line.trim())
    const messages: any[] = []

    // 用于收集所有出现过的发送者名字
    const senderNames = new Set<string>()

    lines.forEach(line => {
      const trimmed = line.trim()
      if (!trimmed) return

      let time = ''
      let remaining = trimmed

      // 提取时间
      const timeMatch = trimmed.match(timeRegex)
      if (timeMatch) {
        const [, hour, minute, second] = timeMatch
        time = `${hour}:${minute}${second ? ':' + second : ''}`
        remaining = trimmed.substring(timeMatch[0].length)
      }

      // 分离发送者和内容
      const colonIndex = remaining.indexOf(':')
      if (colonIndex === -1) {
        // 没有冒号，整行作为内容（默认为"我"发送）
        messages.push({
          type: MessageType.TEXT,
          senderId: 'user_self',
          content: trimmed,
          ...(time && { rawTimestamp: `2025-01-15 ${time}:00` })
        })
        senderNames.add(selfName.value)
        return
      }

      const sender = remaining.substring(0, colonIndex).trim()
      const content = remaining.substring(colonIndex + 1).trim()

      // 收集发送者名字
      senderNames.add(sender)

      // 构建消息对象
      messages.push({
        type: MessageType.TEXT,
        senderId: sender === selfName.value ? 'user_self' : `user_${sender}`,
        content,
        ...(time && { rawTimestamp: `2025-01-15 ${time}:00` })
      })
    })

    // 自动创建 members 数组
    const memberList = Array.from(senderNames).map((name, index) => {
      const isSelf = name === selfName.value
      return {
        id: isSelf ? 'user_self' : `user_${name}`,
        name,
        avatar: `/avatars/avatar-${(index % 29) + 1}.jpg`
      }
    })

    // 如果没有人物，添加默认的"我"和"对方"
    if (memberList.length === 0) {
      memberList.push(
        { id: 'user_self', name: selfName.value, avatar: '/avatars/avatar-1.jpg' },
        { id: 'user_other', name: '对方', avatar: '/avatars/avatar-2.jpg' }
      )
    }

    // 判断是单聊还是群聊（根据成员数量）
    const actualChatType = memberList.length === 2 ? 'single' : 'group'

    const config: ChatGenerationConfig = {
      title: actualChatType === 'single' ? memberList.find(m => m.id !== 'user_self')?.name || '单聊对话' : '群聊对话',
      backgroundColor: '#ededed',
      showPhoneFrame: true,
      darkMode: false,
      members: memberList,
      currentUserId: 'user_self',
      groupMemberCount: actualChatType === 'group' && memberList.length > 2 ? memberList.length + Math.floor(Math.random() * 50) : undefined,
      messages,
      autoTimestamp: true,
      timeInterval: 1
    }

    jsonOutput.value = JSON.stringify(config, null, 2)
  } catch (e) {
    errorMessage.value = '转换失败: ' + (e as Error).message
  }
}

// 详细格式转 JSON
const handleDetailedConvert = () => {
  try {
    errorMessage.value = ''
    const lines = detailedInput.value.split('\n').filter(line => line.trim())
    const messages: any[] = []

    // 用于收集所有出现过的发送者名字
    const senderNames = new Set<string>()

    lines.forEach(line => {
      const parts = line.split('|').map(p => p.trim())
      if (parts.length < 3) return

      const [time, sender, type, content, ...extraParams] = parts

      // 收集发送者名字
      senderNames.add(sender)

      // 解析额外参数
      const params: Record<string, any> = {}
      extraParams.forEach(param => {
        const [key, value] = param.split(':').map(p => p.trim())
        if (key && value) {
          // 转换参数名
          const paramKey: Record<string, string> = {
            'amount': 'redPacketAmount',
            'remark': 'redPacketRemark',
            'quoteContent': 'quoteContent',
            'quoteSender': 'quoteSenderName',
            'duration': 'voiceDuration'
          }
          const finalKey = paramKey[key] || key
          params[finalKey] = value
        }
      })

      // 映射消息类型
      const typeMap: Record<string, MessageType> = {
        'text': MessageType.TEXT,
        'image': MessageType.IMAGE,
        'voice': MessageType.VOICE,
        'red_packet': MessageType.RED_PACKET,
        'transfer': MessageType.TRANSFER,
        'quote': MessageType.QUOTE
      }

      // 构建消息对象
      messages.push({
        type: typeMap[type.toLowerCase()] || MessageType.TEXT,
        senderId: sender === selfName.value ? 'user_self' : `user_${sender}`,
        content,
        rawTimestamp: time ? `2025-01-15 ${time}` : undefined,
        ...params
      })
    })

    // 自动创建 members 数组
    const memberList = Array.from(senderNames).map((name, index) => {
      const isSelf = name === selfName.value
      return {
        id: isSelf ? 'user_self' : `user_${name}`,
        name,
        avatar: `/avatars/avatar-${(index % 29) + 1}.jpg`
      }
    })

    // 如果没有人物，添加默认的"我"和"对方"
    if (memberList.length === 0) {
      memberList.push(
        { id: 'user_self', name: selfName.value, avatar: '/avatars/avatar-1.jpg' },
        { id: 'user_other', name: '对方', avatar: '/avatars/avatar-2.jpg' }
      )
    }

    // 判断是单聊还是群聊（根据成员数量）
    const actualChatType = memberList.length === 2 ? 'single' : 'group'

    const config: ChatGenerationConfig = {
      title: actualChatType === 'single' ? memberList.find(m => m.id !== 'user_self')?.name || '单聊对话' : '群聊对话',
      backgroundColor: '#ededed',
      showPhoneFrame: true,
      darkMode: false,
      members: memberList,
      currentUserId: 'user_self',
      groupMemberCount: actualChatType === 'group' && memberList.length > 2 ? memberList.length + Math.floor(Math.random() * 50) : undefined,
      messages,
      autoTimestamp: false
    }

    jsonOutput.value = JSON.stringify(config, null, 2)
  } catch (e) {
    errorMessage.value = '转换失败: ' + (e as Error).message
  }
}

// 复制到剪贴板
const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(jsonOutput.value)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (e) {
    errorMessage.value = '复制失败，请手动复制'
  }
}

// 应用配置
const applyConfig = () => {
  try {
    const config = JSON.parse(jsonOutput.value) as ChatGenerationConfig
    emit('apply', config)
  } catch (e) {
    errorMessage.value = '配置格式错误'
  }
}
</script>

<style scoped>
.chat-input {
  padding: 20px;
  max-width: 700px;
  overflow-y: auto;
  height: 100%;
}

.chat-input h3 {
  margin: 0 0 20px 0;
}

.input-mode-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.input-mode-tabs button {
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  background: #f5f5f5;
  cursor: pointer;
  border-radius: 4px;
}

.input-mode-tabs button.active {
  background: #1890ff;
  color: white;
  border-color: #1890ff;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.hint {
  font-size: 12px;
  color: #999;
  font-weight: normal;
  margin-left: 8px;
}

.form-group input[type="text"],
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-group textarea {
  resize: vertical;
  font-family: 'Courier New', monospace;
}

.input-textarea {
  min-height: 300px;
}

.output-textarea {
  min-height: 400px;
  background: #f5f5f5;
}

.format-examples {
  background: #f9f9f9;
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 10px;
}

.example-item {
  font-size: 12px;
  color: #666;
  margin: 4px 0;
  font-family: 'Courier New', monospace;
}

.convert-result {
  margin-top: 20px;
  padding: 15px;
  background: #f9f9f9;
  border-radius: 8px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.result-header h4 {
  margin: 0;
}

.result-actions {
  display: flex;
  gap: 8px;
}

.btn-copy,
.btn-apply {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}

.btn-copy {
  background: #52c41a;
  color: white;
}

.btn-copy:disabled {
  background: #d9d9d9;
  cursor: not-allowed;
}

.btn-apply {
  background: #1890ff;
  color: white;
}

.btn-apply:disabled {
  background: #d9d9d9;
  cursor: not-allowed;
}

.success-message {
  margin-top: 10px;
  padding: 8px 12px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  color: #52c41a;
  font-size: 13px;
}

.error-message {
  margin-top: 10px;
  padding: 8px 12px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  color: #ff4d4f;
  font-size: 13px;
}
</style>
