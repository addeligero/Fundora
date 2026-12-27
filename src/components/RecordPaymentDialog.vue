<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Account } from '@/stores/lending'
import { cents, money, today, type Method, type Payment } from '@/stores/loanSchedule'

const props = defineProps<{
  account: Account
  installmentId?: string
  collectorId?: string
  recordPayment: (payment: Omit<Payment, 'id'>) => Promise<string>
}>()
const emit = defineEmits<{ close: []; saved: [receipt: string] }>()
const available = computed(() => props.account.installments.filter((item) => item.remaining))
const installmentId = ref(props.installmentId ?? available.value[0]?.id ?? '')
const installment = computed(() => available.value.find((item) => item.id === installmentId.value))
const amount = ref('')
const date = ref(today())
const method = ref<Method>('cash')
const reference = ref('')
const error = ref('')
const saving = ref(false)
watch(
  installmentId,
  () => {
    amount.value = installment.value ? (installment.value.remaining / 100).toFixed(2) : ''
  },
  { immediate: true },
)

async function save() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    const receipt = await props.recordPayment({
      borrowerId: props.account.id,
      installmentId: installmentId.value,
      amount: cents(amount.value),
      date: date.value,
      method: method.value,
      recordedBy: props.collectorId ?? 'Administrator',
      reference: method.value === 'gcash' ? reference.value : undefined,
    })
    emit('saved', receipt)
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <v-dialog
    :model-value="true"
    :persistent="saving"
    max-width="520"
    aria-labelledby="record-payment-heading"
    @update:model-value="!$event && $emit('close')"
  >
    <v-card rounded="xl">
      <form @submit.prevent="save">
        <v-card-text class="pa-6">
          <h2 id="record-payment-heading" class="mb-1">Record payment</h2>
          <p class="text-medium-emphasis mb-5">{{ account.name }} · {{ account.id }}</p>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <v-select
            v-model="installmentId"
            :items="
              available.map((item) => ({
                title: `#${item.period} · ${item.due} · ${money(item.remaining)}`,
                value: item.id,
              }))
            "
            label="Installment"
            variant="outlined"
          />
          <v-text-field
            v-model="amount"
            label="Amount received"
            prefix="₱"
            type="number"
            min="0.01"
            :max="installment && installment.remaining / 100"
            step="0.01"
            variant="outlined"
            required
          />
          <v-text-field
            v-model="date"
            label="Payment date"
            type="date"
            :min="account.disbursedOn"
            :max="today()"
            variant="outlined"
            required
          />
          <v-select
            v-if="!collectorId"
            v-model="method"
            :items="[
              { title: 'Cash', value: 'cash' },
              { title: 'GCash', value: 'gcash' },
            ]"
            label="Method"
            variant="outlined"
          />
          <v-text-field
            v-if="method === 'gcash'"
            v-model="reference"
            label="GCash receipt reference"
            variant="outlined"
            required
          />
        </v-card-text>
        <v-card-actions class="justify-end px-6 pb-5">
          <v-btn variant="text" :disabled="saving" @click="$emit('close')">Cancel</v-btn
          ><v-btn
            color="primary"
            variant="flat"
            type="submit"
            :loading="saving"
            :disabled="!installment"
            >Save payment</v-btn
          >
        </v-card-actions>
      </form>
    </v-card>
  </v-dialog>
</template>
