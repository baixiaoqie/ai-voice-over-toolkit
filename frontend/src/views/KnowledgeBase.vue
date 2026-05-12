<template>
  <div class="knowledge-base">
    <h2 class="page-title">知识库</h2>
    
    <div class="upload-section">
      <el-upload
        class="document-uploader"
        :auto-upload="false"
        :show-file-list="true"
        :on-change="handleFileChange"
        accept=".txt,.md,.pdf,.docx"
      >
        <el-button type="primary" size="large">上传文档</el-button>
        <template #tip>
          <div class="el-upload__tip">支持 txt, md, pdf, docx 格式</div>
        </template>
      </el-upload>
      
      <div class="category-selector">
        <el-input v-model="uploadCategory" placeholder="文档分类（可选）" style="width: 200px;" />
        <el-button type="primary" :disabled="!selectedFile" :loading="uploading" @click="uploadDocument">
          确认上传
        </el-button>
      </div>
    </div>

    <div class="search-section">
      <el-input
        v-model="searchQuery"
        placeholder="搜索知识库..."
        size="large"
        class="search-input"
        @keyup.enter="searchKnowledge"
      >
        <template #append>
          <el-button :loading="searching" @click="searchKnowledge">搜索</el-button>
        </template>
      </el-input>
    </div>

    <div class="documents-list">
      <h3>文档列表</h3>
      <el-table :data="documents" style="width: 100%">
        <el-table-column prop="name" label="文件名" />
        <el-table-column prop="category" label="分类" />
        <el-table-column prop="created_at" label="上传时间" />
        <el-table-column label="操作">
          <template #default="scope">
            <el-button type="danger" size="small" @click="deleteDocument(scope.row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div v-if="searchResults.length > 0" class="search-results">
      <h3>搜索结果</h3>
      <div v-for="result in searchResults" :key="result.document_id" class="result-card">
        <h4>{{ result.title }}</h4>
        <p>{{ result.snippet }}</p>
        <span class="similarity">相似度: {{ (result.similarity * 100).toFixed(1) }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { knowledgeApi } from '../utils/api'

const selectedFile = ref(null)
const uploadCategory = ref('general')
const uploading = ref(false)
const searchQuery = ref('')
const searching = ref(false)
const documents = ref([])
const searchResults = ref([])

const handleFileChange = (file) => {
  selectedFile.value = file.raw
}

const uploadDocument = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择文件')
    return
  }

  uploading.value = true
  try {
    await knowledgeApi.upload(selectedFile.value, uploadCategory.value)
    ElMessage.success('上传成功')
    loadDocuments()
  } catch (error) {
    ElMessage.error('上传失败')
  } finally {
    uploading.value = false
  }
}

const loadDocuments = async () => {
  try {
    const response = await knowledgeApi.list()
    documents.value = response.data
  } catch (error) {
    ElMessage.error('加载文档列表失败')
  }
}

const searchKnowledge = async () => {
  if (!searchQuery.value.trim()) {
    ElMessage.warning('请输入搜索词')
    return
  }

  searching.value = true
  try {
    const response = await knowledgeApi.search(searchQuery.value, 5)
    searchResults.value = response.data
  } catch (error) {
    ElMessage.error('搜索失败')
  } finally {
    searching.value = false
  }
}

const deleteDocument = async (documentId) => {
  try {
    await ElMessageBox.confirm('确定要删除此文档吗？')
    await knowledgeApi.delete(documentId)
    ElMessage.success('删除成功')
    loadDocuments()
  } catch {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  loadDocuments()
})
</script>

<style scoped>
.knowledge-base {
  padding: 20px;
}

.page-title {
  color: #ffd700;
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: 600;
}

.upload-section, .search-section, .documents-list, .search-results {
  background: rgba(30, 30, 40, 0.9);
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
}

.upload-section :deep(.el-button--primary),
.search-section :deep(.el-button) {
  background: linear-gradient(90deg, #ffd700, #daa520);
  border: none;
  color: #000;
  font-weight: 600;
}

.category-selector {
  margin-top: 16px;
  display: flex;
  gap: 10px;
}

.search-section :deep(.search-input) {
  width: 100%;
}

.search-section :deep(.el-input__wrapper) {
  background: rgba(20, 20, 30, 0.9);
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.documents-list h3, .search-results h3 {
  color: #e0e0e0;
  margin-bottom: 20px;
}

.documents-list :deep(.el-table) {
  background: rgba(20, 20, 30, 0.9);
}

.documents-list :deep(.el-table__cell) {
  color: #e0e0e0;
}

.result-card {
  background: rgba(20, 20, 30, 0.9);
  padding: 20px;
  border-radius: 6px;
  margin-bottom: 10px;
  border-left: 3px solid #ffd700;
}

.result-card h4 {
  color: #ffd700;
  margin-bottom: 10px;
}

.result-card p {
  color: #e0e0e0;
}

.result-card .similarity {
  color: #888;
  font-size: 12px;
}
</style>
