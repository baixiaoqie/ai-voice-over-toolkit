<template>
  <nav class="nav-bar">
    <ul class="nav-list">
      <li v-for="item in navItems" :key="item.path" class="nav-item">
        <router-link :to="item.path" active-class="active">
          {{ item.name }}
        </router-link>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { ref } from 'vue'

const navItems = ref([
  { name: '首页', path: '/' },
  { name: '抖音解析', path: '/douyin' },
  { name: '视频转写', path: '/video' },
  { name: 'AI分析', path: '/ai' },
  { name: '知识库', path: '/knowledge' },
  { name: 'Agent Studio', path: '/agent' },
  { name: '任务队列', path: '/tasks' },
  { name: '设置', path: '/settings' },
])
</script>

<style scoped>
.nav-bar {
  background: linear-gradient(90deg, rgba(30,30,40) 0%, rgba(20,20,30) 100%);
  padding: 16px 40px;
  border-bottom: 1px solid rgba(255,215,0,0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-list {
  list-style: none;
  display: flex;
  gap: 8px;
  margin: 0;
  padding: 0;
  flex-wrap: wrap;
}

.nav-item {
  display: inline-block;
}

.nav-item a {
  color: #e0e0e0;
  text-decoration: none;
  padding: 10px 16px;
  font-size: 14px;
  letter-spacing: 1px;
  text-transform: uppercase;
  border-radius: 4px;
  transition: all 0.3s ease;
  font-weight: 500;
}

.nav-item a:hover {
  color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
}

.nav-item a.active {
  color: #ffd700;
  background: rgba(255, 215, 0, 0.15);
  border-bottom: 2px solid #ffd700;
}
</style>
