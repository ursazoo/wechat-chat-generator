<template>
  <div class="chat-preview">
    <!-- 手机外框 -->
    <div v-if="config.showPhoneFrame" class="preview-container">
      <div class="phone-scale" ref="phoneScaleRef">
        <div class="phone" :class="{ dark: config.darkMode }">
          <!-- iPhone状态栏 -->
          <IphoneStatusBar
            :hasDynamicIsland="config.hasDynamicIsland"
            :time="config.statusBarTime"
            :signalBars="config.signalBars"
            :wifiSignal="config.wifiSignal || 3"
            :networkType="config.networkType"
            :batteryLevel="config.batteryLevel"
            :isCharging="config.isCharging"
            :carrier="config.carrier"
            :darkMode="config.darkMode"
          />

          <!-- 聊天标题栏 -->
          <div class="chat-header">
            <div class="chat-header-left">
              <div class="btn-back"></div>
            </div>
            <div class="chat-header-center">
              <template v-if="isSingleChat">
                {{ getOtherMemberName() }}
              </template>
              <template v-else>
                {{ getGroupDisplayTitle() }}
              </template>
            </div>
            <div class="chat-header-right">
              <div class="btn-more"></div>
            </div>
          </div>

          <!-- 聊天内容区 -->
          <div class="chat-body" ref="chatBodyRef">
            <div class="chat-content">
              <ChatBubble
                v-for="message in messages"
                :key="message.id"
                :message="message"
                :show-chat-name="showChatName"
                :is-group="isGroupChat"
                :members="config.members"
                :current-user-id="config.currentUserId"
              />
            </div>
          </div>

          <!-- 底部输入栏 -->
          <div class="chat-footer">
            <div class="footer-inputs">
              <div class="input-voice"></div>
              <div class="input-box">按住 说话</div>
              <div class="input-emoji"></div>
              <div class="input-plus"></div>
            </div>
            <div class="footer-indicator"><i>返回桌面</i></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 无手机外框 -->
    <div v-else class="chat-container" :class="{ dark: config.darkMode }">
      <div class="chat-header-simple">
        <template v-if="isSingleChat">
          {{ getOtherMemberName() }}
        </template>
        <template v-else>
          {{ getGroupDisplayTitle() }}
        </template>
      </div>
      <div class="chat-body-simple" ref="chatBodyRef">
        <div class="chat-content">
          <ChatBubble
            v-for="message in messages"
            :key="message.id"
            :message="message"
            :show-chat-name="showChatName"
            :is-group="isGroupChat"
            :members="config.members"
            :current-user-id="config.currentUserId"
          />
        </div>
      </div>
    </div>

    <!-- 导出按钮 -->
    <div class="export-actions">
      <button @click="exportImage" class="btn-export">
        📸 导出为图片
      </button>
      <button @click="exportJson" class="btn-export-json">
        💾 导出配置 JSON
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { ChatMessage } from '@/types'
import ChatBubble from './ChatBubble.vue'
import IphoneStatusBar from './IphoneStatusBar.vue'
import html2canvas from 'html2canvas'
import { ChatGenerationConfig, isSingleChat, isGroupChat } from '@/types/config'

const props = defineProps<{
  messages: ChatMessage[]
  config: ChatGenerationConfig
}>()

const chatBodyRef = ref<HTMLElement>()
const phoneScaleRef = ref<HTMLElement>()

// 计算属性
const isSingleChat = computed(() => props.config.members.length === 2)
const isGroupChat = computed(() => props.config.members.length >= 3)
const showChatName = computed(() => isGroupChat.value)

/**
 * 获取对方成员名称（单聊）
 */
const getOtherMemberName = () => {
  const currentMember = props.config.members.find(m => m.id === props.config.currentUserId)
  const otherMember = props.config.members.find(m => m.id !== props.config.currentUserId)
  return otherMember?.name || '聊天'
}

/**
 * 获取群成员数量
 */
const getGroupMemberCount = () => {
  // 优先使用配置的 groupMemberCount（群显示的总人数）
  if (props.config.groupMemberCount) {
    return props.config.groupMemberCount
  }
  // 否则使用实际成员数量
  return props.config.members.length
}

/**
 * 获取群聊显示标题
 * 动态拼接：title + (groupMemberCount)
 */
const getGroupDisplayTitle = () => {
  const title = props.config.title || '群聊'
  const memberCount = getGroupMemberCount()

  // 如果有群人数，拼接为 "群名(人数)" 格式
  if (memberCount) {
    return `${title}(${memberCount})`
  }

  return title
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (chatBodyRef.value) {
      chatBodyRef.value.scrollTop = chatBodyRef.value.scrollHeight
    }
  })
}

// 导出为图片
const exportImage = async () => {
  try {
    console.log('开始导出...')

    const chatBody = document.querySelector('.chat-body') as HTMLElement
    const chatBodySimple = document.querySelector('.chat-body-simple') as HTMLElement
    const scrollContainer = props.config.showPhoneFrame ? chatBody : chatBodySimple

    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    const previewContainer = document.querySelector('.preview-container') as HTMLElement
    const element = props.config.showPhoneFrame ? previewContainer : chatBodySimple
    if (!element) {
      alert('找不到导出元素')
      return
    }

    // 处理跨域图片
    const images = element.querySelectorAll('img')
    images.forEach((img) => {
      if (img.src.includes('http') && !img.src.includes('localhost') && !img.src.includes('avatars')) {
        img.setAttribute('crossorigin', 'anonymous')
      }
    })

    await new Promise(resolve => setTimeout(resolve, 1500))

    const html2canvasOptions: any = {
      backgroundColor: props.config.backgroundColor || '#ededed',
      scale: 2,
      logging: false,
      useCORS: true,
      allowTaint: true
    }

    const canvas = await html2canvas(element, html2canvasOptions)

    // 恢复图片状态
    images.forEach((img) => {
      img.removeAttribute('crossorigin')
    })

    const link = document.createElement('a')
    link.download = `wechat-chat-${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    console.log('导出完成')
  } catch (error) {
    console.error('导出失败:', error)
    alert('导出失败：' + (error as Error).message)
  }
}

// 导出 JSON 配置
const exportJson = () => {
  const json = JSON.stringify(props.config, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = `wechat-config-${Date.now()}.json`
  link.href = URL.createObjectURL(blob)
  link.click()
}

// 监听消息变化，自动滚动
watch(() => props.messages.length, scrollToBottom)

// 监听批量导出事件
const handleExportEvent = (event: Event) => {
  const customEvent = event as CustomEvent
  if (customEvent.detail) {
    // 调用导出方法
    exportImage()
  }
}

onMounted(() => {
  window.addEventListener('export-chat-image', handleExportEvent)
})

onUnmounted(() => {
  window.removeEventListener('export-chat-image', handleExportEvent)
})
</script>

<style scoped>
.chat-preview {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  overflow-y: auto;
  background: transparent;
}

.preview-container {
  width: 360px;
  height: 779px;
  position: relative;
}

.phone-scale {
  transform-origin: 0 0;
  transform: scale(0.32);
}

.phone {
  width: 1125px;
  height: 2436px;
  font-family: SF Pro, PingFang SC;
  font-weight: 400;
  -webkit-font-smoothing: antialiased;
  background-color: #ededed;
  position: relative;
  font-size: 36px;
  display: flex;
  flex-direction: column;
}

.phone.dark {
  background-color: #000000;
  color: #fff;
}

.chat-header {
  height: 132px;
  position: relative;
  z-index: 99999;
  display: flex;
  align-items: center;
  padding: 0 50px;
  background: #ededed;
  border-bottom: 1px solid #d5d5d5;
}

.phone.dark .chat-header {
  background: #000000;
  border-bottom-color: #2a2a2a;
  color: #fff;
}

.chat-header-left {
  width: 150px;
}

.chat-header-right {
  width: 150px;
  display: flex;
  justify-content: flex-end;
}

.btn-back {
  width: 54px;
  height: 54px;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  background-image: url('@/assets/icons/nav/wechat-nav-back-light.png');
}

.btn-more {
  width: 60px;
  height: 54px;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  background-image: url('@/assets/icons/nav/wechat-nav-right-light.png');
}

.phone.dark .btn-back {
  background-image: url('@/assets/icons/nav/wechat-nav-back-dark.png');
}

.phone.dark .btn-more {
  background-image: url('@/assets/icons/nav/wechat-nav-right-dark.png');
}

.chat-header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  font-size: 51px;
  font-weight: 500;
  color: #000;
}

.phone.dark .chat-header-center {
  color: #fff;
}

.chat-header::after {
  content: '';
  position: absolute;
  width: 100%;
  height: 1px;
  background: #d5d5d5;
  left: 0;
  bottom: 2px;
}

.phone.dark .chat-header::after {
  background: #2a2a2a;
}

.chat-body {
  position: absolute;
  top: 264px;
  bottom: 269px;
  left: 0;
  right: 0;
  overflow-x: hidden;
  overflow-y: scroll;
  -webkit-overflow-scrolling: touch;
}

.chat-content {
  min-height: 100%;
}

.chat-footer {
  height: 269px;
  background: #f6f6f6;
  position: absolute;
  bottom: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.phone.dark .chat-footer {
  background: #000000;
}

.footer-inputs {
  height: 167px;
  display: flex;
  align-items: center;
  padding: 0 32px;
  gap: 0;
}

.input-voice,
.input-emoji,
.input-plus {
  width: 80px;
  height: 80px;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  text-indent: -9999px;
}

.input-voice {
  margin-left: 32px;
  background-image: url('@/assets/icons/bottom/voice.png');
}

.input-emoji {
  background-image: url('@/assets/icons/bottom/emoji.png');
}

.input-plus {
  margin: 0 32px 0 39px;
  background-image: url('@/assets/icons/bottom/plus.png');
}

.phone.dark .input-voice {
  background-image: url('@/assets/icons/bottom/voice-dark.png');
}

.phone.dark .input-emoji {
  background-image: url('@/assets/icons/bottom/emoji-dark.png');
}

.phone.dark .input-plus {
  background-image: url('@/assets/icons/bottom/plus-dark.png');
}

.input-box {
  flex: 1;
  height: 120px;
  background: white;
  border-radius: 15px;
  margin: 0 32px;
  text-indent: -9999px;
}

.phone.dark .input-box {
  background: #2b2b2b;
  color: #999;
}

.footer-indicator {
  height: 102px;
  display: flex;
  justify-content: center;
}

.footer-indicator i {
  width: 402px;
  height: 15px;
  background: url('@/assets/icons/bottom/indicator-light.png') no-repeat;
  margin-top: 63px;
  text-indent: -9999px;
}

.phone.dark .footer-indicator i {
  background: url('@/assets/icons/bottom/indicator-dark.png') no-repeat;
}

.chat-container {
  width: 100%;
  max-width: 1800px;
  background: #ededed;
  border-radius: 36px;
  overflow: hidden;
}

.chat-container.dark {
  background: #181818;
}

.chat-header-simple {
  padding: 48px;
  text-align: center;
  font-size: 48px;
  font-weight: 500;
  background: rgba(0, 0, 0, 0.05);
}

.chat-body-simple {
  padding: 60px;
  max-height: 1800px;
  overflow-y: auto;
}

.export-actions {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
}

.btn-export,
.btn-export-json {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-export {
  background: #52c41a;
  color: white;
}

.btn-export:hover {
  background: #3dad13;
}

.btn-export-json {
  background: #1890ff;
  color: white;
}

.btn-export-json:hover {
  background: #1677cc;
}

.chat-body::-webkit-scrollbar,
.chat-body-simple::-webkit-scrollbar {
  width: 4px;
}

.chat-body::-webkit-scrollbar-thumb,
.chat-body-simple::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 2px;
}

.chat-body::-webkit-scrollbar-track,
.chat-body-simple::-webkit-scrollbar-track {
  background: transparent;
}
</style>
