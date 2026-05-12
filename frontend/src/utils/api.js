import axios from 'axios'
import { ElMessage } from 'element-plus'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'Request failed'
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

// 抖音解析 API
export const douyinApi = {
  parse: (link) => api.post('/douyin/parse', { link }),
}

// 视频处理 API
export const videoApi = {
  upload: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/video/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

// AI 分析 API
export const aiApi = {
  analyze: (text, provider, model) => api.post('/ai/analyze', { text, provider, model }),
}

// 任务队列 API
export const taskApi = {
  submit: (type, payload) => api.post('/tasks/submit', { type, payload }),
  status: (taskId) => api.get(`/tasks/status/${taskId}`),
}

// 知识库 API
export const knowledgeApi = {
  upload: (file, category) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('category', category)
    return api.post('/knowledge/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  search: (query, topK) => api.post('/knowledge/search', { query, top_k: topK }),
  list: () => api.get('/knowledge/documents'),
  delete: (documentId) => api.delete(`/knowledge/documents/${documentId}`),
}

// Agent Studio API
export const agentApi = {
  getSkills: () => api.get('/agent/skills'),
  getSkill: (skillId) => api.get(`/agent/skills/${skillId}`),
  runSkill: (skillId, taskDescription, enableKnowledge, aiProvider) =>
    api.post('/agent/run', {
      skill_id: skillId,
      task_description: taskDescription,
      enable_knowledge: enableKnowledge,
      ai_provider: aiProvider,
    }),
}

export default api
