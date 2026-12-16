<script setup lang="ts">
import { computed, ref } from 'vue'
import PaymentLedger from './PaymentLedger.vue'
import { useAdminLending } from '@/stores/adminLending'
import { cents, money, today } from '@/stores/loanSchedule'

const emit = defineEmits<{ borrower: [id: string] }>()
const lending = useAdminLending()
const { collectorName } = lending
const reportDate = ref(today())
const names = computed(() => new Map(lending.accounts.map((item) => [item.id, item.name])))
const due = computed(() => {
  const paidByInstallment = new Map<string, number>()
  for (const payment of lending.state.payments) {
    if (payment.date <= reportDate.value) {
      paidByInstallment.set(
        payment.installmentId,
        (paidByInstallment.get(payment.installmentId) ?? 0) + payment.amount,
      )
    }
  }
  return lending.accounts.flatMap((account) =>
    account.installments
      .filter((item) => item.due === reportDate.value)
      .map((installment) => ({
        account,
        installment,
        remaining: Math.max(0, installment.amount - (paidByInstallment.get(installment.id) ?? 0)),
      })),
  )
})
const received = computed(() =>
  lending.state.payments
    .filter((item) => item.date === reportDate.value)
    .map((item) => ({ ...item, borrowerName: names.value.get(item.borrowerId) })),
)
const pending = computed(() => lending.state.reports.filter((item) => item.status === 'Pending'))
const reviewed = computed(() =>
  lending.state.reports.filter((item) => item.status !== 'Pending').reverse(),
)
const outstanding = computed(() =>
  lending.accounts
    .flatMap((account) =>
      account.installments
        .filter((item) => item.remaining)
        .map((installment) => ({ account, installment })),
    )
    .sort((a, b) => a.installment.due.localeCompare(b.installment.due)),
)
const overdue = computed(() =>
  outstanding.value.filter(({ installment }) => installment.status === 'Overdue'),
)
const upcoming = computed(() =>
  outstanding.value.filter(({ installment }) => installment.status === 'Upcoming'),
)
const queue = ref('Overdue')
const review = ref<(typeof pending.value)[number]>()
const reviewing = ref(false)
const approval = ref('')
const note = ref('')
const decision = ref('Approve')
const error = ref('')
const message = ref('')
const saving = ref(false)

function start(item: NonNullable<typeof review.value>) {
  review.value = item
  approval.value = (item.amount / 100).toFixed(2)
  note.value = ''
  error.value = ''
  decision.value = 'Approve'
  reviewing.value = true
}

async function save() {
  if (!review.value || saving.value) return
  saving.value = true
  error.value = ''
  try {
    await lending.reviewReport(
      review.value.id,
      decision.value === 'Approve' ? { amount: cents(approval.value) } : { note: note.value },
    )
    message.value =
      decision.value === 'Approve'
        ? 'GCash payment approved and recorded.'
        : 'GCash report rejected.'
    reviewing.value = false
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <v-alert
    v-if="message"
    type="success"
    variant="tonal"
    class="mb-4"
    closable
    @click:close="message = ''"
    >{{ message }}</v-alert
  >
  <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
    <div class="workspace__toolbar">
      <h2>Daily collections</h2>
      <v-text-field
        v-model="reportDate"
        label="Report date"
        type="date"
        variant="outlined"
        density="compact"
        hide-details
        style="flex: 0 1 13rem"
      />
    </div>
    <div class="workspace__metrics">
      <v-card class="workspace__metric" variant="tonal"
        >Scheduled<strong>{{
          money(due.reduce((sum, item) => sum + item.installment.amount, 0))
        }}</strong></v-card
      >
      <v-card class="workspace__metric" variant="tonal"
        >Received that day<strong>{{
          money(received.reduce((sum, item) => sum + item.amount, 0))
        }}</strong></v-card
      >
      <v-card class="workspace__metric" variant="tonal"
        >Still due at end of day<strong>{{
          money(due.reduce((sum, item) => sum + item.installment.remaining, 0))
        }}</strong></v-card
      >
    </div>
    <h3 class="mb-2">Due on {{ reportDate || 'the selected date' }}</h3>
    <p v-if="!due.length" class="text-medium-emphasis">No installments due on this date.</p>
    <v-table v-else class="workspace-table">
      <thead>
        <tr>
          <th scope="col">Borrower</th>
          <th scope="col">Collector</th>
          <th scope="col">Scheduled</th>
          <th scope="col">Outstanding on date</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ account, installment, remaining } in due" :key="installment.id">
          <td>
            <v-btn
              variant="text"
              color="primary"
              class="px-0"
              @click="emit('borrower', account.id)"
              >{{ account.name }}</v-btn
            >
          </td>
          <td>{{ collectorName(account.collectorId) }}</td>
          <td>{{ money(installment.amount) }}</td>
          <td>{{ money(remaining) }}</td>
        </tr>
      </tbody>
    </v-table>
    <h3 class="mt-4 mb-2">Payments received</h3>
    <PaymentLedger :entries="received" />
  </v-card>

  <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
    <h2 class="mb-3">
      GCash review <v-chip color="warning" size="small">{{ pending.length }} pending</v-chip>
    </h2>
    <p v-if="!pending.length" class="text-medium-emphasis">No reports awaiting review.</p>
    <v-table v-else class="workspace-table">
      <thead>
        <tr>
          <th scope="col">Borrower</th>
          <th scope="col">Installment due</th>
          <th scope="col">Submitted</th>
          <th scope="col">Reference</th>
          <th scope="col">Reported amount</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in pending" :key="item.id">
          <td>{{ names.get(item.borrowerId) }}</td>
          <td>
            {{
              lending.accounts
                .find((account) => account.id === item.borrowerId)
                ?.installments.find((installment) => installment.id === item.installmentId)?.due
            }}
          </td>
          <td>{{ item.submitted }}</td>
          <td>{{ item.reference }}</td>
          <td>{{ money(item.amount) }}</td>
          <td>
            <v-btn size="small" color="primary" variant="tonal" @click="start(item)">Review</v-btn>
          </td>
        </tr>
      </tbody>
    </v-table>
    <template v-if="reviewed.length">
      <h3 class="mt-4 mb-2">Review history</h3>
      <v-table class="workspace-table">
        <thead>
          <tr>
            <th scope="col">Borrower</th>
            <th scope="col">Reference</th>
            <th scope="col">Status</th>
            <th scope="col">Verified amount / reason</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in reviewed" :key="item.id">
            <td>{{ names.get(item.borrowerId) }}</td>
            <td>{{ item.reference }}</td>
            <td>{{ item.status }}</td>
            <td>
              {{ item.approvedAmount === undefined ? item.note : money(item.approvedAmount) }}
            </td>
          </tr>
        </tbody>
      </v-table>
    </template>
  </v-card>

  <v-card class="workspace__panel" variant="outlined" rounded="xl">
    <div class="workspace__toolbar">
      <h2>Outstanding installments</h2>
      <v-select
        v-model="queue"
        :items="['Overdue', 'Upcoming']"
        label="Schedule filter"
        variant="outlined"
        density="compact"
        hide-details
        style="flex: 0 1 13rem"
      />
    </div>
    <p class="mb-3">
      {{ overdue.length }} overdue ·
      {{ money(overdue.reduce((sum, item) => sum + item.installment.remaining, 0)) }} outstanding
    </p>
    <v-table
      v-if="(queue === 'Overdue' ? overdue : upcoming).length"
      class="workspace-table"
      height="420"
      fixed-header
    >
      <thead>
        <tr>
          <th scope="col">Borrower</th>
          <th scope="col">Due date</th>
          <th scope="col">Remaining</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="{ account, installment } in queue === 'Overdue' ? overdue : upcoming"
          :key="installment.id"
        >
          <td>
            <v-btn
              variant="text"
              color="primary"
              class="px-0"
              @click="emit('borrower', account.id)"
              >{{ account.name }}</v-btn
            >
          </td>
          <td>{{ installment.due }}</td>
          <td>{{ money(installment.remaining) }}</td>
        </tr>
      </tbody>
    </v-table>
    <p v-else class="text-medium-emphasis">No {{ queue.toLowerCase() }} installments.</p>
  </v-card>

  <v-dialog
    v-model="reviewing"
    :persistent="saving"
    max-width="500"
    aria-labelledby="gcash-review-heading"
  >
    <v-card v-if="review" rounded="xl">
      <form @submit.prevent="save">
        <v-card-text class="pa-6">
          <h2 id="gcash-review-heading">Review GCash payment</h2>
          <p class="mb-4">
            {{ names.get(review.borrowerId) }} · {{ review.reference }} · {{ money(review.amount) }}
          </p>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <v-select
            v-model="decision"
            :items="['Approve', 'Reject']"
            label="Decision"
            variant="outlined"
          />
          <v-text-field
            v-if="decision === 'Approve'"
            v-model="approval"
            label="Verified amount"
            prefix="₱"
            type="number"
            min="0.01"
            :max="review.amount / 100"
            step="0.01"
            variant="outlined"
            required
          />
          <v-textarea
            v-else
            v-model="note"
            label="Reason for rejection"
            variant="outlined"
            rows="3"
            required
          />
        </v-card-text>
        <v-card-actions class="justify-end px-6 pb-5"
          ><v-btn variant="text" :disabled="saving" @click="reviewing = false">Cancel</v-btn
          ><v-btn
            type="submit"
            :loading="saving"
            :color="decision === 'Approve' ? 'primary' : 'error'"
            variant="flat"
            >{{ decision }} report</v-btn
          ></v-card-actions
        >
      </form>
    </v-card>
  </v-dialog>
</template>
