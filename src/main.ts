import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { useTheme } from './composables/useTheme'
import { vReveal } from './directives/reveal'

const { initTheme } = useTheme()
initTheme()

createApp(App).directive('reveal', vReveal).mount('#app')
