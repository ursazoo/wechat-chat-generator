<template>
  <div class="character-manager">
    <h3>人物管理</h3>
    <p class="hint">管理聊天中的人物和头像，确保同一人物在不同群中使用同一头像</p>

    <!-- 添加人物表单 -->
    <div class="add-character-form">
      <h4>添加新人物</h4>
      <div class="form-row">
        <input
          v-model="newCharacter.name"
          type="text"
          placeholder="昵称"
          class="input-name"
        />
        <select v-model="newCharacter.avatar" class="input-avatar">
          <option value="">自动分配头像</option>
          <option v-for="avatar in availableAvatars" :key="avatar" :value="avatar">
            {{ getAvatarName(avatar) }}
          </option>
        </select>
      </div>
      <div class="form-row">
        <input
          v-model="newCharacter.description"
          type="text"
          placeholder="备注（可选）"
          class="input-desc"
        />
      </div>
      <div class="form-row">
        <input
          v-model="tagInput"
          type="text"
          placeholder="标签，用逗号分隔（如：23级,数学系）"
          class="input-tags"
          @keydown.enter.prevent="handleAddCharacter"
        />
      </div>
      <div class="avatar-preview" v-if="newCharacter.avatar">
        <img :src="newCharacter.avatar" alt="预览" />
        <span>头像预览</span>
      </div>
      <button @click="handleAddCharacter" class="btn-add" :disabled="!newCharacter.name.trim()">
        ➕ 添加人物
      </button>
    </div>

    <!-- 人物列表 -->
    <div v-if="characters.length > 0" class="character-list">
      <div class="list-header">
        <span>已添加 {{ characters.length }} 个人物</span>
        <button @click="clearAll" class="btn-clear-all">清空全部</button>
      </div>

      <div class="character-items">
        <div
          v-for="char in characters"
          :key="char.id"
          class="character-item"
        >
          <div class="char-avatar">
            <img :src="char.avatar" :alt="char.name" />
            <div v-if="isAvatarUsed(char.avatar, char.id)" class="avatar-conflict-badge">
              ⚠️ 重复
            </div>
          </div>
          <div class="char-info">
            <div class="char-name">{{ char.name }}</div>
            <div v-if="char.description" class="char-desc">{{ char.description }}</div>
            <div v-if="char.tags && char.tags.length > 0" class="char-tags">
              <span v-for="tag in char.tags" :key="tag" class="tag">{{ tag }}</span>
            </div>
          </div>
          <div class="char-actions">
            <button @click="editCharacter(char)" class="btn-edit" title="编辑">
              ✏️
            </button>
            <button @click="deleteCharacter(char.id)" class="btn-delete" title="删除">
              🗑️
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-icon">👥</div>
      <p>还没有添加人物</p>
      <p class="empty-hint">添加人物后，在配置编辑器中可以快速引用</p>
    </div>

    <!-- 编辑对话框 -->
    <div v-if="editingChar" class="edit-dialog-overlay" @click="closeEditDialog">
      <div class="edit-dialog" @click.stop>
        <h4>编辑人物</h4>
        <div class="form-row">
          <label>昵称：</label>
          <input v-model="editingChar.name" type="text" class="input-name" />
        </div>
        <div class="form-row">
          <label>头像：</label>
          <select v-model="editingChar.avatar" class="input-avatar">
            <option v-for="avatar in builtinAvatars" :key="avatar" :value="avatar">
              {{ getAvatarName(avatar) }}
            </option>
          </select>
        </div>
        <div class="form-row">
          <label>备注：</label>
          <input v-model="editingChar.description" type="text" class="input-desc" />
        </div>
        <div class="form-row">
          <label>标签：</label>
          <input
            v-model="editTagInput"
            type="text"
            placeholder="用逗号分隔"
            class="input-tags"
          />
        </div>
        <div class="avatar-preview">
          <img :src="editingChar.avatar" alt="预览" />
          <span>头像预览</span>
        </div>
        <div v-if="isAvatarUsed(editingChar.avatar, editingChar.id)" class="conflict-warning">
          ⚠️ 该头像已被其他人物使用
        </div>
        <div class="dialog-actions">
          <button @click="closeEditDialog" class="btn-cancel">取消</button>
          <button @click="saveEdit" class="btn-save">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCharacterStore, type Character } from '@/stores/characters'

const characterStore = useCharacterStore()

// 表单数据
const newCharacter = ref<Partial<Character>>({
  name: '',
  avatar: '',
  description: '',
  tags: []
})

const tagInput = ref('')

// 编辑状态
const editingChar = ref<Partial<Character> & { id: string } | null>(null)
const editTagInput = ref('')

// 计算属性
const characters = computed(() => characterStore.characters)
const builtinAvatars = computed(() => characterStore.builtinAvatars)
const availableAvatars = computed(() => characterStore.availableAvatars)

// 方法
const getAvatarName = (path: string) => {
  const match = path.match(/avatar-(\d+)\./)
  return match ? `头像 ${match[1]}` : path
}

const isAvatarUsed = (avatar: string, excludeId?: string) => {
  return characterStore.isAvatarUsed(avatar, excludeId)
}

const parseTags = (input: string) => {
  if (!input.trim()) return []
  return input.split(/,|，/).map(t => t.trim()).filter(t => t)
}

const handleAddCharacter = () => {
  if (!newCharacter.value.name.trim()) return

  const avatar = newCharacter.value.avatar || characterStore.assignAvatar()

  characterStore.addCharacter({
    name: newCharacter.value.name.trim(),
    avatar,
    description: newCharacter.value.description?.trim(),
    tags: parseTags(tagInput.value)
  })

  // 重置表单
  newCharacter.value = {
    name: '',
    avatar: '',
    description: '',
    tags: []
  }
  tagInput.value = ''
}

const editCharacter = (char: Character) => {
  editingChar.value = { ...char }
  editTagInput.value = char.tags ? char.tags.join(', ') : ''
}

const closeEditDialog = () => {
  editingChar.value = null
  editTagInput.value = ''
}

const saveEdit = () => {
  if (!editingChar.value || !editingChar.value.id) return

  characterStore.updateCharacter(editingChar.value.id, {
    name: editingChar.value.name?.trim() || '',
    avatar: editingChar.value.avatar || '',
    description: editingChar.value.description?.trim(),
    tags: parseTags(editTagInput.value)
  })

  closeEditDialog()
}

const deleteCharacter = (id: string) => {
  if (confirm('确定要删除这个人物吗？')) {
    characterStore.deleteCharacter(id)
  }
}

const clearAll = () => {
  if (confirm('确定要清空所有人物吗？此操作不可恢复。')) {
    characterStore.clearAll()
  }
}
</script>

<style scoped>
.character-manager {
  padding: 20px;
}

.character-manager h3 {
  margin: 0 0 10px 0;
}

.hint {
  margin: 0 0 20px 0;
  color: #666;
  font-size: 14px;
}

/* 添加表单 */
.add-character-form {
  background: #f5f5f5;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.add-character-form h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.form-row {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.form-row label {
  min-width: 60px;
  line-height: 36px;
  font-size: 14px;
}

.input-name,
.input-avatar,
.input-desc,
.input-tags {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
}

.input-avatar {
  flex: 2;
}

.avatar-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0;
  padding: 8px;
  background: white;
  border-radius: 4px;
}

.avatar-preview img {
  width: 48px;
  height: 48px;
  border-radius: 4px;
  object-fit: cover;
}

.avatar-preview span {
  font-size: 14px;
  color: #666;
}

.btn-add {
  width: 100%;
  padding: 10px;
  background: #52c41a;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-add:hover:not(:disabled) {
  background: #3dad13;
}

.btn-add:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 人物列表 */
.character-list {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
  font-size: 14px;
  font-weight: bold;
}

.btn-clear-all {
  padding: 4px 12px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.character-items {
  max-height: 400px;
  overflow-y: auto;
}

.character-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  gap: 12px;
}

.character-item:last-child {
  border-bottom: none;
}

.char-avatar {
  position: relative;
  flex-shrink: 0;
}

.char-avatar img {
  width: 48px;
  height: 48px;
  border-radius: 4px;
  object-fit: cover;
}

.avatar-conflict-badge {
  position: absolute;
  bottom: -4px;
  left: 0;
  right: 0;
  background: #ff4d4f;
  color: white;
  font-size: 10px;
  text-align: center;
  padding: 2px 4px;
  border-radius: 2px;
}

.char-info {
  flex: 1;
  min-width: 0;
}

.char-name {
  font-weight: 500;
  font-size: 15px;
  margin-bottom: 4px;
}

.char-desc {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.char-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.tag {
  font-size: 11px;
  padding: 2px 6px;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 2px;
}

.char-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.btn-edit,
.btn-delete {
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  background: #f0f0f0;
  transition: background 0.2s;
}

.btn-edit:hover {
  background: #e6f7ff;
}

.btn-delete:hover {
  background: #fff2f0;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #999;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.empty-state p {
  margin: 4px 0;
}

.empty-hint {
  font-size: 13px;
}

/* 编辑对话框 */
.edit-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.edit-dialog {
  background: white;
  padding: 20px;
  border-radius: 8px;
  width: 90%;
  max-width: 400px;
}

.edit-dialog h4 {
  margin: 0 0 16px 0;
}

.edit-dialog .form-row {
  align-items: center;
}

.edit-dialog .form-row label {
  min-width: 50px;
}

.conflict-warning {
  padding: 8px 12px;
  background: #fff2f0;
  color: #ff4d4f;
  border-radius: 4px;
  font-size: 13px;
  margin: 10px 0;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}

.btn-cancel,
.btn-save {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.btn-cancel {
  background: #f0f0f0;
}

.btn-save {
  background: #1890ff;
  color: white;
}

.btn-cancel:hover {
  background: #e0e0e0;
}

.btn-save:hover {
  background: #1677cc;
}
</style>
