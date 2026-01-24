<template>
  <div id="app">
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
      <div class="container-fluid">
        <router-link class="navbar-brand" to="/">StoryWeave</router-link>
        <button
          class="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarNav">
          <ul class="navbar-nav ms-auto">
            <li class="nav-item" v-if="user">
              <router-link class="nav-link" to="/">Story</router-link>
            </li>
            <li class="nav-item" v-if="isAdmin">
              <router-link class="nav-link" to="/admin/pending">Pending</router-link>
            </li>
            <li class="nav-item" v-if="isAdmin">
              <router-link class="nav-link" to="/admin/story">Story View</router-link>
            </li>
            <li class="nav-item" v-if="isAdmin">
              <router-link class="nav-link" to="/admin/users">Users</router-link>
            </li>
            <li class="nav-item" v-if="user">
              <button class="btn btn-outline-light btn-sm ms-2" @click="handleLogout">
                Logout
              </button>
            </li>
            <li class="nav-item" v-else>
              <router-link class="nav-link" to="/login">Login</router-link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { useAuth } from '@/composables/useAuth'

const { user, userProfile, logout } = useAuth()
const router = useRouter()

const isAdmin = computed(() => userProfile.value?.role === 'admin')

const handleLogout = async (): Promise<void> => {
  await logout()
  await router.push('/login')
}
</script>

<style>
#app {
  min-height: 100vh;
}
</style>
