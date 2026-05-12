<template>
  <div class="agent-studio">
    <h2 class="page-title">Agent Studio</h2>
    
    <div class="skills-grid">
      <div 
        v-for="skill in skills" 
        :key="skill.id"
        :class="['skill-card', { active: selectedSkill?.id === skill.id }]"
        @click="selectSkill(skill)"
      >
        <h3>{{ skill.name }}</h3>
        <p class="description">{{ skill.description }}</p>
        <div class="tags">
          <span v-for="tag in skill.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>
      </div>
    </div>

    <div v-if="selectedSkill" class="agent-panel">
      <div class="panel-header">
        <h3>{{ selectedSkill.name }}</h3>
        <p class="description">{{ selectedSkill.description }}</p>
      </div>

      <div class="input-section">
        <el-input
          v-model="taskDescription"
          type="textarea"
          :rows="6"
          placeholder="描述你的任务..."
        />
        
        <div class="options">
          <el-checkbox v-model="enableKnowledge">
            启用知识库增强
          </el-checkbox>
          
          <el-select v-model="aiProvider" placeholder="选择模型">
            <el-option label="OpenAI" value="openai" />
            <el-option label="豆包" value="doubao" />
            <el-option label="DeepSeek" value="deepseek" />
            <el-option label="LM Studio" value="lm_studio" />
          </el-select>
        </div>
        
        <el-button type="primary" size="large" :loading="generating" @click="executeSkill">
          执行 Skill
        </el-button>
      </div>

      <div v-if="generationResult" class="result-section">
        <h3>生成结果</h3>
        <div class="result-content">
          <pre>{{ generationResult.result }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { agentApi } from '../utils/api'

const skills = ref([])
const selectedSkill = ref(null)
const taskDescription = ref('')
const enableKnowledge = ref(false)
const aiProvider = ref('openai')
const generating = ref(false)
const generationResult = ref(null)

const loadSkills = async () => {
  try {
    const response = await agentApi.getSkills()
    skills.value = response.data
  } catch (error) {
    ElMessage.error('加载 Skill 列表失败')
  }
}

const selectSkill = (skill) => {
  selectedSkill.value = skill
  generationResult.value = null
}

const executeSkill = async () => {
  if (!selectedSkill.value || !taskDescription.value.trim()) {
    ElMessage.warning('请选择 Skill 并描述任务')
    return
  }

  generating.value = true
  try {
    const response = await agentApi.runSkill(
      selectedSkill.value.id,
      taskDescription.value,
      enableKnowledge.value,
      aiProvider.value
    )
    generationResult.value = response.data
    ElMessage.success('生成完成')
  } catch (error) {
    ElMessage.error('执行失败')
  } finally {
    generating.value = false
  }
}

onMounted(() => {
  loadSkills()
})
</script>

<style scoped>
.agent-studio {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.skills-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.skill-card {
  background: rgba(30, 30, 40, 0.9);
  padding: 24px;
  border-radius: 8px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.3s ease;
}

.skill-card:hover {
  border-color: rgba(255, 215, 0, 0.4);
  transform: translateY(-2px);
}

.skill-card.active {
  border-color: #ffd700;
  background: rgba(255, 215, 0, 0.05);
}

.skill-card h3 {
  color: #ffd700;
  margin-bottom: 10px;
  font-size: 18px;
}

.skill-card .description {
  color: #888;
  font-size: 14px;
  margin-bottom: 12px;
  min-height: 40px;
}

.skill-card .tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.skill-card .tag {
  background: rgba(255, 215, 0, 0.15);
  color: #ffd700;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.agent-panel {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.panel-header {
  margin-bottom: 24px;
}

.panel-header h3 {
  color: #ffd700;
  margin-bottom: 8px;
}

.panel-header .description {
  color: #888;
}

.input-section :deep(.el-textarea__inner) {
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255, 215, 0, 0.2);
  color: #e0e0e0;
}

.options {
  margin: 16px 0;
  display: flex;
  gap: 16px;
  align-items: center;
}

.options :deep(.el-checkbox__label),
.options :deep(.el-select) {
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
  margin-top: 30px;
  padding-top: 30px;
  border-top: 1px solid rgba(255, 215, 0, 0.1);
}

.result-section h3 {
  color: #e0e0e0;
  margin-bottom: 16px;
}

.result-content {
  background: rgba(20, 20, 30, 0.9);
  padding: 20px;
  border-radius: 6px;
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.result-content pre {
  color: #e0e0e0;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
  line-height: 1.6;
}
</style>
