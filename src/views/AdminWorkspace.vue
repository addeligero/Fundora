<script setup lang="ts">
import { computed, onMounted, provide, ref } from 'vue'
import AdminBorrowers from '@/components/AdminBorrowers.vue'
import AdminCollections from '@/components/AdminCollections.vue'
import AdminInvestors from '@/components/AdminInvestors.vue'
import WorkspaceFrame from '@/components/WorkspaceFrame.vue'
import { supabase } from '@/lib/supabase'
import { adminLendingKey, createAdminLending } from '@/stores/adminLending'
import { money } from '@/stores/loanSchedule'

if (!supabase) throw new Error('Supabase configuration is required.')
const lending = createAdminLending(supabase)
provide(adminLendingKey, lending)
onMounted(lending.refresh)
const tab = ref('Dashboard')
const borrowerId = ref('')
const pending = computed(
  () => lending.state.reports.filter((report) => report.status === 'Pending').length,
)
const activeInvestors = computed(() => lending.state.investors.filter((item) => item.active))
const recent = computed(() => lending.accounts.slice(-5).reverse())
const topInvestors = computed(() =>
  [...activeInvestors.value].sort((a, b) => b.amount - a.amount).slice(0, 5),
)
const metrics = computed(() => [
  {
    label: 'Principal outstanding',
    value: money(lending.accounts.reduce((sum, account) => sum + account.balance, 0)),
  },
  {
    label: 'Open loans',
    value: lending.accounts.filter((account) => account.status !== 'Completed').length,
  },
  {
    label: 'Overdue accounts',
    value: lending.accounts.filter((account) => account.status === 'Overdue').length,
  },
  { label: 'Active investors', value: activeInvestors.value.length },
  {
    label: 'Investor capital',
    value: money(activeInvestors.value.reduce((sum, item) => sum + item.amount, 0)),
  },
])

function openBorrower(id: string) {
  borrowerId.value = id
  tab.value = 'Borrowers'
}
</script>

<template>
  <WorkspaceFrame
    title="Administrator"
    subtitle="Manage borrowers, investor shares, and collections."
    :demo="false"
  >
    <template #header>
      <v-btn variant="text" :loading="lending.loading" @click="lending.refresh">Refresh</v-btn>
      <slot name="header" />
    </template>
    <slot />
    <v-alert v-if="lending.error" type="error" variant="tonal" class="mb-4">
      {{ lending.error }}
    </v-alert>
    <v-progress-linear
      v-if="!lending.ready && lending.loading"
      indeterminate
      aria-label="Loading workspace"
    />
    <template v-if="lending.ready">
      <v-tabs v-model="tab" color="primary" class="mb-6" aria-label="Administrator sections">
        <v-tab value="Dashboard">Dashboard</v-tab><v-tab value="Borrowers">Borrowers</v-tab
        ><v-tab value="Investors">Investors</v-tab>
        <v-tab value="Collections"
          >Collections
          <v-chip v-if="pending" size="x-small" color="warning" class="ml-2">{{
            pending
          }}</v-chip></v-tab
        >
      </v-tabs>
      <v-autocomplete
        :model-value="null"
        :items="
          lending.accounts.map((item) => ({
            title: `${item.name} · ${item.id} · ${item.phone}`,
            value: item.id,
          }))
        "
        label="Find a borrower"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        density="comfortable"
        @update:model-value="$event && openBorrower($event)"
      />
      <template v-if="tab === 'Dashboard'">
        <div class="workspace__metrics">
          <v-card
            v-for="metric in metrics"
            :key="metric.label"
            class="workspace__metric"
            variant="tonal"
            >{{ metric.label }}<strong>{{ metric.value }}</strong></v-card
          >
        </div>
        <v-row>
          <v-col cols="12" md="7">
            <v-card class="workspace__panel" variant="outlined" rounded="xl" height="100%">
              <h2 class="mb-3">Recent borrowers</h2>
              <div
                v-for="borrower in recent"
                :key="borrower.id"
                class="d-flex justify-space-between align-center flex-wrap ga-2 py-1"
              >
                <v-btn
                  color="primary"
                  variant="text"
                  class="px-0"
                  @click="openBorrower(borrower.id)"
                  >{{ borrower.name }}</v-btn
                ><span>{{ borrower.status }}</span>
              </div>
            </v-card>
          </v-col>
          <v-col cols="12" md="5">
            <v-card class="workspace__panel" variant="outlined" rounded="xl" height="100%">
              <h2 class="mb-3">Top investors</h2>
              <div
                v-for="item in topInvestors"
                :key="item.id"
                class="d-flex justify-space-between flex-wrap ga-2 py-2"
              >
                <span>{{ item.name }}</span
                ><strong>{{ money(item.amount) }}</strong>
              </div>
            </v-card>
          </v-col>
        </v-row>
      </template>
      <AdminBorrowers v-else-if="tab === 'Borrowers'" v-model="borrowerId" />
      <AdminInvestors v-else-if="tab === 'Investors'" />
      <AdminCollections v-else @borrower="openBorrower" />
    </template>
  </WorkspaceFrame>
</template>
