<script setup lang="ts">
import { money, type Payment } from '@/stores/loanSchedule'
import { collectorName } from '@/stores/seedLoans'
import { inject } from 'vue'
import { adminLendingKey } from '@/stores/adminLending'

defineProps<{
  entries: (Payment & { borrowerName?: string })[]
  resolveCollectorName?: (id: string) => string
}>()
const nameFor = inject(adminLendingKey, null)?.collectorName ?? collectorName
</script>

<template>
  <p v-if="!entries.length" class="text-medium-emphasis">No payments recorded.</p>
  <v-table v-else class="workspace-table">
    <thead>
      <tr>
        <th scope="col">Date</th>
        <th scope="col">Borrower</th>
        <th scope="col">Method</th>
        <th scope="col">Amount</th>
        <th scope="col">Recorded by</th>
        <th scope="col">Receipt / reference</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="entry in entries" :key="entry.id">
        <td>{{ entry.date }}</td>
        <td>{{ entry.borrowerName ?? entry.borrowerId }}</td>
        <td>{{ entry.method === 'gcash' ? 'GCash' : 'Cash' }}</td>
        <td>{{ money(entry.amount) }}</td>
        <td>{{ (resolveCollectorName ?? nameFor)(entry.recordedBy) }}</td>
        <td>{{ entry.reference ?? entry.id }}</td>
      </tr>
    </tbody>
  </v-table>
</template>
