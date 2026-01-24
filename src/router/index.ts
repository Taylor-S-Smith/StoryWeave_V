import { createRouter, createWebHistory } from 'vue-router'
import type { RouteLocationNormalized } from 'vue-router'

import { supabase } from '@/lib/supabase'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: (): Promise<unknown> => import('@/views/ReadingPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: (): Promise<unknown> => import('@/views/LoginPage.vue'),
    },
    {
      path: '/admin/pending',
      name: 'pending-approval',
      component: (): Promise<unknown> => import('@/views/admin/PendingApprovalPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/story',
      name: 'story-view',
      component: (): Promise<unknown> => import('@/views/admin/StoryViewPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/users',
      name: 'user-view',
      component: (): Promise<unknown> => import('@/views/admin/UserViewPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
  ],
})

router.beforeEach(async (to: RouteLocationNormalized, _from, next): Promise<void> => {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (to.meta.requiresAuth && !session) {
    next('/login')
    return
  }

  if (to.meta.requiresAdmin) {
    if (!session) {
      next('/login')
      return
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (profile?.role !== 'admin') {
      next('/')
      return
    }
  }

  if (to.path === '/login' && session) {
    next('/')
    return
  }

  next()
})

export default router
