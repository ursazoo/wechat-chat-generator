<template>
  <div class="batch-generator">
    <h3>批量生成</h3>
    <p class="hint">上传多个JSON配置文件，自动批量生成聊天记录</p>

    <!-- 文件上传区域 -->
    <div
      class="upload-area"
      :class="{ 'drag-over': isDragOver }"
      @click="selectFiles"
      @dragover.prevent="isDragOver = true"
      @dragleave.prevent="isDragOver = false"
      @drop="handleDrop"
    >
      <input
        ref="fileInputRef"
        type="file"
        multiple
        accept=".json"
        @change="handleFileSelect"
        style="display: none"
      >
      <div class="upload-icon">📁</div>
      <div class="upload-text">
        点击或拖拽JSON文件到此处
      </div>
      <div class="upload-hint">支持多个文件</div>
    </div>

    <!-- 文件列表 -->
    <div v-if="files.length > 0" class="file-list">
      <div class="file-list-header">
        <span>已选择 {{ files.length }} 个文件</span>
        <button @click="clearFiles" class="btn-clear">清空</button>
      </div>
      <div class="file-items">
        <div
          v-for="(file, index) in files"
          :key="index"
          class="file-item"
          :class="{ 'processing': processingIndex === index }"
        >
          <span class="file-name">{{ file.name }}</span>
          <button
            @click="removeFile(index)"
            class="btn-remove"
            :disabled="processingIndex === index"
          >
            删除
          </button>
        </div>
      </div>
    </div>

    <!-- 选项 -->
    <div class="options">
      <label class="option-item">
        <input v-model="autoExport" type="checkbox">
        <span>自动导出截图</span>
      </label>
    </div>

    <!-- 开始按钮 -->
    <button
      @click="startBatchProcess"
      :disabled="files.length === 0 || isProcessing"
      class="btn-start"
    >
    {{ isProcessing ? '处理中...' : '开始批量生成' }}
    </button>

    <!-- 进度条 -->
    <div v-if="isProcessing || progress.total > 0" class="progress-section">
      <div class="progress-info">
        <span>处理进度: {{ progress.current }} / {{ progress.total }}</span>
        <span class="progress-percent">{{ progressPercent }}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
    </div>

    <!-- 处理结果 -->
    <div v-if="results.length > 0" class="results-section">
      <h4>处理结果</h4>
      <div class="results-summary">
        <span class="success-count">✅ 成功: {{ successCount }}</span>
        <span class="error-count">❌ 失败: {{ errorCount }}</span>
      </div>
      <div class="results-list">
        <div
          v-for="result in results"
          :key="result.index"
          class="result-item"
          :class="{ success: result.success, error: !result.success }"
        >
          <span v-if="result.success">
            ✅ {{ result.config.title || '配置' }} ({{ result.messageCount }}条消息)
          </span>
          <span v-else>
            ❌ 配置 #{{ result.index + 1 }}: {{ result.error }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { processBatchConfigs, loadConfigFiles, validateBatchConfigs } from '@/utils/batchProcessor'
import { ChatGenerationConfig } from '@/types/config'

const emit = defineEmits<{
  // 批量处理完成，返回所有配置（用于预览）
  complete: [configs: ChatGenerationConfig[]]
  // 导出单个配置
  export: [config: ChatGenerationConfig, messages: any[]]
}>()

const fileInputRef = ref<HTMLInputElement>()
const files = ref<File[]>([])
const isDragOver = ref(false)
const isProcessing = ref(false)
const autoExport = ref(false)
const processingIndex = ref<number | null>(null)
const progress = ref({ current: 0, total: 0 })
const results = ref<any[]>([])

// 计算属性
const progressPercent = computed(() => {
  if (progress.value.total === 0) return 0
  return Math.round((progress.value.current / progress.value.total) * 100)
})

const successCount = computed(() => results.value.filter(r => r.success).length)
const errorCount = computed(() => results.value.filter(r => !r.success).length)

// 选择文件
const selectFiles = () => {
  fileInputRef.value?.click()
}

// 处理文件选择
const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  const selectedFiles = Array.from(target.files || []).filter(f => f.name.endsWith('.json'))

  files.value = [...files.value, ...selectedFiles]
  target.value = '' // 重置input，允许重复选择同一文件
}

// 处理拖拽
const handleDrop = async (e: DragEvent) => {
  e.preventDefault()
  isDragOver.value = false

  const dt = e.dataTransfer
  const selectedFiles = Array.from(dt.files || []).filter(f => f.name.endsWith('.json'))

  files.value = [...files.value, ...selectedFiles]
}

// 移除文件
const removeFile = (index: number) => {
  files.value.splice(index, 1)
}

// 清空文件
const clearFiles = () => {
  files.value = []
  results.value = []
  progress.value = { current: 0, total: 0 }
}

// 开始批量处理
const startBatchProcess = async () => {
  if (files.value.length === 0) return

  isProcessing.value = true
  results.value = []
  progress.value = { current: 0, total: files.value.length }

  try {
    // 1. 加载所有配置文件
    const configs = await loadConfigFiles(files.value)

    // 2. 验证配置
    const validation = validateBatchConfigs(configs)
    if (!validation.valid) {
      alert('配置验证失败:\n' + validation.errors.join('\n'))
      return
    }

    // 3. 批量处理
    await processBatchConfigs(configs, {
      autoExport: autoExport.value,
      onProgress: (current, total, result) => {
        progress.value = { current, total }
        results.value.push(result)

        // 如果自动导出成功，触发导出事件
        if (result.success && autoExport.value) {
          // 这里需要等待聊天记录生成后才能导出
          // 由于是异步处理，通过事件通知父组件
        }
      }
    })

    // 通知父组件处理完成
    emit('complete', configs)

  } catch (error) {
    console.error('批量处理失败:', error)
    alert('批量处理失败: ' + (error as Error).message)
  } finally {
    isProcessing.value = false
    processingIndex.value = null
  }
}
</script>

<style scoped>
.batch-generator {
  padding: 20px;
  max-width: 600px;
}

.batch-generator h3 {
  margin: 0 0 10px 0;
}

.hint {
  margin: 0 0 20px 0;
  color: #666;
  font-size: 14px;
}

/* 上传区域 */
.upload-area {
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  background: #fafafa;
}

.upload-area:hover,
.upload-area.drag-over {
  border-color: #1890ff;
  background: #f0f7ff;
}

.upload-icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.upload-text {
  font-size: 16px;
  color: #333;
  margin-bottom: 5px;
}

.upload-hint {
  font-size: 12px;
  color: #999;
}

/* 文件列表 */
.file-list {
  margin-top: 20px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
  font-size: 14px;
  font-weight: bold;
}

.btn-clear {
  padding: 4px 12px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.file-items {
  max-height: 200px;
  overflow-y: auto;
}

.file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 14px;
}

.file-item:last-child {
  border-bottom: none;
}

.file-item.processing {
  background: #e6f7ff;
}

.file-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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

.btn-remove:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 选项 */
.options {
  margin-top: 20px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  cursor: pointer;
}

.option-item input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* 开始按钮 */
.btn-start {
  width: 100%;
  margin-top: 20px;
  padding: 12px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-start:hover:not(:disabled) {
  background: #1677cc;
}

.btn-start:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 进度条 */
.progress-section {
  margin-top: 20px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
}

.progress-percent {
  font-weight: bold;
  color: #1890ff;
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #1890ff;
  border-radius: 4px;
  transition: width 0.3s ease;
}

/* 结果 */
.results-section {
  margin-top: 30px;
  border-top: 1px solid #e0e0e0;
  padding-top: 20px;
}

.results-section h4 {
  margin: 0 0 15px 0;
}

.results-summary {
  display: flex;
  gap: 20px;
  margin-bottom: 15px;
  font-size: 14px;
}

.success-count {
  color: #52c41a;
  font-weight: bold;
}

.error-count {
  color: #ff4d4f;
  font-weight: bold;
}

.results-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}

.result-item {
  padding: 10px 16px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 14px;
}

.result-item:last-child {
  border-bottom: none;
}

.result-item.success {
  background: #f6ffed;
}

.result-item.error {
  background: #fff2f0;
}
</style>
