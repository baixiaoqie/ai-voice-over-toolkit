<template>
  <div class="settings">
    <h2 class="page-title">设置</h2>
    
    <div class="settings-section">
      <h3>API 设置</h3>
      
      <div class="setting-item">
        <label>OpenAI API Key</label>
        <el-input v-model="settings.openaiKey" type="password" placeholder="sk-..." />
      </div>

      <div class="setting-item">
        <label>OpenAI Base URL</label>
        <el-input v-model="settings.openaiBaseUrl" placeholder="https://api.openai.com/v1" />
      </div>

      <div class="setting-item">
        <label>豆包 API Key</label>
        <el-input v-model="settings.doubaoKey" type="password" placeholder="输入 API Key" />
      </div>

      <div class="setting-item">
        <label>DeepSeek API Key</label>
        <el-input v-model="settings.deepseekKey" type="password" placeholder="输入 API Key" />
      </div>
      
      <div class="setting-item">
        <label>默认 AI 提供商</label>
        <el-select v-model="settings.defaultProvider" style="width: 100%;">
          <el-option label="OpenAI" value="openai" />
          <el-option label="豆包" value="doubao" />
          <el-option label="DeepSeek" value="deepseek" />
          <el-option label="LM Studio (本地)" value="lm_studio" />
        </el-select>
      </div>

      <el-button type="primary" @click="saveSettings">保存设置</el-button>
    </div>

    <div class="settings-section">
      <h3>ASR 设置</h3>
      
      <div class="setting-item">
        <label>模型名称</label>
        <el-input v-model="settings.asrModelName" placeholder="sense-voice-small" />
      </div>
      
      <div class="setting-item">
        <el-checkbox v-model="settings.useGPU">启用 GPU 加速</el-checkbox>
      </div>
    </div>

    <div class="settings-section">
      <h3>文件路径</h3>
      
      <div class="setting-item">
        <label>临时目录</label>
        <el-input v-model="settings.tempDir" placeholder="默认路径" />
      </div>

      <div class="setting-item">
        <label>模型目录</label>
        <el-input v-model="settings.modelsDir" placeholder="默认路径" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const settings = ref({
  openaiKey: '',
  openaiBaseUrl: 'https://api.openai.com/v1',
  doubaoKey: '',
  deepseekKey: '',
  defaultProvider: 'openai',
  asrModelName: 'sense-voice-small',
  useGPU: false,
  tempDir: '',
  modelsDir: ''
})

const saveSettings = () => {
  localStorage.setItem('aiSettings', JSON.stringify(settings.value))
  ElMessage.success('设置已保存')
}

const loadSettings = () => {
  const saved = localStorage.getItem('aiSettings')
  if (saved) {
    try {
      settings.value = { ...settings.value, ...JSON.parse(saved) }
    } catch (error) {
      console.error('加载设置失败:', error)
    }
  }
}

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
.settings {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.settings-section {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.settings-section h3 {
  color: #e0e0e0;
  margin-bottom: 20px;
}

.setting-item {
  margin-bottom: 20px;
}

.setting-item label {
  display: block;
  color: #888;
  margin-bottom: 8px;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.settings-section :deep(.el-button--primary) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}

.settings-section :deep(.el-input__wrapper) {
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.settings-section :deep(.el-select) {
  width: 100%;
}
</style>
