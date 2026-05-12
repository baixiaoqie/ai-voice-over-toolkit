<template>
  <div class="douyin-parser">
    <h2 class="page-title">抖音链接解析</h2>
    
    <div class="input-section">
      <el-input
        v-model="douyinLink"
        type="textarea"
        :rows="3"
        placeholder="请粘贴抖音分享链接..."
      />
      <el-button type="primary" size="large" :loading="parsing" @click="parseLink">
        解析链接
      </el-button>
    </div>

    <div v-if="parseResult" class="result-section">
      <div class="result-card">
        <div class="result-header">
          <h3>{{ parseResult.title }}</h3>
          <span class="author">@{{ parseResult.author }}</span>
        </div>
        
        <div class="result-stats">
          <div class="stat-item">
            <span class="stat-label">点赞</span>
            <span class="stat-value">{{ parseResult.likes }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">评论</span>
            <span class="stat-value">{{ parseResult.comments }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">分享</span>
            <span class="stat-value">{{ parseResult.shares }}</span>
          </div>
        </div>

        <div class="result-actions">
          <el-button type="primary" @click="downloadVideo">下载视频</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { douyinApi } from '../utils/api'

const douyinLink = ref('')
const parsing = ref(false)
const parseResult = ref(null)

const parseLink = async () => {
  if (!douyinLink.value.trim()) {
    ElMessage.warning('请输入抖音链接')
    return
  }

  parsing.value = true
  try {
    const response = await douyinApi.parse(douyinLink.value)
    parseResult.value = response.data
    ElMessage.success('解析成功')
  } catch (error) {
    console.error('Parse error:', error)
    ElMessage.error('解析失败')
  } finally {
    parsing.value = false
  }
}

const downloadVideo = async () => {
  if (!parseResult.value) return
  ElMessage.info('视频下载功能开发中...')
}
</script>

<style scoped>
.douyin-parser {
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

.input-section :deep(.el-button--primary) {
  margin-top: 16px;
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}

.result-section {
  margin-top: 20px;
}

.result-card {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.result-header h3 {
  color: #e0e0e0;
  margin: 0 0 10px 0;
  font-size: 20px;
}

.result-header .author {
  color: #ffd700;
  font-size: 14px;
}

.result-stats {
  display: flex;
  gap: 40px;
  margin: 30px 0;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  color: #888;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.stat-value {
  display: block;
  color: #ffd700;
  font-size: 24px;
  font-weight: 700;
  margin-top: 8px;
}

.result-actions {
  margin-top: 20px;
}

.result-actions :deep(.el-button--primary) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}
</style>
