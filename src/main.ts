import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'

import App from './App.vue'
import router from './router'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'fundora',
    themes: {
      fundora: {
        dark: true,
        colors: {
          background: '#070C18',
          surface: '#0D1526',
          primary: '#00C47C',
          secondary: '#1A2744',
          info: '#3D7AFF',
          warning: '#F5B84B',
          error: '#FF4D6A',
        },
      },
    },
  },
})

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(vuetify)

app.mount('#app')
