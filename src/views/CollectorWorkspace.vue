<script setup lang="ts">
import { computed, ref } from 'vue'
import PaymentLedger from '@/components/PaymentLedger.vue'
import RecordPaymentDialog from '@/components/RecordPaymentDialog.vue'
import WorkspaceFrame from '@/components/WorkspaceFrame.vue'
import { demoCollectorId, useLending } from '@/stores/lending'
import { money } from '@/stores/loanSchedule'
import { collectorName } from '@/stores/seedLoans'

const lending = useLending()
const search = ref('')
const recordingId = ref('')
const receipt = ref('')
const accounts = computed(() => lending.accounts.filter((account) => account.next))
const assigned = computed(() =>
  accounts.value.filter((account) => account.collectorId === demoCollectorId),
)
const recording = computed(() => lending.accounts.find((item) => item.id === recordingId.value))
const matching = computed(() => {
  const query = search.value.trim().toLowerCase()
  return query
    ? accounts.value.filter((item) =>
        [item.name, item.id, item.address, item.phone].some((field) =>
          field.toLowerCase().includes(query),
        ),
      )
    : assigned.value
})
const history = computed(() => {
  const names = new Map(lending.accounts.map((account) => [account.id, account.name]))
  return lending.state.payments
    .filter((item) => item.recordedBy === demoCollectorId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => ({ ...item, borrowerName: names.get(item.borrowerId) }))
})

function paymentSaved(id: string) {
  receipt.value = id
  recordingId.value = ''
}
</script>

<template>
  <WorkspaceFrame
    title="Collector"
    :subtitle="`${collectorName(demoCollectorId)} · ${demoCollectorId}`"
  >
    <div class="workspace__metrics">
      <v-card class="workspace__metric" variant="tonal"
        >Assigned accounts<strong>{{ assigned.length }}</strong></v-card
      >
      <v-card class="workspace__metric" variant="tonal"
        >Overdue accounts<strong>{{
          assigned.filter((item) => item.status === 'Overdue').length
        }}</strong></v-card
      >
      <v-card class="workspace__metric" variant="tonal"
        >Assigned principal outstanding<strong>{{
          money(assigned.reduce((sum, item) => sum + item.balance, 0))
        }}</strong></v-card
      >
      <v-card class="workspace__metric" variant="tonal"
        >Cash collected<strong>{{
          money(history.reduce((sum, item) => sum + item.amount, 0))
        }}</strong></v-card
      >
    </div>
    <v-alert
      v-if="receipt"
      type="success"
      variant="tonal"
      class="mb-4"
      closable
      @click:close="receipt = ''"
      >Payment recorded. Receipt {{ receipt }} saved.</v-alert
    >
    <v-card class="workspace__panel mb-4" rounded="xl" variant="outlined">
      <h2 class="mb-3">{{ search.trim() ? 'Borrower search results' : 'Assigned borrowers' }}</h2>
      <v-text-field
        v-model="search"
        label="Search any borrower with an open loan"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        density="comfortable"
      />
      <p v-if="!matching.length" class="text-medium-emphasis">No borrowers found.</p>
      <v-table v-else class="workspace-table">
        <thead>
          <tr>
            <th scope="col">Borrower</th>
            <th scope="col">Contact</th>
            <th scope="col">Assigned collector</th>
            <th scope="col">Next outstanding installment</th>
            <th scope="col">Status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in matching" :key="item.id">
            <td>{{ item.name }} · {{ item.id }}</td>
            <td>{{ item.phone }} · {{ item.address }}</td>
            <td>{{ collectorName(item.collectorId) }}</td>
            <td>{{ item.next?.due }} · {{ money(item.next?.remaining ?? 0) }}</td>
            <td>{{ item.status }}</td>
            <td>
              <v-btn
                size="small"
                variant="tonal"
                color="primary"
                :aria-label="`Record cash for ${item.name}`"
                @click="recordingId = item.id"
                >Record cash</v-btn
              >
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
    <v-card class="workspace__panel" rounded="xl" variant="outlined"
      ><h2 class="mb-3">My collection receipts</h2>
      <PaymentLedger :entries="history"
    /></v-card>
    <RecordPaymentDialog
      v-if="recording"
      :account="recording"
      :collector-id="demoCollectorId"
      @close="recordingId = ''"
      @saved="paymentSaved"
    />
  </WorkspaceFrame>
</template>
