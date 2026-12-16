import { createVuetify } from 'vuetify'
import { VApp } from 'vuetify/components/VApp'
import { VAlert } from 'vuetify/components/VAlert'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VAvatar } from 'vuetify/components/VAvatar'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard, VCardActions, VCardText } from 'vuetify/components/VCard'
import { VChip } from 'vuetify/components/VChip'
import { VDialog } from 'vuetify/components/VDialog'
import { VCol, VContainer, VRow } from 'vuetify/components/VGrid'
import { VIcon } from 'vuetify/components/VIcon'
import { VPagination } from 'vuetify/components/VPagination'
import { VProgressLinear } from 'vuetify/components/VProgressLinear'
import { VSelect } from 'vuetify/components/VSelect'
import { VTable } from 'vuetify/components/VTable'
import { VTab, VTabs } from 'vuetify/components/VTabs'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'

export default createVuetify({
  components: {
    VApp,
    VAlert,
    VAutocomplete,
    VAvatar,
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VChip,
    VCol,
    VContainer,
    VDialog,
    VIcon,
    VRow,
    VPagination,
    VProgressLinear,
    VSelect,
    VTable,
    VTab,
    VTabs,
    VTextField,
    VTextarea,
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
