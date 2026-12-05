import { createVuetify } from 'vuetify'
import { VApp } from 'vuetify/components/VApp'
import { VAvatar } from 'vuetify/components/VAvatar'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard, VCardActions, VCardText } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import { VCol, VContainer, VRow } from 'vuetify/components/VGrid'
import { VIcon } from 'vuetify/components/VIcon'

export default createVuetify({
  components: {
    VApp,
    VAvatar,
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VCol,
    VContainer,
    VDialog,
    VIcon,
    VRow,
  },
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
