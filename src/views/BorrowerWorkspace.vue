<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GCashInstructions from '@/components/GCashInstructions.vue'
import InstallmentTable from '@/components/InstallmentTable.vue'
import PaymentLedger from '@/components/PaymentLedger.vue'
import WorkspaceFrame from '@/components/WorkspaceFrame.vue'
import { demoBorrowerId, useLending } from '@/stores/lending'
import { cents, money } from '@/stores/loanSchedule'

const lending = useLending()
const tab = ref('Overview')
const account = computed(() => lending.accounts.find((item) => item.id === demoBorrowerId))
const reports = computed(() =>
  lending.state.reports.filter((item) => item.borrowerId === demoBorrowerId).reverse(),
)
const history = computed(() =>
  lending.state.payments
    .filter((item) => item.borrowerId === demoBorrowerId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => ({ ...item, borrowerName: account.value?.name })),
)
const reportable = computed(
  () =>
    account.value?.installments.filter(
      (item) =>
        item.remaining &&
        !reports.value.some(
          (report) => report.status === 'Pending' && report.installmentId === item.id,
        ),
    ) ?? [],
)
const installmentId = ref('')
const installment = computed(() => reportable.value.find((item) => item.id === installmentId.value))
const amount = ref('')
const reference = ref('')
const error = ref('')
const success = ref(false)
const officeDetails = import.meta.env.VITE_LENDING_OFFICE_DETAILS as string | undefined

watch(
  reportable,
  (items) => {
    if (!items.some((item) => item.id === installmentId.value))
      installmentId.value = items[0]?.id ?? ''
  },
  { immediate: true },
)
watch(
  installment,
  (item) => {
    amount.value = item ? (item.remaining / 100).toFixed(2) : ''
  },
  { immediate: true },
)

function submit() {
  error.value = ''
  success.value = false
  try {
    lending.submitReport(installmentId.value, cents(amount.value), reference.value)
    reference.value = ''
    success.value = true
  } catch (issue) {
    error.value = (issue as Error).message
  }
}
</script>

<template>
  <WorkspaceFrame
    title="Borrower"
    :subtitle="account ? `${account.name} · ${account.id}` : 'Loan overview'"
  >
    <v-alert v-if="!account" type="warning" variant="tonal"
      >The sample borrower account is unavailable.</v-alert
    >
    <template v-else>
      <v-tabs v-model="tab" color="primary" class="mb-6" aria-label="Borrower sections">
        <v-tab
          v-for="item in ['Overview', 'Schedule', 'Agreement', 'GCash', 'Pay at office']"
          :key="item"
          :value="item"
          >{{ item }}</v-tab
        >
      </v-tabs>
      <template v-if="tab === 'Overview'">
        <div class="workspace__metrics">
          <v-card class="workspace__metric" variant="tonal"
            >Original principal<strong>{{ money(account.principal) }}</strong></v-card
          >
          <v-card class="workspace__metric" variant="tonal"
            >Principal outstanding<strong>{{ money(account.balance) }}</strong></v-card
          >
          <v-card class="workspace__metric" variant="tonal"
            >Installments paid<strong
              >{{ account.installments.filter((item) => item.status === 'Paid').length }} /
              {{ account.installments.length }}</strong
            ></v-card
          >
        </div>
        <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
          <h2 class="mb-2">
            {{
              account.next
                ? account.next.status === 'Overdue'
                  ? 'Overdue installment'
                  : 'Next installment'
                : 'Loan completed'
            }}
          </h2>
          <template v-if="account.next"
            ><p>{{ account.next.due }} · {{ money(account.next.remaining) }} remaining</p>
            <div class="d-flex flex-wrap ga-2 mt-4">
              <v-btn color="primary" @click="tab = 'GCash'">Report GCash payment</v-btn
              ><v-btn variant="outlined" @click="tab = 'Pay at office'">Pay at office</v-btn>
            </div></template
          >
        </v-card>
        <v-card class="workspace__panel" variant="outlined" rounded="xl"
          ><h2 class="mb-3">Payment history</h2>
          <PaymentLedger :entries="history"
        /></v-card>
      </template>
      <v-card
        v-else-if="tab === 'Schedule'"
        class="workspace__panel"
        variant="outlined"
        rounded="xl"
        ><h2 class="mb-3">Payment schedule</h2>
        <InstallmentTable :installments="account.installments"
      /></v-card>
      <v-card
        v-else-if="tab === 'Agreement'"
        class="workspace__panel"
        variant="outlined"
        rounded="xl"
        ><h2 class="mb-3">Loan agreement</h2>
        <p class="workspace__agreement">{{ account.agreement }}</p></v-card
      >
      <template v-else-if="tab === 'GCash'">
        <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
          <h2 class="mb-3">Report a GCash payment</h2>
          <GCashInstructions v-if="account.next" :amount="money(account.next.remaining)" />
          <v-alert v-if="success" type="success" variant="tonal" class="mt-4"
            >Report submitted for administrator review.</v-alert
          >
          <v-alert v-if="error" type="error" variant="tonal" class="mt-4">{{ error }}</v-alert>
          <form v-if="reportable.length" class="mt-4" @submit.prevent="submit">
            <div class="workspace__fields">
              <v-select
                v-model="installmentId"
                :items="
                  reportable.map((item) => ({
                    title: `#${item.period} · ${item.due} · ${money(item.remaining)}`,
                    value: item.id,
                  }))
                "
                label="Installment"
                variant="outlined"
              />
              <v-text-field
                v-model="amount"
                label="Amount paid"
                prefix="₱"
                type="number"
                min="0.01"
                :max="installment && installment.remaining / 100"
                step="0.01"
                variant="outlined"
                required
              />
              <v-text-field
                v-model="reference"
                label="GCash receipt reference"
                variant="outlined"
                minlength="6"
                maxlength="40"
                required
              />
            </div>
            <v-btn type="submit" color="primary">Submit report</v-btn>
          </form>
          <p v-else class="mt-3 text-medium-emphasis">
            {{
              account.next
                ? 'All unpaid installments already have a report awaiting review.'
                : 'This loan has no unpaid installments.'
            }}
          </p>
        </v-card>
        <v-card class="workspace__panel" variant="outlined" rounded="xl">
          <h2 class="mb-3">Submission history</h2>
          <p v-if="!reports.length" class="text-medium-emphasis">No GCash reports submitted.</p>
          <v-table v-else class="workspace-table">
            <thead>
              <tr>
                <th scope="col">Submitted</th>
                <th scope="col">Reference</th>
                <th scope="col">Reported</th>
                <th scope="col">Status</th>
                <th scope="col">Review details</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in reports" :key="item.id">
                <td>{{ item.submitted }}</td>
                <td>{{ item.reference }}</td>
                <td>{{ money(item.amount) }}</td>
                <td>{{ item.status }}</td>
                <td>
                  {{
                    item.approvedAmount === undefined
                      ? item.note || '—'
                      : `${money(item.approvedAmount)} verified`
                  }}
                </td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
      </template>
      <v-card v-else class="workspace__panel" variant="outlined" rounded="xl">
        <h2 class="mb-3">Pay at the office</h2>
        <p v-if="account.next" class="mb-3">
          Next amount due <strong>{{ money(account.next.remaining) }}</strong> ·
          {{ account.next.due }}
        </p>
        <p>
          Present borrower ID <strong>{{ account.id }}</strong> to the cashier, and keep the receipt
          once the payment is recorded.
        </p>
        <p class="mt-3 text-medium-emphasis workspace__agreement">
          {{ officeDetails || 'Office contact details are unavailable in this demo.' }}
        </p>
      </v-card>
    </template>
  </WorkspaceFrame>
</template>
