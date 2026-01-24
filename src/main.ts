import { createApp } from 'vue'
import type { Component } from 'vue'

import App from './App.vue'
import router from './router'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'vis-network/styles/vis-network.min.css'

const app = createApp(App as Component)
app.use(router)
app.mount('#app')
