<template>
  <!-- 时间戳消息：独立居中显示 -->
  <div v-if="message.type === MessageType.TIMESTAMP" class="wechat-timestamp">
    <span>{{ message.content }}</span>
  </div>

  <!-- 普通消息 -->
  <div
    v-else
    :class="[
      'wechat-item',
      {
        'wechat-item-right': isOwnMessage,
        'wechat-item-rejected': message.rejected,
        'wechat-item-notice-box': !showAvatar
      }
    ]"
    :id="message.id"
  >
    <!-- 头像 -->
    <div v-if="showAvatar" class="wechat-item-avatar">
      <img :src="message.user.avatar" :alt="message.user.nickname">
    </div>

    <div class="wechat-item-content">
      <!-- 群聊昵称 -->
      <!-- 单聊不显示昵称，群聊显示非"我"的成员昵称 -->
      <div v-if="shouldShowNickname" class="wechat-item-name">
        {{ message.user.nickname }}
      </div>

      <!-- 文本消息（无引用） -->
      <div v-if="message.type === MessageType.TEXT" class="wechat-item-text" v-html="renderText(message.content)"></div>

      <!-- 引用消息：引用内容和回复内容都在同一个气泡内 -->
      <div v-else-if="message.type === MessageType.QUOTE || message.quoteInfo" class="wechat-item-text wechat-item-quote-bubble">
        <div class="quote-block">
          <span class="quote-sender">{{ message.quoteInfo?.senderNickname }}</span>
          <span class="quote-text">: {{ message.quoteInfo?.content }}</span>
        </div>
        <div class="quote-reply" v-html="renderText(message.content)"></div>
      </div>

      <!-- 图片消息 -->
      <div v-else-if="message.type === MessageType.IMAGE" class="wechat-item-text wechat-item-image">
        <img :src="message.content" alt="图片消息">
      </div>

      <!-- 转账消息 -->
      <div
        v-else-if="message.type === MessageType.TRANSFER"
        class="wechat-item-text wechat-item-trans"
        :class="{ 'wechat-item-trans-received': message.received }"
      >
        <div class="wechat-item-trans-content">
          <i></i>
          <div>
            <span>¥{{ parseFloat(message.transferAmount || '0').toFixed(2) }}</span>
            <span v-if="message.received" class="font">已被领取</span>
            <span v-else-if="message.rejected" class="font">已退还</span>
            <span v-else-if="message.content" class="font">{{ message.content }}</span>
            <span v-else class="font">转账给{{ isOwnMessage ? '对方' : '你' }}</span>
          </div>
        </div>
        <div class="wechat-item-trans-bottom">
          <span>微信转账</span>
        </div>
      </div>

      <!-- 红包消息 -->
      <div
        v-else-if="message.type === MessageType.RED_PACKET"
        class="wechat-item-text wechat-item-trans"
        :class="{ 'wechat-item-trans-received': message.received }"
      >
        <div class="wechat-item-trans-content wechat-item-redp-content">
          <i></i>
          <div>
            <span>{{ message.redPacketRemark || '恭喜发财，大吉大利' }}</span>
            <span v-if="message.received" class="font">已领取</span>
          </div>
        </div>
        <div class="wechat-item-trans-bottom">
          <span>微信红包</span>
        </div>
      </div>

      <!-- 领取消息（红包/转账） -->
      <div
        v-else-if="message.type === MessageType.RECEIVE && message.receivedChatType === MessageType.RED_PACKET"
        class="wechat-item-notice"
      >
        <i></i>
        {{ isOwnMessage ? '你' : message.user.nickname }}领取了{{ isOwnMessage ? message.user.nickname : '你' }}的<em>红包</em>
      </div>

      <!-- 语音消息 -->
      <div v-else-if="message.type === MessageType.VOICE" class="wechat-item-voice-wrapper">
        <div class="wechat-item-text wechat-item-voice">
          <i></i>
          <span>{{ message.duration }}''</span>
          <div :style="{ width: (message.duration || 1) * 5 + 'px' }"></div>
          <em v-if="!message.voiceReceived"></em>
        </div>
        <div v-if="message.content" class="wechat-item-text wechat-item-voice-text">
          {{ message.content }}
        </div>
      </div>

      <!-- 音视频消息 -->
      <div v-else-if="message.type === MessageType.AV_INVITE" class="wechat-item-text wechat-item-av">
        <i :class="[message.inviteType]"></i>
        <span v-if="message.state === 'success'">通话时长 {{ message.avDuration }}</span>
        <span v-else>{{ message.role === 'other' ? '对方' : '' }}{{ getAvStateText(message.state) }}</span>
      </div>

      <!-- 名片消息 -->
      <div v-else-if="message.type === MessageType.BUSINESS_CARD" class="wechat-item-text wechat-item-businessCard">
        <div class="info">
          <img :src="message.image" alt="名片头像">
          <p>{{ message.content }}</p>
        </div>
        <span>个人名片</span>
      </div>

      <!-- 系统消息/拍一拍/撤回（不含时间戳，时间戳已单独处理） -->
      <div
        v-else-if="isNonTimestampSystemMessage"
        class="wechat-item-notice bg"
        :class="{ bold: message.type === MessageType.TAKE_A_PAT }"
      >
        <span>{{ message.content }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChatMessage } from '@/types'
import { MessageType } from '@/types'
import { Member } from '@/types/config'

const props = defineProps<{
  message: ChatMessage
  showChatName?: boolean
  isGroup?: boolean
  members?: Member[]
  currentUserId?: string
}>()

// 判断是否为"我"的消息
const isOwnMessage = computed(() => {
  return props.message.role === 'own'
})

// 判断是否群聊消息
const isGroupMessage = computed(() => {
  return props.isGroup === true
})

// 判断是否显示昵称
// 规则：单聊不显示，群聊中"我"不显示，群聊中其他人显示
const shouldShowNickname = computed(() => {
  // 如果是系统消息，不显示昵称
  if (isSystemMessage.value) {
    return false
  }

  // 如果是"我"的消息，不显示昵称
  if (isOwnMessage.value) {
    return false
  }

  // 单聊不显示昵称
  if (!isGroupMessage.value) {
    return false
  }

  // 群聊中非"我"的消息显示昵称
  return props.showChatName || isGroupMessage.value
})

// 判断是否显示头像
const showAvatar = computed(() => {
  return ![
    MessageType.TIMESTAMP,
    MessageType.TAKE_A_PAT,
    MessageType.REVOKE,
    MessageType.SYSTEM,
    MessageType.RECEIVE
  ].includes(props.message.type) ||
  (props.message.type === MessageType.RECEIVE && props.message.receivedChatType !== MessageType.RED_PACKET)
})

// 判断是否为系统消息（包含时间戳）
const isSystemMessage = computed(() => {
  return [
    MessageType.TIMESTAMP,
    MessageType.TAKE_A_PAT,
    MessageType.REVOKE,
    MessageType.SYSTEM
  ].includes(props.message.type)
})

// 判断是否为非时间戳的系统消息（拍一拍、撤回、系统提示）
const isNonTimestampSystemMessage = computed(() => {
  return [
    MessageType.TAKE_A_PAT,
    MessageType.REVOKE,
    MessageType.SYSTEM
  ].includes(props.message.type)
})

// 判断是否为引用消息
const isQuoteMessage = computed(() => {
  return props.message.type === MessageType.QUOTE && !!props.message.quoteInfo
})

// 渲染文本（支持换行和简单的emoji）
const renderText = (text: string) => {
  // 将换行符转换为 <br> 标签
  return text.replace(/\n/g, '<br>')
}

// 获取音视频状态文本
const getAvStateText = (state?: string) => {
  const stateMap: Record<string, string> = {
    success: '通话完成',
    cancel: '已取消',
    busy: '忙线中',
    reject: '已拒绝'
  }
  return stateMap[state || ''] || ''
}
</script>

<style scoped>
/* 时间戳样式 - 独立居中显示 */
.wechat-timestamp {
  display: flex;
  justify-content: center;
  padding: 24px 36px;
  font-family: SF Pro, PingFang SC;
  -webkit-font-smoothing: antialiased;
}

.wechat-timestamp span {
  font-size: 36px;
  color: #868686;
  line-height: 1.4;
  letter-spacing: 1px;
}

/* 深色模式时间戳 */
.dark .wechat-timestamp span {
  color: #666666;
}

/* 参考 vue3-wechat-tool 开源项目的样式 */
.wechat-item {
  padding: 25px 36px;
  position: relative;
  display: flex;
  font-family: SF Pro, PingFang SC;
  -webkit-font-smoothing: antialiased;
}

.wechat-item-avatar {
  width: 123px;
  height: 123px;
  background: #f1f1f1;
  border-radius: 15px;
  position: absolute;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wechat-item-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wechat-item-content {
  transform: translateY(-5px);
}

.wechat-item-name {
  margin: 0 0 0 162px;
  transform: translateY(-5px);
  font-size: 33px;
  color: #a6a6a6;
}

/* 引用消息气泡 - 微信真实样式 */
.wechat-item-quote-bubble {
  display: flex;
  flex-direction: column;
  padding: 0 !important;
  overflow: hidden;
}

.wechat-item-quote-bubble .quote-block {
  background: rgba(0, 0, 0, 0.04);
  padding: 16px 24px;
  font-size: 33px;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.wechat-item-quote-bubble .quote-sender {
  color: #888888;
}

.wechat-item-quote-bubble .quote-text {
  color: #888888;
}

.wechat-item-quote-bubble .quote-reply {
  padding: 20px 28px;
  font-size: 48px;
  line-height: normal;
}

/* 自己发送的引用消息 */
.wechat-item-right .wechat-item-quote-bubble .quote-block {
  background: rgba(0, 0, 0, 0.06);
}

/* 深色模式引用消息 */
.dark .wechat-item-quote-bubble .quote-block {
  background: rgba(255, 255, 255, 0.08);
}

.dark .wechat-item-quote-bubble .quote-sender {
  color: #666666;
}

.dark .wechat-item-quote-bubble .quote-text {
  color: #888888;
}

.wechat-item-text {
  background: #fff;
  padding: 28px 38px;
  font-size: 48px;
  border-radius: 15px;
  margin-right: 140px;
  word-break: breakall;
  margin-left: 160px;
  display: inline-block;
  position: relative;
  line-height: normal;
  min-height: 123px;
}

.wechat-item-text::after {
  content: '';
  background: #fff;
  width: 24px;
  height: 24px;
  border-bottom-left-radius: 4px;
  top: 50px;
  left: -12px;
  position: absolute;
  transform: rotate(45deg);
}

/* 自己的消息 */
.wechat-item-right {
  justify-content: flex-end;
}

.wechat-item-right .wechat-item-name {
  display: none;
}

.wechat-item-right .wechat-item-text {
  background: #98e970;
  margin-left: 140px;
  margin-right: 160px;
}

.wechat-item-right .wechat-item-text::after {
  background: #98e970;
  left: auto;
  right: -10px;
  border-top-right-radius: 4px;
  border-bottom-left-radius: 0;
}

/* 图片消息 */
.wechat-item-image {
  border: 1px solid #d5d5d5;
  padding: 0;
  background: none !important;
}

.wechat-item-image img {
  max-width: 600px;
  max-height: 600px;
  border-radius: 15px;
  display: block;
}

.wechat-item-image::after {
  display: none;
}

/* 转账/红包 */
.wechat-item-trans {
  background: #f79c46 !important;
  width: 700px;
  padding-top: 0;
  padding-bottom: 0;
}

.wechat-item-trans-content {
  display: flex;
  height: 192px;
  align-items: center;
  position: relative;
}

.wechat-item-trans-content i {
  width: 120px;
  height: 120px;
  background: url('@/assets/icons/content/wechat-trans-icon1.png') no-repeat center;
  background-size: contain;
}

.wechat-item-redp-content i {
  width: 102px;
  margin-left: 9px;
  background: url('@/assets/icons/content/wechat-trans-icon3.png') no-repeat center !important;
  background-size: contain !important;
}

.wechat-item-trans-content div {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: 30px;
  overflow: hidden;
}

.wechat-item-trans-content span {
  font-size: 42px;
  color: #fff;
  margin-top: -5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wechat-item-trans-content .font {
  font-size: 32px;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 8px;
}

.wechat-item-trans-bottom {
  height: 71px;
  align-items: center;
  display: flex;
}

.wechat-item-trans-bottom span {
  font-size: 32px;
  color: #faecda;
}

.wechat-item-trans::after {
  background: #f79c46 !important;
}

.wechat-item-trans-received {
  background: #f8e2c6 !important;
}

.wechat-item-trans-received .wechat-item-trans-content i {
  background: url('@/assets/icons/content/wechat-trans-icon2.png') no-repeat center;
  background-size: contain;
}

.wechat-item-trans-received .wechat-item-redp-content i {
  background: url('@/assets/icons/content/wechat-trans-icon4.png') no-repeat center !important;
  background-size: contain !important;
}

.wechat-item-trans-received .wechat-item-trans-bottom span {
  color: #fff;
}

.wechat-item-trans-received::after {
  background: #f8e2c6 !important;
}

/* 语音消息 */
.wechat-item-voice-wrapper {
  display: flex;
  flex-direction: column;
}

.wechat-item-voice {
  display: flex;
  align-items: center;
  max-width: fit-content;
}

.wechat-item-voice i {
  width: 34px;
  height: 49px;
  background: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzQiIGhlaWdodD0iNDkiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTE3IDhsLTItMnYyMmwyLTJ6IiBzdHJva2U9IiM5OWU5NzAiIHN0cm9rZS13aWR0aD0iMiIgZmlsbD0ibm9uZSIvPjwvc3ZnPg==') no-repeat;
  margin-right: 30px;
  margin-left: 16px;
}

.wechat-item-voice span {
  font-size: 42px;
  padding-right: 20px;
  width: 120px;
}

.wechat-item-voice em {
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: #e75e58;
  position: absolute;
  right: -61px;
}

.wechat-item-voice-text {
  margin-top: 20px;
  text-align: justify;
}

.wechat-item-voice-text::after {
  display: none;
}

/* 音视频消息 */
.wechat-item-av {
  display: flex;
  align-items: center;
}

.wechat-item-av i {
  display: block;
  width: 64px;
  height: 28px;
  background: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iMjgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTEwIDE0aDQ0IiBzdHJva2U9IiM5OWU5NzAiIHN0cm9rZS13aWR0aD0iMiIvPjwvc3ZnPg==') no-repeat;
  margin: 0 18px 0 4px;
}

.wechat-item-av i.video {
  height: 38px;
}

/* 名片消息 */
.wechat-item-businessCard {
  padding: 28px 28px 0;
  width: 60%;
}

.wechat-item-businessCard .info {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e9e9e9;
  padding-bottom: 28px;
}

.wechat-item-businessCard .info img {
  width: 108px;
  border-radius: 12px;
  margin-right: 28px;
}

.wechat-item-businessCard .info p {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wechat-item-businessCard span {
  position: relative;
  font-size: 28px;
  top: -8px;
}

/* 系统消息/时间戳 */
.wechat-item-notice-box {
  padding: 12px 38px;
  justify-content: center;
}

.wechat-item-notice {
  font-size: 36px;
  color: #a6a6a6;
  justify-content: center;
  padding: 12px 16px 10px;
  border-radius: 6px;
  display: flex;
  align-items: center;
}

.wechat-item-notice.bg {
  background-color: rgba(255, 255, 255, 0.6);
}

.wechat-item-notice.bold span {
  font-weight: bold;
}

.wechat-item-notice em {
  font-style: normal;
  color: #ef9d49;
}

/* 被拒绝的转账 */
.wechat-item-rejected .wechat-item-text:not(.wechat-item-voice-text) {
  position: relative;
}

.wechat-item-rejected .wechat-item-text:not(.wechat-item-voice-text)::before {
  content: '!';
  position: absolute;
  width: 64px;
  text-align: center;
  height: 64px;
  line-height: 64px;
  left: -91px;
  top: 50%;
  margin-top: -32px;
  font-size: 42px;
  color: #1a1a1a;
  border-radius: 50%;
  background-color: #fa5151;
}

/* 深色模式 */
.dark .wechat-item-text {
  background: #2b2b2b;
  color: #d5d5d5;
}

.dark .wechat-item-text::after {
  background: #2b2b2b;
}

.dark .wechat-item-right .wechat-item-text {
  background: #3eb575;
  color: #000;
}

.dark .wechat-item-right .wechat-item-text::after {
  background: #3eb575;
}
</style>
