<template>
  <div class="video-transcription">
    <h2 class="page-title">视频转写</h2>
    
    <div class="upload-section">
      <el-upload
        class="video-uploader"
        :auto-upload="false"
        :show-file-list="true"
        :on-change="handleFileChange"
        accept=".mp4,.mov,.avi,.mkv"
      >
        <el-button type="primary" size="large">选择视频文件</el-button>
        <template #tip>
          <div class="el-upload__tip">支持 mp4, mov, avi, mkv 格式</div>
        </template>
      </el-upload>
      
      <el-button 
        type="primary" 
        size="large" 
        :disabled="!selectedFile"
        :loading="transcribing"
        @click="startTranscription"
      >
        开始转写
      </el-button>
    </div>

    <div v-if="transcriptionResult" class="result-section">
      <h3>转写结果</h3>
      <el-input
        v-model="transcriptionResult"
        type="textarea"
        :rows="10"
        readonly
      />
      <div class="result-actions">
        <el-button type="primary" @click="copyToClipboard">复制文本</el-button>
        <el-button type="success" @click="analyzeWithAI">AI 分析</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { videoApi } from '../utils/api'
import { useRouter } from 'vue-router'

const router = useRouter()
const selectedFile = ref(null)
const transcribing = ref(false)
const transcriptionResult = ref('')

const handleFileChange = (file) => {
  selectedFile.value = file.raw
}

const startTranscription = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择视频文件')
    return
  }

  transcribing.value = true
  try {
    const response = await videoApi.upload(selectedFile.value)
    transcriptionResult.value = '这里是视频转写的结果...' // 临时模拟
    ElMessage.success('转写完成')
  } catch (error) {
    ElMessage.error('转写失败')
  } finally {
    transcribing.value = false
  }
}

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(transcriptionResult.value)
    ElMessage.success('已复制到剪贴板')
  } catch (error) {
    ElMessage.error('复制失败')
  }
}

const analyzeWithAI = () => {
  router.push('/ai')
}
</script>

<style scoped>
.video-transcription {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.upload-section {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.upload-section :deep(.el-button--primary) {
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

.result-section :deep(.el-textarea__inner) {
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255, 215, 0, 0.2);
  color: #e0e0e0;
}

.result-actions {
  margin-top: 20px;
  display: flex;
  gap: 10px;
}

.result-actions :deep(.el-button--primary),
.result-actions :deep(.el-button--success) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}
</style>
