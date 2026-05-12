import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import DouyinParser from '../views/DouyinParser.vue'
import VideoTranscription from '../views/VideoTranscription.vue'
import AIAnalysis from '../views/AIAnalysis.vue'
import KnowledgeBase from '../views/KnowledgeBase.vue'
import AgentStudio from '../views/AgentStudio.vue'
import TaskQueue from '../views/TaskQueue.vue'
import Settings from '../views/Settings.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/douyin',
    name: 'DouyinParser',
    component: DouyinParser
  },
  {
    path: '/video',
    name: 'VideoTranscription',
    component: VideoTranscription
  },
  {
    path: '/ai',
    name: 'AIAnalysis',
    component: AIAnalysis
  },
  {
    path: '/knowledge',
    name: 'KnowledgeBase',
    component: KnowledgeBase
  },
  {
    path: '/agent',
    name: 'AgentStudio',
    component: AgentStudio
  },
  {
    path: '/tasks',
    name: 'TaskQueue',
    component: TaskQueue
  },
  {
    path: '/settings',
    name: 'Settings',
    component: Settings
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
