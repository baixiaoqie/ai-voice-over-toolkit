<template>
  <div class="ai-analysis">
    <h2 class="page-title">AI 内容分析</h2>
    
    <div class="input-section">
      <el-input
        v-model="textContent"
        type="textarea"
        :rows="8"
        placeholder="请输入要分析的文本..."
      />
      
      <div class="provider-selector">
        <label>选择 AI 模型：</label>
        <el-select v-model="aiProvider" placeholder="OpenAI">
          <el-option label="OpenAI" value="openai" />
          <el-option label="豆包" value="doubao" />
          <el-option label="DeepSeek" value="deepseek" />
          <el-option label="LM Studio (本地)" value="lm_studio" />
        </el-select>
      </div>
      
      <el-button type="primary" size="large" :loading="analyzing" @click="analyzeContent">
        开始分析
      </el-button>
    </div>

    <div v-if="analysisResult" class="result-section">
      <h3>分析结果</h3>
      <div class="analysis-card" v-if="typeof analysisResult === 'object'">
        <div class="analysis-item">
          <span class="label">开头钩子：</span>
          <span class="content">{{ analysisResult.hook }}</span>
        </div>
        <div class="analysis-item">
          <span class="label">高潮包袱：</span>
          <span class="content">{{ analysisResult.climax }}</span>
        </div>
        <div class="analysis-item">
          <span class="label">结尾引导：</span>
          <span class="content">{{ analysisResult.cta }}</span>
        </div>
        <div class="analysis-item">
          <span class="label">内容总结：</span>
          <span class="content">{{ analysisResult.summary }}</span>
        </div>
      </div>
      <div v-else class="raw-result">
        <pre>{{ analysisResult }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { aiApi } from '../utils/api'

const textContent = ref('')
const aiProvider = ref('openai')
const analyzing = ref(false)
const analysisResult = ref(null)

const analyzeContent = async () => {
  if (!textContent.value.trim()) {
    ElMessage.warning('请输入要分析的文本')
    return
  }

  analyzing.value = true
  try {
    const response = await aiApi.analyze(textContent.value, aiProvider.value)
    analysisResult.value = response.data
    ElMessage.success('分析完成')
  } catch (error) {
    ElMessage.error('分析失败')
  } finally {
    analyzing.value = false
  }
}
</script>

<style scoped>
.ai-analysis {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.input-section {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.input-section :deep(.el-textarea__inner) {
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255, 215, 0, 0.2);
  color: #e0e0e0;
}

.provider-selector {
  margin: 20px 0;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #e0e0e0;
}

.provider-selector :deep(.el-select) {
  width: 200px;
}

.input-section :deep(.el-button--primary) {
  margin-top: 16px;
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}

.result-section {
  margin-top: 30px;
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.result-section h3 {
  color: #e0e0e0;
  margin-bottom: 20px;
}

.analysis-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.analysis-item {
  background: rgba(20, 20, 30, 0.9);
  padding: 20px;
  border-radius: 6px;
  border-left: 3px solid #ffd700;
}

.analysis-item .label {
  color: #ffd700;
  font-weight: 600;
  display: block;
  margin-bottom: 8px;
}

.analysis-item .content {
  color: #e0e0e0;
}

.raw-result {
  background: rgba(20, 20, 30, 0.9);
  padding: 20px;
  border-radius: 6px;
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.raw-result pre {
  color: #e0e0e0;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
}
</style>
