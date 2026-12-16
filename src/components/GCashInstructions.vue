<script setup lang="ts">
defineProps<{ amount?: string; live?: boolean }>()

const qr = import.meta.env.VITE_GCASH_QR_IMAGE_URL as string | undefined
</script>

<template>
  <div>
    <p v-if="amount" class="mb-2">
      Next installment: <strong>{{ amount }}</strong>
    </p>
    <template v-if="qr">
      <img
        :src="qr"
        width="180"
        height="180"
        alt="Lender’s GCash payment QR code"
        class="gcash-qr"
      />
      <p class="text-medium-emphasis">
        Confirm the recipient and amount in GCash before paying. Keep your receipt reference.
      </p>
    </template>
    <p v-else-if="live" class="text-medium-emphasis">No lender payment QR code is configured.</p>
    <p v-else class="text-medium-emphasis">
      This demo has no payment QR configured. Use a sample receipt reference to try reporting a
      payment.
    </p>
  </div>
</template>

<style scoped>
.gcash-qr {
  display: block;
  max-width: 100%;
  object-fit: contain;
  margin-block: 1rem;
}
</style>
