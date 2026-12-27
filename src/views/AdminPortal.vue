<script setup lang="ts">
import type { SupabaseClient } from '@supabase/supabase-js'
import WorkspaceAccess from '@/components/WorkspaceAccess.vue'
import AdminWorkspace from './AdminWorkspace.vue'

async function authorize(client: SupabaseClient) {
  const { data, error } = await client.rpc('fundora_is_admin')
  if (error) throw error
  return data === true ? true : null
}
</script>

<template>
  <WorkspaceAccess
    title="Administrator"
    subtitle="Sign in to manage Fundora."
    role="administrator"
    :authorize="authorize"
    v-slot="{ busy, error, signOut }"
  >
    <AdminWorkspace>
      <template #header>
        <v-btn variant="text" :loading="busy" @click="signOut">Sign out</v-btn>
      </template>
      <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    </AdminWorkspace>
  </WorkspaceAccess>
</template>
