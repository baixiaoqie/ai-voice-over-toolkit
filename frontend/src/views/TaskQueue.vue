<template>
  <div class="task-queue">
    <h2 class="page-title">任务队列</h2>
    
    <div class="task-submit-section">
      <h3>提交新任务</h3>
      <div class="submit-options">
        <el-select v-model="newTaskType" placeholder="选择任务类型" style="width: 200px;">
          <el-option label="视频转写" value="video_transcription" />
          <el-option label="抖音解析" value="douyin_parse" />
        </el-select>
        <el-button type="primary" @click="submitTask">提交任务</el-button>
      </div>
    </div>

    <div class="task-list-section">
      <h3>任务状态</h3>
      <div v-if="currentTaskId" class="current-task">
        <el-button type="primary" @click="checkTaskStatus">刷新状态</el-button>
        <div class="status-display" v-if="taskStatus">
          <p><strong>ID:</strong> {{ taskStatus.task_id }}</p>
          <p><strong>状态:</strong> {{ taskStatus.status }}</p>
          <p><strong>进度:</strong> {{ (taskStatus.progress * 100).toFixed(0) }}%</p>
          <p v-if="taskStatus.result"><strong>结果:</strong> {{ taskStatus.result }}</p>
          <p v-if="taskStatus.error" style="color: #f56c6c;"><strong>错误:</strong> {{ taskStatus.error }}</p>
        </div>
      </div>
      
      <el-empty v-else description="暂无活动任务" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { taskApi } from '../utils/api'

const newTaskType = ref('')
const currentTaskId = ref(null)
const taskStatus = ref(null)

const submitTask = async () => {
  if (!newTaskType.value) {
    ElMessage.warning('请选择任务类型')
    return
  }

  try {
    const response = await taskApi.submit(newTaskType.value, {})
    currentTaskId.value = response.data.task_id
    ElMessage.success('任务已提交')
    await checkTaskStatus()
  } catch (error) {
    ElMessage.error('任务提交失败')
  }
}

const checkTaskStatus = async () => {
  if (!currentTaskId.value) return
  
  try {
    const response = await taskApi.status(currentTaskId.value)
    taskStatus.value = response.data
    
    if (taskStatus.value.status === 'completed') {
      ElMessage.success('任务已完成')
    }
  } catch (error) {
    ElMessage.error('查询任务状态失败')
  }
}
</script>

<style scoped>
.task-queue {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.task-submit-section, .task-list-section {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.task-submit-section h3, .task-list-section h3 {
  color: #e0e0e0;
  margin-bottom: 20px;
}

.submit-options {
  display: flex;
  gap: 10px;
}

.submit-options :deep(.el-button--primary) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}

.current-task {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.current-task :deep(.el-button--primary) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
  width: fit-content;
}

.status-display {
  background: rgba(20, 20, 30, 0.9);
  padding: 20px;
  border-radius: 6px;
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.status-display p {
  color: #e0e0e0;
  margin: 10px 0;
}
</style>
