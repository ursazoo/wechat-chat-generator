<template>
  <div class="ai-chat-input">
    <h3>🤖 AI 智能解析</h3>
    <p class="description">输入自然语言对话，AI自动转换为聊天记录</p>

    <!-- 聊天类型选择 -->
    <div class="form-group">
      <label>对话类型</label>
      <div class="radio-group">
        <label class="radio-option">
          <input type="radio" value="single" v-model="chatType" />
          <span>💬 单聊</span>
        </label>
        <label class="radio-option">
          <input type="radio" value="group" v-model="chatType" />
          <span>👥 群聊</span>
        </label>
      </div>
    </div>

    <!-- 用户信息（可选） -->
    <div class="form-group user-info-section">
      <label>你的信息（可选）</label>
      <div class="user-inputs">
        <div class="input-item">
          <span class="input-label">昵称:</span>
          <input type="text" v-model="selfName" placeholder="我" :disabled="isParsing" />
        </div>
        <div class="input-item">
          <span class="input-label">头像URL:</span>
          <input type="text" v-model="selfAvatar" placeholder="留空使用随机头像" :disabled="isParsing" />
        </div>
      </div>
      <p class="hint-small">在对话描述中提到你的名字时，会自动使用这个信息</p>
    </div>

    <!-- 输入区域 -->
    <div class="form-group">
      <label>
        输入对话描述
        <span class="hint">用自然语言描述对话内容，AI会自动解析</span>
      </label>
      <textarea
        v-model="userInput"
        placeholder="例如：&#10;• 我和张三聊天，他问我你好吗，我回复在的。然后他发了8.88元红包说请喝茶&#10;• 昨天下午3点，李四在群里问有人用过Vue3吗，王五回复正在用，我回复Vue3很好用"
        rows="10"
        class="input-textarea"
        :disabled="isParsing"
      ></textarea>
    </div>

    <!-- 示例模板 -->
    <div class="form-group">
      <label>快速示例</label>
      <div class="example-buttons">
        <button
          v-for="(example, index) in examples"
          :key="index"
          @click="useExample(example)"
          class="btn-example"
          :disabled="isParsing"
        >
          {{ example.label }}
        </button>
      </div>
    </div>

    <!-- 解析按钮 -->
    <button @click="handleAIParse" :disabled="isParsing || !userInput.trim()" class="btn-parse">
      {{ isParsing ? '⏳ 解析中...' : '🤖 AI 解析' }}
    </button>

    <!-- 解析结果 -->
    <div v-if="parseResult" class="parse-result">
      <div class="result-header">
        <h4>✅ 解析成功</h4>
        <div class="result-actions">
          <button @click="applyResult" class="btn-apply">✅ 应用配置</button>
          <button @click="copyResult" class="btn-copy">📋 复制JSON</button>
        </div>
      </div>

      <!-- 配置预览 -->
      <div class="config-preview">
        <div class="preview-item">
          <span class="label">聊天类型:</span>
          <span class="value">{{ parseResult.chatType === 'single' ? '单聊' : '群聊' }}</span>
        </div>
        <div class="preview-item">
          <span class="label">消息数量:</span>
          <span class="value">{{ parseResult.messages?.length || 0 }} 条</span>
        </div>
      </div>

      <!-- JSON预览 -->
      <details class="json-details">
        <summary>查看完整JSON</summary>
        <pre class="json-preview">{{ JSON.stringify(parseResult, null, 2) }}</pre>
      </details>
    </div>

    <!-- 错误提示 -->
    <div v-if="parseError" class="error-message">
      <strong>❌ 解析失败</strong>
      <p>{{ parseError }}</p>
      <button @click="parseError = ''" class="btn-close">关闭</button>
    </div>

    <!-- 使用说明 -->
    <div class="usage-tips">
      <h4>💡 使用提示</h4>
      <ul>
        <li>描述对话时尽量包含：谁说了什么、时间、消息类型</li>
        <li>支持的消息类型：文本、图片、红包、转账、语音等</li>
        <li>AI会自动推断时间戳，也可以指定具体时间</li>
        <li>群聊时请明确说明成员名称</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { parseConversationWithAI, getDefaultConfig } from '@/services/glmApi'
import { ChatGenerationConfig } from '@/types/config'

/**
 * @function AIChatInput
 * @description AI智能输入组件，使用GLM-4.7解析自然语言对话
 */
const emit = defineEmits<{
  apply: [config: ChatGenerationConfig]
}>()

// 状态
const chatType = ref<'single' | 'group'>('single')
const userInput = ref('')
const selfName = ref('')
const selfAvatar = ref('')
const isParsing = ref(false)
const parseResult = ref<Partial<ChatGenerationConfig> | null>(null)
const parseError = ref('')
const copySuccess = ref(false)

// 示例模板
const examples = [
  {
    label: '💬 简单单聊',
    input: '我和张三聊天，他说你好，我回复在的。然后他发了一个8.88元的红包说请喝茶。'
  },
  {
    label: '👥 群聊对话',
    input: '在技术交流群里，李四问有人用过Vue3吗，王五回复正在用，我回复Vue3的Composition API很好用。'
  },
  {
    label: '🧧 红包转账',
    input: '张三给我发了100元转账，说还之前的钱。我收了转账说谢谢。'
  }
]

/**
 * @function useExample
 * @description 使用示例模板
 */
function useExample(example: { label: string; input: string }) {
  userInput.value = example.input
  parseError.value = ''
}

// localStorage 键名
const STORAGE_KEY = 'ai-chat-user-info'

/**
 * @function loadUserInfo
 * @description 从 localStorage 加载用户信息
 */
function loadUserInfo() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const userInfo = JSON.parse(saved)
      if (userInfo.name) selfName.value = userInfo.name
      if (userInfo.avatar) selfAvatar.value = userInfo.avatar
    }
  } catch (error) {
    console.warn('加载用户信息失败:', error)
  }
}

/**
 * @function saveUserInfo
 * @description 保存用户信息到 localStorage
 */
function saveUserInfo() {
  try {
    const userInfo = {
      name: selfName.value,
      avatar: selfAvatar.value
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userInfo))
  } catch (error) {
    console.warn('保存用户信息失败:', error)
  }
}

// 组件挂载时加载用户信息
onMounted(() => {
  loadUserInfo()
})

// 监听用户信息变化并自动保存
watch([selfName, selfAvatar], () => {
  saveUserInfo()
})

/**
 * @function handleAIParse
 * @description 处理AI解析
 */
async function handleAIParse() {
  if (!userInput.value.trim()) {
    parseError.value = '请输入对话内容'
    return
  }

  isParsing.value = true
  parseError.value = ''
  parseResult.value = null

  try {
    const result = await parseConversationWithAI(
      userInput.value,
      chatType.value,
      selfName.value || undefined,
      selfAvatar.value || undefined
    )

    // 合并默认配置
    const defaultConfig = getDefaultConfig()
    const mergedConfig: ChatGenerationConfig = {
      ...defaultConfig,
      ...result,
      chatType: result.chatType || chatType.value,
      title: result.title || (chatType.value === 'single' ? 'AI生成的单聊' : 'AI生成的群聊')
    }

    parseResult.value = mergedConfig
  } catch (error) {
    parseError.value = (error as Error).message || '解析失败，请重试'
  } finally {
    isParsing.value = false
  }
}

/**
 * @function applyResult
 * @description 应用解析结果
 */
function applyResult() {
  if (parseResult.value) {
    emit('apply', parseResult.value as ChatGenerationConfig)
  }
}

/**
 * @function copyResult
 * @description 复制JSON到剪贴板
 */
async function copyResult() {
  if (!parseResult.value) return

  try {
    await navigator.clipboard.writeText(JSON.stringify(parseResult.value, null, 2))
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (error) {
    parseError.value = '复制失败，请手动复制'
  }
}
</script>

<style scoped>
.ai-chat-input {
  padding: 24px;
  max-width: 700px;
  overflow-y: auto;
  height: 100%;
}

.ai-chat-input h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
}

.description {
  margin: 0 0 20px 0;
  color: #666;
  font-size: 14px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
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

.radio-group {
  display: flex;
  gap: 16px;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 10px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  transition: all 0.3s;
}

.radio-option:has(input:checked) {
  border-color: #1890ff;
  background: #f0f7ff;
}

.radio-option input {
  margin: 0;
}

.input-textarea {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
  min-height: 150px;
  box-sizing: border-box;
}

.input-textarea:focus {
  outline: none;
  border-color: #1890ff;
}

.input-textarea:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
}

.example-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.btn-example {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
}

.btn-example:hover:not(:disabled) {
  border-color: #1890ff;
  color: #1890ff;
}

.btn-example:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-parse {
  width: 100%;
  padding: 14px 24px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-parse:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-parse:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.parse-result {
  margin-top: 24px;
  padding: 20px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 8px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.result-header h4 {
  margin: 0;
  color: #52c41a;
}

.result-actions {
  display: flex;
  gap: 8px;
}

.btn-apply,
.btn-copy {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.btn-apply {
  background: #52c41a;
  color: white;
}

.btn-copy {
  background: #1890ff;
  color: white;
}

.config-preview {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
}

.preview-item {
  display: flex;
  gap: 6px;
  font-size: 14px;
}

.preview-item .label {
  color: #666;
}

.preview-item .value {
  color: #333;
  font-weight: 500;
}

.json-details {
  margin-top: 12px;
}

.json-details summary {
  cursor: pointer;
  color: #1890ff;
  font-size: 14px;
  user-select: none;
}

.json-details summary:hover {
  text-decoration: underline;
}

.json-preview {
  margin-top: 12px;
  padding: 12px;
  background: white;
  border-radius: 6px;
  font-size: 12px;
  overflow-x: auto;
  max-height: 300px;
  overflow-y: auto;
}

.error-message {
  margin-top: 20px;
  padding: 16px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 8px;
  color: #ff4d4f;
}

.error-message strong {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
}

.error-message p {
  margin: 0 0 12px 0;
  font-size: 13px;
}

.btn-close {
  padding: 6px 16px;
  border: 1px solid #ffccc7;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.usage-tips {
  margin-top: 24px;
  padding: 16px;
  background: #f0f7ff;
  border-radius: 8px;
}

.usage-tips h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #1890ff;
}

.usage-tips ul {
  margin: 0;
  padding-left: 20px;
}

.usage-tips li {
  margin-bottom: 6px;
  font-size: 13px;
  color: #666;
  line-height: 1.6;
}

.usage-tips li:last-child {
  margin-bottom: 0;
}
</style>
