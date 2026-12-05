<script setup lang="ts">
import { computed, ref } from 'vue'
import { money, type Installment } from '@/stores/loanSchedule'

const props = defineProps<{ installments: Installment[]; recordable?: boolean }>()
defineEmits<{ record: [installment: Installment] }>()

const page = ref(1)
const pageSize = 12
const pages = computed(() => Math.ceil(props.installments.length / pageSize))
const rows = computed(() =>
  props.installments.slice((page.value - 1) * pageSize, page.value * pageSize),
)
</script>

<template>
  <v-table class="workspace-table">
    <thead>
      <tr>
        <th scope="col">#</th>
        <th scope="col">Due date</th>
        <th scope="col">Principal</th>
        <th scope="col">Interest</th>
        <th scope="col">Scheduled</th>
        <th scope="col">Received</th>
        <th scope="col">Remaining</th>
        <th scope="col">Status</th>
        <th v-if="recordable" scope="col">Action</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="item in rows" :key="item.id">
        <td>{{ item.period }}</td>
        <td>{{ item.due }}</td>
        <td>{{ money(item.principal) }}</td>
        <td>{{ money(item.interest) }}</td>
        <td>{{ money(item.amount) }}</td>
        <td>{{ money(item.paid) }}</td>
        <td>{{ money(item.remaining) }}</td>
        <td>
          <v-chip
            size="small"
            :color="
              item.status === 'Paid' ? 'primary' : item.status === 'Overdue' ? 'error' : 'info'
            "
            >{{ item.status }}</v-chip
          >
        </td>
        <td v-if="recordable">
          <v-btn
            v-if="item.remaining"
            size="small"
            variant="text"
            color="primary"
            @click="$emit('record', item)"
            >Record</v-btn
          >
        </td>
      </tr>
    </tbody>
  </v-table>
  <v-pagination
    v-if="pages > 1"
    v-model="page"
    :length="pages"
    :total-visible="4"
    density="comfortable"
    aria-label="Payment schedule pages"
  />
</template>
