<template>
  <div class="config-editor">
    <h3>聊天配置</h3>

    <!-- 配置类型选择 -->
    <div class="config-type-tabs">
      <button
        :class="{ active: configMode === 'form' }"
        @click="configMode = 'form'"
      >
        表单编辑
      </button>
      <button
        :class="{ active: configMode === 'json' }"
        @click="configMode = 'json'"
      >
        JSON 编辑
      </button>
    </div>

    <!-- 表单编辑模式 -->
    <div v-if="configMode === 'form'" class="form-config">
      <!-- 基础配置 -->
      <div class="config-section">
        <h4>基础设置</h4>
        <div class="form-group">
          <label>聊天类型</label>
          <select v-model="localConfig.chatType">
            <option value="single">单聊</option>
            <option value="group">群聊</option>
          </select>
        </div>
        <div class="form-group">
          <label>标题</label>
          <input v-model="localConfig.title" type="text" placeholder="聊天标题">
        </div>
        <div class="form-group">
          <label>背景颜色</label>
          <input v-model="localConfig.backgroundColor" type="color">
        </div>
        <div class="form-group">
          <label>
            <input v-model="localConfig.showPhoneFrame" type="checkbox">
            显示手机外框
          </label>
        </div>
        <div class="form-group" v-if="localConfig.chatType === 'group'">
          <label>
            <input v-model="localConfig.showChatName" type="checkbox">
            显示群成员昵称
          </label>
        </div>
        <div class="form-group">
          <label>
            <input v-model="localConfig.darkMode" type="checkbox">
            深色模式
          </label>
        </div>
      </div>

      <!-- 单聊配置 -->
      <div v-if="localConfig.chatType === 'single'" class="config-section">
        <h4>单聊设置</h4>
        <div class="form-group">
          <label>自己的昵称</label>
          <input v-model="localConfig.self.name" type="text">
        </div>
        <div class="form-group">
          <label>自己的头像</label>
          <input v-model="localConfig.self.avatar" type="text" placeholder="头像URL">
        </div>
        <div class="form-group">
          <label>对方昵称</label>
          <input v-model="localConfig.other.name" type="text">
        </div>
        <div class="form-group">
          <label>对方头像</label>
          <input v-model="localConfig.other.avatar" type="text" placeholder="头像URL">
        </div>
      </div>

      <!-- 群聊配置 -->
      <div v-if="localConfig.chatType === 'group'" class="config-section">
        <h4>群聊设置</h4>
        <div class="form-group">
          <label>群名称</label>
          <input v-model="localConfig.groupName" type="text">
        </div>
        <div class="form-group">
          <label>群成员（每行一个：昵称,头像URL）</label>
          <textarea
            v-model="groupMembersText"
            rows="5"
            placeholder="张三,https://avatar1.url&#10;李四,https://avatar2.url&#10;我,https://myavatar.url"
          ></textarea>
        </div>
      </div>

      <!-- 消息配置 -->
      <div class="config-section">
        <h4>消息列表</h4>
        <div class="message-list">
          <div v-for="(msg, index) in localConfig.messages" :key="index" class="message-item">
            <div class="message-header">
              <span class="message-index">#{{ index + 1 }}</span>
              <button @click="removeMessage(index)" class="btn-remove">删除</button>
            </div>
            <div class="message-fields">
              <div class="form-group">
                <label>消息类型</label>
                <select v-model="msg.type">
                  <option value="text">文本</option>
                  <option value="quote">引用消息</option>
                  <option value="image">图片</option>
                  <option value="voice">语音</option>
                  <option value="red_packet">红包</option>
                  <option value="transfer">转账</option>
                  <option value="av_invite">音视频</option>
                  <option value="business_card">名片</option>
                  <option value="timestamp">时间戳</option>
                  <option value="revoke">撤回</option>
                  <option value="system">系统消息</option>
                </select>
              </div>
              <div class="form-group">
                <label>发送者</label>
                <select v-model="msg.sender" v-if="localConfig.chatType === 'single'">
                  <option value="self">自己</option>
                  <option value="other">对方</option>
                </select>
                <select v-model="msg.senderName" v-else>
                  <option v-for="member in groupMemberList" :key="member.name" :value="member.name">
                    {{ member.name }}
                  </option>
                </select>
              </div>
              <div class="form-group">
                <label>内容</label>
                <textarea v-model="msg.content" rows="2" placeholder="消息内容"></textarea>
              </div>
              <!-- 时间戳配置 -->
              <div class="form-group">
                <label>原始时间戳</label>
                <input v-model="msg.rawTimestamp" type="text" placeholder="YYYY-MM-DD HH:mm:ss 或时间戳">
              </div>
              <!-- 消息类型特定字段 -->
              <!-- 引用消息字段 -->
              <div v-if="msg.type === 'quote'" class="form-group" style="grid-column: 1 / -1;">
                <label>引用的消息ID</label>
                <input v-model="msg.quoteMessageId" type="text" placeholder="被引用消息的ID">
              </div>
              <div v-if="msg.type === 'quote'" class="form-group" style="grid-column: 1 / -1;">
                <label>引用内容</label>
                <input v-model="msg.quoteContent" type="text" placeholder="被引用的消息内容">
              </div>
              <div v-if="msg.type === 'quote'" class="form-group" style="grid-column: 1 / -1;">
                <label>引用发送者昵称</label>
                <input v-model="msg.quoteSenderName" type="text" placeholder="被引用消息的发送者昵称">
              </div>
              <div v-if="msg.type === 'red_packet'" class="form-group">
                <label>红包状态</label>
                <select v-model="msg.redPacketStatus">
                  <option value="pending">未领取</option>
                  <option value="received">已领取</option>
                  <option value="expired">已过期</option>
                </select>
              </div>
              <div v-if="msg.type === 'red_packet'" class="form-group">
                <label>红包备注</label>
                <input v-model="msg.redPacketRemark" type="text" placeholder="恭喜发财">
              </div>
              <div v-if="msg.type === 'transfer'" class="form-group">
                <label>转账金额</label>
                <input v-model="msg.transferAmount" type="text" placeholder="100.00">
              </div>
              <div v-if="msg.type === 'transfer'" class="form-group">
                <label>是否已接收</label>
                <select v-model="msg.transferReceived">
                  <option :value="true">已接收</option>
                  <option :value="false">未接收</option>
                </select>
              </div>
              <div v-if="msg.type === 'voice'" class="form-group">
                <label>语音时长（秒）</label>
                <input v-model.number="msg.voiceDuration" type="number" min="1" max="60">
              </div>
              <div v-if="msg.type === 'image'" class="form-group">
                <label>图片URL</label>
                <input v-model="msg.content" type="text" placeholder="图片URL">
              </div>
            </div>
          </div>
        </div>
        <button @click="addMessage" class="btn-add">+ 添加消息</button>
      </div>

      <!-- 生成配置 -->
      <div class="config-section">
        <h4>生成设置</h4>
        <div class="form-group">
          <label>
            <input v-model="localConfig.autoTimestamp" type="checkbox">
            自动生成时间戳
          </label>
        </div>
        <div class="form-group">
          <label>时间间隔（分钟）</label>
          <input v-model.number="localConfig.timeInterval" type="number" min="0" max="60">
        </div>
        <div class="form-group">
          <label>状态栏时间（格式：HH:mm，留空使用当前时间）</label>
          <input v-model="localConfig.statusBarTime" type="text" placeholder="11:03" pattern="[0-9]{1,2}:[0-9]{2}">
          <span class="hint">例如：11:03 或 09:15</span>
        </div>
      </div>

      <button @click="generateChat" class="btn-generate">生成聊天记录</button>
      <button @click="loadExample" class="btn-example">加载示例</button>
    </div>

    <!-- JSON 编辑模式 -->
    <div v-else class="json-config">
      <div class="form-group">
        <label>粘贴 JSON 配置：</label>
        <textarea
          v-model="jsonConfig"
          rows="20"
          placeholder='粘贴 JSON 配置...'
          class="json-textarea"
        ></textarea>
      </div>
      <div class="json-actions">
        <button @click="formatJson" class="btn-format">格式化 JSON</button>
        <button @click="validateAndGenerate" class="btn-generate">验证并生成</button>
        <button @click="loadExampleJson" class="btn-example">加载示例</button>
      </div>
      <div v-if="jsonError" class="json-error">{{ jsonError }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ChatGenerationConfig, EXAMPLE_SINGLE_CHAT, EXAMPLE_GROUP_CHAT } from '@/types/config'
import { MessageType } from '@/types'
import { generateAvatarUrl } from '@/utils/avatarGenerator'

const emit = defineEmits<{
  generate: [config: ChatGenerationConfig]
}>()

const configMode = ref<'form' | 'json'>('form')
const jsonConfig = ref('')
const jsonError = ref('')

// 默认配置
const localConfig = ref<ChatGenerationConfig>({
  chatType: 'single',
  title: '',
  backgroundColor: '#ededed',
  showPhoneFrame: true,
  darkMode: false,
  showChatName: false,
  self: {
    name: '我',
    avatar: generateAvatarUrl('self'),
    role: 'own'
  },
  other: {
    name: '对方',
    avatar: generateAvatarUrl('other'),
    role: 'other'
  },
  groupName: '',
  groupMembers: [],
  messages: [],
  autoTimestamp: true,
  timeInterval: 1,
  statusBarTime: ''
})

// 群成员文本（用于 textarea 编辑）
const groupMembersText = computed({
  get: () => {
    return localConfig.value.groupMembers?.map(m => `${m.name},${m.avatar}`).join('\n') || ''
  },
  set: (value: string) => {
    localConfig.value.groupMembers = value
      .split('\n')
      .filter(line => line.trim())
      .map(line => {
        const [name, avatar] = line.split(',')
        return {
          name: name?.trim() || '',
          avatar: avatar?.trim() || generateAvatarUrl(name || 'default')
        }
      })
  }
})

// 群成员列表（用于下拉选择）
const groupMemberList = computed(() => {
  return localConfig.value.groupMembers || []
})

// 添加消息
const addMessage = () => {
  const defaultMsg = {
    type: MessageType.TEXT,
    sender: 'other' as const,
    senderName: groupMemberList.value[0]?.name || '',
    content: ''
  }
  localConfig.value.messages.push(defaultMsg)
}

// 删除消息
const removeMessage = (index: number) => {
  localConfig.value.messages.splice(index, 1)
}

// 生成聊天记录
const generateChat = () => {
  emit('generate', localConfig.value)
}

// 加载示例
const loadExample = () => {
  const example = localConfig.value.chatType === 'single'
    ? EXAMPLE_SINGLE_CHAT
    : EXAMPLE_GROUP_CHAT
  localConfig.value = JSON.parse(JSON.stringify(example))
}

// JSON 相关方法
const formatJson = () => {
  try {
    const parsed = JSON.parse(jsonConfig.value)
    jsonConfig.value = JSON.stringify(parsed, null, 2)
    jsonError.value = ''
  } catch (e) {
    jsonError.value = 'JSON 格式错误: ' + (e as Error).message
  }
}

const validateAndGenerate = () => {
  try {
    const config = JSON.parse(jsonConfig.value)
    emit('generate', config)
    jsonError.value = ''
  } catch (e) {
    jsonError.value = 'JSON 格式错误: ' + (e as Error).message
  }
}

const loadExampleJson = () => {
  const example = localConfig.value.chatType === 'single'
    ? EXAMPLE_SINGLE_CHAT
    : EXAMPLE_GROUP_CHAT
  jsonConfig.value = JSON.stringify(example, null, 2)
}

// 监听 chatType 变化，自动切换示例
watch(() => localConfig.value.chatType, () => {
  loadExample()
  loadExampleJson()
})
</script>

<style scoped>
.config-editor {
  padding: 20px;
  max-width: 600px;
  overflow-y: auto;
  height: 100%;
}

.config-editor h3 {
  margin: 0 0 20px 0;
}

.config-type-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.config-type-tabs button {
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  background: #f5f5f5;
  cursor: pointer;
  border-radius: 4px;
}

.config-type-tabs button.active {
  background: #1890ff;
  color: white;
  border-color: #1890ff;
}

.config-section {
  margin-bottom: 20px;
  padding: 15px;
  background: #f9f9f9;
  border-radius: 8px;
}

.config-section h4 {
  margin: 0 0 15px 0;
  font-size: 16px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
  color: #666;
}

.form-group input[type="text"],
.form-group input[type="number"],
.form-group input[type="color"],
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group input[type="checkbox"] {
  margin-right: 8px;
}

.form-group textarea {
  resize: vertical;
  min-height: 60px;
}

.message-list {
  max-height: 400px;
  overflow-y: auto;
}

.message-item {
  background: white;
  padding: 12px;
  margin-bottom: 10px;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.message-index {
  font-weight: bold;
  color: #1890ff;
}

.btn-remove {
  padding: 4px 12px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.message-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.message-fields .form-group textarea {
  grid-column: 1 / -1;
}

.btn-add,
.btn-generate,
.btn-example,
.btn-format {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  margin-right: 10px;
}

.btn-add {
  background: #52c41a;
  color: white;
}

.btn-generate {
  background: #1890ff;
  color: white;
}

.btn-example {
  background: #faad14;
  color: white;
}

.btn-format {
  background: #722ed1;
  color: white;
}

.json-textarea {
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.json-actions {
  margin-top: 10px;
}

.json-error {
  margin-top: 10px;
  padding: 10px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  color: #ff4d4f;
}
</style>
