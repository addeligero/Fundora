<script setup lang="ts">
import type { SupabaseClient } from '@supabase/supabase-js'
import WorkspaceAccess from '@/components/WorkspaceAccess.vue'
import type { Collector } from '@/stores/supabaseLending'
import CollectorWorkspace from './CollectorWorkspace.vue'

async function authorize(client: SupabaseClient, userId: string): Promise<Collector | null> {
  const { data, error } = await client
    .from('collectors')
    .select('id,name')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}
</script>

<template>
  <WorkspaceAccess
    title="Collector"
    subtitle="Sign in to view assigned borrowers and record collections."
    role="collector"
    :authorize="authorize"
    v-slot="{ access, busy, error, signOut }"
  >
    <CollectorWorkspace :key="access.id" :collector="access">
      <template #header>
        <v-btn variant="text" :loading="busy" @click="signOut">Sign out</v-btn>
      </template>
      <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    </CollectorWorkspace>
  </WorkspaceAccess>
</template>
