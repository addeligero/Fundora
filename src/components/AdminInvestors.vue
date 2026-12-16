<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAdminLending } from '@/stores/adminLending'
import { cents, money } from '@/stores/loanSchedule'
import type { Investor } from '@/stores/seedLoans'

const lending = useAdminLending()
const open = ref(false)
const editing = ref<Investor>()
const name = ref('')
const amount = ref('')
const share = ref('3')
const error = ref('')
const saving = ref(false)
const active = computed(() => lending.state.investors.filter((item) => item.active))
const capital = computed(() => active.value.reduce((sum, item) => sum + item.amount, 0))
const monthlyReturn = (item: Investor) => Math.round((item.amount * item.share) / 100)
const estimated = computed(() => active.value.reduce((sum, item) => sum + monthlyReturn(item), 0))

function start(investor?: Investor) {
  editing.value = investor
  name.value = investor?.name ?? ''
  amount.value = ''
  share.value = investor ? String(investor.share) : '3'
  error.value = ''
  open.value = true
}

async function save() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    if (editing.value) await lending.editShare(editing.value.id, Number(share.value))
    else
      await lending.addInvestor({
        name: name.value,
        amount: cents(amount.value),
        share: Number(share.value),
      })
    open.value = false
  } catch (issue) {
    error.value = (issue as Error).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="workspace__metrics">
    <v-card class="workspace__metric" variant="tonal"
      >Active capital<strong>{{ money(capital) }}</strong></v-card
    >
    <v-card class="workspace__metric" variant="tonal"
      >Estimated monthly return<strong>{{ money(estimated) }}</strong></v-card
    >
  </div>
  <v-card class="workspace__panel" variant="outlined" rounded="xl">
    <div class="workspace__toolbar">
      <h2>Investors</h2>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="start()">Add investor</v-btn>
    </div>
    <v-table class="workspace-table">
      <thead>
        <tr>
          <th scope="col">Investor</th>
          <th scope="col">Capital</th>
          <th scope="col">Monthly share</th>
          <th scope="col">Estimated return</th>
          <th scope="col">Joined</th>
          <th scope="col">Status</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in lending.state.investors" :key="item.id">
          <td>{{ item.name }}</td>
          <td>{{ money(item.amount) }}</td>
          <td>{{ item.share }}%</td>
          <td>{{ item.active ? money(monthlyReturn(item)) : '—' }}</td>
          <td>{{ item.joined }}</td>
          <td>{{ item.active ? 'Active' : 'Inactive' }}</td>
          <td>
            <v-btn
              size="small"
              variant="text"
              color="primary"
              :aria-label="`Edit share for ${item.name}`"
              @click="start(item)"
              >Edit share</v-btn
            >
          </td>
        </tr>
      </tbody>
    </v-table>
  </v-card>
  <v-dialog
    v-model="open"
    :persistent="saving"
    max-width="480"
    aria-labelledby="investor-form-heading"
  >
    <v-card rounded="xl">
      <form @submit.prevent="save">
        <v-card-text class="pa-6">
          <h2 id="investor-form-heading" class="mb-4">
            {{ editing ? `Edit share for ${editing.name}` : 'Add investor' }}
          </h2>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <template v-if="!editing">
            <v-text-field v-model="name" label="Investor name" variant="outlined" required />
            <v-text-field
              v-model="amount"
              label="Invested capital"
              type="number"
              min="0.01"
              step="0.01"
              prefix="₱"
              variant="outlined"
              required
            />
          </template>
          <v-text-field
            v-model="share"
            label="Monthly share"
            type="number"
            min="0"
            max="5"
            step="0.01"
            suffix="%"
            variant="outlined"
            required
          />
        </v-card-text>
        <v-card-actions class="justify-end px-6 pb-5"
          ><v-btn variant="text" :disabled="saving" @click="open = false">Cancel</v-btn
          ><v-btn type="submit" color="primary" variant="flat" :loading="saving"
            >Save investor</v-btn
          ></v-card-actions
        >
      </form>
    </v-card>
  </v-dialog>
</template>
