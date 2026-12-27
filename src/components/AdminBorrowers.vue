<script setup lang="ts">
import { computed, ref } from 'vue'
import InstallmentTable from './InstallmentTable.vue'
import GCashInstructions from './GCashInstructions.vue'
import PaymentLedger from './PaymentLedger.vue'
import RecordPaymentDialog from './RecordPaymentDialog.vue'
import { useAdminLending } from '@/stores/adminLending'
import { agreementText, cents, money, schedules, today, type Schedule } from '@/stores/loanSchedule'

const selectedId = defineModel<string>({ required: true })
const lending = useAdminLending()
const { collectorName } = lending
const search = ref('')
const status = ref('All statuses')
const adding = ref(false)
const addingCollector = ref(false)
const collectorNameInput = ref('')
const collectorUserId = ref('')
const collectorError = ref('')
const saving = ref(false)
const recording = ref('')
const showingQR = ref(false)
const receipt = ref('')
const error = ref('')
const freshForm = () => ({
  name: '',
  phone: '',
  email: '',
  address: '',
  gcashNumber: '',
  amount: '',
  disbursedOn: today(),
  schedule: 'monthly' as Schedule,
  months: '6',
  collectorId: lending.state.collectors[0]?.id ?? '',
  userId: '',
  agreement: '',
})
const form = ref(freshForm())
const account = computed(() => lending.accounts.find((item) => item.id === selectedId.value))
const history = computed(() =>
  lending.state.payments
    .filter((item) => item.borrowerId === selectedId.value)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => ({ ...item, borrowerName: account.value?.name })),
)
const accounts = computed(() => {
  const query = search.value.trim().toLowerCase()
  return lending.accounts.filter(
    (item) =>
      (status.value === 'All statuses' || status.value === item.status) &&
      [item.id, item.name, item.phone, item.email, item.address].some((field) =>
        field.toLowerCase().includes(query),
      ),
  )
})

async function save() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  const { amount, months, ...details } = form.value
  try {
    selectedId.value = await lending.addBorrower({
      ...details,
      principal: cents(amount),
      months: Number(months),
    })
    adding.value = false
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    saving.value = false
  }
}

function openCollectorForm() {
  collectorNameInput.value = ''
  collectorUserId.value = ''
  collectorError.value = ''
  addingCollector.value = true
}

async function saveCollector() {
  if (saving.value) return
  saving.value = true
  collectorError.value = ''
  try {
    await lending.addCollector(collectorNameInput.value, collectorUserId.value)
    addingCollector.value = false
  } catch (issue) {
    collectorError.value = (issue as Error).message
  } finally {
    saving.value = false
  }
}

function openForm() {
  form.value = freshForm()
  error.value = ''
  adding.value = true
}

function returnToBorrowers() {
  selectedId.value = ''
  receipt.value = ''
}

function paymentSaved(id: string) {
  receipt.value = id
  recording.value = ''
}
</script>

<template>
  <template v-if="account">
    <v-btn variant="text" prepend-icon="mdi-arrow-left" class="mb-3" @click="returnToBorrowers"
      >All borrowers</v-btn
    >
    <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
      <div class="workspace__toolbar">
        <div>
          <h2>{{ account.name }}</h2>
          <p class="text-medium-emphasis">{{ account.id }} · {{ account.status }}</p>
        </div>
        <div v-if="account.next" class="d-flex flex-wrap ga-2">
          <v-btn variant="outlined" prepend-icon="mdi-qrcode" @click="showingQR = true"
            >GCash details</v-btn
          >
          <v-btn color="primary" @click="recording = account.next.id">Record payment</v-btn>
        </div>
      </div>
      <p>
        {{ account.phone }}<template v-if="account.email"> · {{ account.email }}</template> ·
        {{ account.address }}
      </p>
      <p v-if="account.gcashNumber">Borrower GCash number: {{ account.gcashNumber }}</p>
      <p class="mt-2">
        {{ money(account.principal) }} disbursed {{ account.disbursedOn }} ·
        {{ account.months }} months · {{ account.schedule }} ·
        {{ collectorName(account.collectorId) }}
      </p>
      <p class="mt-1">
        <strong>Outstanding principal {{ money(account.balance) }}</strong>
      </p>
    </v-card>
    <v-alert v-if="receipt" type="success" variant="tonal" class="mb-4"
      >Payment recorded. Receipt {{ receipt }}.</v-alert
    >
    <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl">
      <h2 class="mb-3">Payment schedule</h2>
      <InstallmentTable
        :key="account.id"
        :installments="account.installments"
        recordable
        @record="recording = $event.id"
      />
    </v-card>
    <v-card class="workspace__panel mb-4" variant="outlined" rounded="xl"
      ><h2 class="mb-3">Payment history</h2>
      <PaymentLedger :entries="history"
    /></v-card>
    <v-card class="workspace__panel" variant="outlined" rounded="xl"
      ><h2 class="mb-3">Loan agreement</h2>
      <p class="workspace__agreement">{{ account.agreement }}</p></v-card
    >
    <RecordPaymentDialog
      v-if="recording"
      :account="account"
      :installment-id="recording"
      :record-payment="lending.recordPayment"
      @close="recording = ''"
      @saved="paymentSaved"
    />
    <v-dialog v-model="showingQR" max-width="460" aria-labelledby="gcash-details-heading">
      <v-card rounded="xl"
        ><v-card-text class="pa-6"
          ><h2 id="gcash-details-heading" class="mb-3">GCash payment details</h2>
          <GCashInstructions live :amount="account.next ? money(account.next.remaining) : undefined"
        /></v-card-text>
        <v-card-actions class="justify-end px-6 pb-5"
          ><v-btn variant="text" @click="showingQR = false">Close</v-btn></v-card-actions
        >
      </v-card>
    </v-dialog>
  </template>

  <v-card v-else class="workspace__panel" variant="outlined" rounded="xl">
    <div class="workspace__toolbar">
      <h2>Borrowers</h2>
      <div class="d-flex flex-wrap ga-2">
        <v-btn variant="outlined" @click="openCollectorForm">Add collector</v-btn>
        <v-btn
          color="primary"
          prepend-icon="mdi-account-plus-outline"
          :disabled="!lending.state.collectors.length"
          @click="openForm"
        >
          Add borrower
        </v-btn>
      </div>
    </div>
    <p v-if="!lending.state.collectors.length" class="mb-4">
      Add a collector before creating a loan.
    </p>
    <div class="workspace__fields">
      <v-text-field
        v-model="search"
        label="Search borrowers"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        density="comfortable"
      />
      <v-select
        v-model="status"
        label="Loan status"
        :items="['All statuses', 'Active', 'Overdue', 'Completed']"
        variant="outlined"
        density="comfortable"
      />
    </div>
    <v-table v-if="accounts.length" class="workspace-table">
      <thead>
        <tr>
          <th scope="col">Borrower</th>
          <th scope="col">Principal</th>
          <th scope="col">Schedule</th>
          <th scope="col">Collector</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in accounts" :key="item.id">
          <td>
            <v-btn variant="text" color="primary" class="px-0" @click="selectedId = item.id">{{
              item.name
            }}</v-btn>
            <span class="text-medium-emphasis">{{ item.id }}</span>
          </td>
          <td>{{ money(item.principal) }}</td>
          <td>{{ item.schedule }}</td>
          <td>{{ collectorName(item.collectorId) }}</td>
          <td>{{ item.status }}</td>
        </tr>
      </tbody>
    </v-table>
    <p v-else class="text-medium-emphasis">No borrowers match your search.</p>
  </v-card>

  <v-dialog
    v-model="addingCollector"
    :persistent="saving"
    max-width="460"
    aria-labelledby="collector-form-heading"
  >
    <v-card rounded="xl">
      <form @submit.prevent="saveCollector">
        <v-card-text class="pa-6">
          <h2 id="collector-form-heading" class="mb-4">Add collector</h2>
          <v-alert v-if="collectorError" type="error" variant="tonal" class="mb-4">{{
            collectorError
          }}</v-alert>
          <v-text-field
            v-model="collectorNameInput"
            label="Full name"
            variant="outlined"
            required
          />
          <v-text-field
            v-model="collectorUserId"
            label="Supabase Auth user ID (optional)"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions class="justify-end px-6 pb-5">
          <v-btn variant="text" :disabled="saving" @click="addingCollector = false">Cancel</v-btn>
          <v-btn color="primary" type="submit" :loading="saving">Save collector</v-btn>
        </v-card-actions>
      </form>
    </v-card>
  </v-dialog>

  <v-dialog
    v-model="adding"
    :persistent="saving"
    max-width="740"
    aria-labelledby="borrower-form-heading"
  >
    <v-card rounded="xl">
      <form @submit.prevent="save">
        <v-card-text class="pa-6">
          <h2 id="borrower-form-heading" class="mb-4">Add borrower</h2>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <div class="workspace__fields">
            <v-text-field v-model="form.name" label="Full name" variant="outlined" required />
            <v-text-field
              v-model="form.phone"
              label="Phone"
              type="tel"
              variant="outlined"
              required
            />
            <v-text-field v-model="form.email" label="Email" type="email" variant="outlined" />
            <v-text-field
              v-model="form.userId"
              label="Supabase Auth user ID (optional)"
              variant="outlined"
            />
            <v-text-field v-model="form.address" label="Address" variant="outlined" required />
            <v-text-field
              v-model="form.gcashNumber"
              label="Borrower GCash number"
              type="tel"
              variant="outlined"
            />
            <v-select
              v-model="form.collectorId"
              :items="lending.state.collectors"
              item-title="name"
              item-value="id"
              label="Collector"
              variant="outlined"
            />
            <v-text-field
              v-model="form.amount"
              type="number"
              min="0.01"
              step="0.01"
              label="Loan principal"
              prefix="₱"
              variant="outlined"
              required
            />
            <v-text-field
              v-model="form.disbursedOn"
              type="date"
              :max="today()"
              label="Disbursement date"
              variant="outlined"
              required
            />
            <v-select
              v-model="form.schedule"
              :items="schedules"
              label="Payment frequency"
              variant="outlined"
            />
            <v-text-field
              v-model="form.months"
              type="number"
              min="1"
              max="60"
              step="1"
              label="Term in months"
              variant="outlined"
              required
            />
          </div>
          <v-textarea
            v-model="form.agreement"
            label="Loan agreement"
            hint="Leave blank to generate an agreement from these loan terms."
            persistent-hint
            rows="3"
            variant="outlined"
          />
          <v-btn
            variant="text"
            color="primary"
            @click="
              form.agreement = agreementText({
                ...form,
                principal: cents(form.amount),
                months: Number(form.months),
              })
            "
            >Generate agreement</v-btn
          >
        </v-card-text>
        <v-card-actions class="justify-end px-6 pb-5"
          ><v-btn variant="text" :disabled="saving" @click="adding = false">Cancel</v-btn
          ><v-btn type="submit" color="primary" variant="flat" :loading="saving"
            >Save borrower</v-btn
          ></v-card-actions
        >
      </form>
    </v-card>
  </v-dialog>
</template>
