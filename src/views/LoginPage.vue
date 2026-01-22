<template>
  <div class="container mt-5">
    <div class="row justify-content-center">
      <div class="col-md-6">
        <div class="card">
          <div class="card-body">
            <h2 class="card-title text-center mb-4">{{ isSignUp ? 'Sign Up' : 'Login' }}</h2>
            
            <form @submit.prevent="handleSubmit">
              <div class="mb-3" v-if="isSignUp">
                <label for="displayName" class="form-label">Display Name</label>
                <input
                  type="text"
                  class="form-control"
                  id="displayName"
                  v-model="displayName"
                  required
                />
              </div>
              
              <div class="mb-3">
                <label for="email" class="form-label">Email</label>
                <input
                  type="email"
                  class="form-control"
                  id="email"
                  v-model="email"
                  required
                />
              </div>
              
              <div class="mb-3">
                <label for="password" class="form-label">Password</label>
                <input
                  type="password"
                  class="form-control"
                  id="password"
                  v-model="password"
                  required
                />
              </div>
              
              <div v-if="error" class="alert alert-danger" role="alert">
                {{ error }}
              </div>
              
              <button type="submit" class="btn btn-primary w-100 mb-3" :disabled="loading">
                {{ isSignUp ? 'Sign Up' : 'Login' }}
              </button>
              
              <div class="text-center">
                <button
                  type="button"
                  class="btn btn-link"
                  @click="isSignUp = !isSignUp"
                >
                  {{ isSignUp ? 'Already have an account? Login' : "Don't have an account? Sign Up" }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const router = useRouter()
const { signIn, signUp } = useAuth()

const isSignUp = ref(false)
const email = ref('')
const password = ref('')
const displayName = ref('')
const error = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    if (isSignUp.value) {
      await signUp(email.value, password.value, displayName.value)
    } else {
      await signIn(email.value, password.value)
    }
    router.push('/')
  } catch (err: any) {
    error.value = err.message || 'An error occurred'
  } finally {
    loading.value = false
  }
}
</script>
