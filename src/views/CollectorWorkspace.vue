<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import PaymentLedger from '@/components/PaymentLedger.vue'
import RecordPaymentDialog from '@/components/RecordPaymentDialog.vue'
import WorkspaceFrame from '@/components/WorkspaceFrame.vue'
import { supabase } from '@/lib/supabase'
import { money, type Borrower, type Payment } from '@/stores/loanSchedule'
import {
  accountsFromRows,
  borrowerColumns,
  borrowerFromRow,
  installmentColumns,
  listRows,
  paymentColumns,
  paymentFromRow,
  postPayment,
  type BorrowerRow,
  type Collector,
  type InstallmentRow,
  type PaymentRow,
} from '@/stores/supabaseLending'

const props = defineProps<{ collector: Collector }>()
if (!supabase) throw new Error('Supabase configuration is required.')
const client = supabase
const state = shallowRef<{
  borrowers: Borrower[]
  installments: InstallmentRow[]
  payments: Payment[]
}>()
const search = ref('')
const recordingId = ref('')
const receipt = ref('')
const loading = ref(false)
const error = ref('')
let lastRefresh = 0

const accounts = computed(() =>
  state.value ? accountsFromRows(state.value.borrowers, state.value.installments) : [],
)
const assigned = computed(() => accounts.value.filter((account) => account.next))
const recording = computed(() => assigned.value.find((item) => item.id === recordingId.value))
const matching = computed(() => {
  const query = search.value.trim().toLowerCase()
  return query
    ? assigned.value.filter((item) =>
        [item.name, item.id, item.address, item.phone].some((field) =>
          field.toLowerCase().includes(query),
        ),
      )
    : assigned.value
})
const history = computed(() => {
  const names = new Map(accounts.value.map((account) => [account.id, account.name]))
  return [...(state.value?.payments ?? [])]
    .reverse()
    .map((item) => ({ ...item, borrowerName: names.get(item.borrowerId) }))
})
const cashCollected = computed(() =>
  history.value.reduce((sum, item) => sum + (item.method === 'cash' ? item.amount : 0), 0),
)
const collectorName = (id: string) => (id === props.collector.id ? props.collector.name : id)

async function refresh() {
  const request = ++lastRefresh
  const collectorId = props.collector.id
  loading.value = true
  error.value = ''
  try {
    const [borrowers, installments, payments] = await Promise.all([
      listRows<BorrowerRow>(client, 'borrowers', borrowerColumns, 'disbursed_on', {
        column: 'collector_id',
        value: collectorId,
      }),
      listRows<InstallmentRow>(
        client,
        'installments',
        `${installmentColumns},borrowers!inner(id)`,
        'period',
        {
          column: 'borrowers.collector_id',
          value: collectorId,
        },
      ),
      listRows<PaymentRow>(client, 'payments', paymentColumns, 'date', {
        column: 'recorded_by',
        value: collectorId,
      }),
    ])
    if (request === lastRefresh) {
      state.value = {
        borrowers: borrowers.map(borrowerFromRow),
        installments,
        payments: payments.map(paymentFromRow),
      }
    }
  } catch (issue) {
    if (request === lastRefresh)
      error.value = `Could not refresh the workspace. ${(issue as Error).message}`
  } finally {
    if (request === lastRefresh) loading.value = false
  }
}

onMounted(refresh)

function recordPayment(payment: Omit<Payment, 'id'>) {
  return postPayment(client, payment)
}

function paymentSaved(id: string) {
  receipt.value = id
  recordingId.value = ''
  void refresh()
}
</script>

<template>
  <WorkspaceFrame title="Collector" :subtitle="`${collector.name} · ${collector.id}`" :demo="false">
    <template #header>
      <v-btn variant="text" :loading="loading" @click="refresh">Refresh</v-btn>
      <slot name="header" />
    </template>
    <slot />
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="!state && loading" indeterminate aria-label="Loading workspace" />
    <template v-if="state">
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
          >Cash collected<strong>{{ money(cashCollected) }}</strong></v-card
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
          label="Search assigned borrowers"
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
        <PaymentLedger :entries="history" :resolve-collector-name="collectorName"
      /></v-card>
      <RecordPaymentDialog
        v-if="recording"
        :account="recording"
        :collector-id="collector.id"
        :record-payment="recordPayment"
        @close="recordingId = ''"
        @saved="paymentSaved"
      />
    </template>
  </WorkspaceFrame>
</template>
