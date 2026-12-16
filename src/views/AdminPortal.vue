<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { supabase } from '@/lib/supabase'
import WorkspaceFrame from '@/components/WorkspaceFrame.vue'
import AdminWorkspace from './AdminWorkspace.vue'

const userId = ref<string | null>(null)
const initialized = ref(!supabase)
const allowed = ref(false)
const checking = ref(false)
const busy = ref(false)
const error = ref('')
const email = ref('')
const password = ref('')

if (supabase) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    userId.value = session?.user.id ?? null
    initialized.value = true
  })
  onUnmounted(() => subscription.unsubscribe())
}

watch(
  userId,
  async (id, _previous, onCleanup) => {
    allowed.value = false
    checking.value = !!id
    if (!supabase || !id) return
    let canceled = false
    onCleanup(() => {
      canceled = true
    })
    try {
      const { data, error: issue } = await supabase.rpc('fundora_is_admin')
      if (canceled) return
      if (issue) throw issue
      allowed.value = data === true
      error.value = allowed.value ? '' : 'This account does not have administrator access.'
    } catch (issue) {
      if (!canceled)
        error.value = `Could not verify administrator access. ${(issue as Error).message}`
    } finally {
      if (!canceled) checking.value = false
    }
  },
  { flush: 'sync' },
)

async function signIn() {
  if (!supabase || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { error: issue } = await supabase.auth.signInWithPassword({
      email: email.value.trim(),
      password: password.value,
    })
    if (issue) throw issue
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    password.value = ''
    busy.value = false
  }
}

async function signOut() {
  if (!supabase || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { error: issue } = await supabase.auth.signOut({ scope: 'local' })
    if (issue) throw issue
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AdminWorkspace v-if="allowed" :key="userId ?? ''">
    <template #header>
      <v-btn variant="text" :loading="busy" @click="signOut">Sign out</v-btn>
    </template>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
  </AdminWorkspace>
  <WorkspaceFrame v-else title="Administrator" subtitle="Sign in to manage Fundora." :demo="false">
    <v-progress-linear v-if="!initialized || checking" indeterminate aria-label="Checking access" />
    <v-alert v-else-if="!supabase" type="info" variant="tonal">
      Supabase configuration is required to open the administrator workspace.
    </v-alert>
    <v-card v-else class="workspace__panel" max-width="440" variant="outlined" rounded="xl">
      <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
      <v-btn v-if="userId" variant="text" :loading="busy" @click="signOut">Sign out</v-btn>
      <form v-else @submit.prevent="signIn">
        <v-text-field v-model="email" type="email" label="Email" autocomplete="username" required />
        <v-text-field
          v-model="password"
          type="password"
          label="Password"
          autocomplete="current-password"
          required
        />
        <v-btn color="primary" type="submit" :loading="busy">Sign in</v-btn>
      </form>
    </v-card>
  </WorkspaceFrame>
</template>
