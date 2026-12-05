<script setup lang="ts">
import { computed, ref } from 'vue'

const balances = [465000, 600000, 535000, 790000, 695000, 940000, 860000, 1120000, 1185000, 1284500]
const latestBalance = Math.max(...balances)
const selectedWeek = ref(balances.length - 1)
const currency = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
})
const selectedBalance = computed(() => currency.format(balances[selectedWeek.value]!))
const stats = [
  { label: 'Active loans', value: '86' },
  { label: 'Collection rate', value: '94.2%', accent: true },
  { label: 'For review', value: '12', warning: true },
]
</script>

<template>
  <div class="preview-shell">
    <v-card class="preview-window" variant="outlined">
      <div class="preview-window__topline">
        <div class="preview-window__dots" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
        <span>Sample portfolio</span>
      </div>
      <v-card-text class="preview-window__body">
        <div class="preview-window__heading">
          <div>
            <p class="eyebrow">Outstanding portfolio</p>
            <strong>{{ currency.format(latestBalance) }}</strong>
          </div>
          <span class="growth">+8.4%</span>
        </div>
        <div class="bar-chart" role="group" aria-label="Weekly portfolio balances">
          <button
            v-for="(balance, index) in balances"
            :key="index"
            class="bar-chart__item"
            type="button"
            :aria-label="`Week ${index + 1}, ${currency.format(balance)}`"
            :aria-pressed="selectedWeek === index"
            @click="selectedWeek = index"
          >
            <span :style="{ height: `${(balance / latestBalance) * 100}%` }"></span>
          </button>
        </div>
        <p class="bar-chart__selection" aria-live="polite">
          Week {{ selectedWeek + 1 }} <strong>{{ selectedBalance }}</strong>
        </p>
        <div class="preview-stats">
          <div v-for="stat in stats" :key="stat.label" class="preview-stat">
            <span>{{ stat.label }}</span
            ><strong :class="{ 'is-accent': stat.accent, 'is-warning': stat.warning }">{{
              stat.value
            }}</strong>
          </div>
        </div>
        <v-card class="verified-payment" variant="tonal">
          <v-avatar class="verified-payment__icon" rounded="lg" size="36">✓</v-avatar>
          <div>
            <strong>GCash payment verified</strong><span>Juan dela Cruz · Ref. 482019771</span>
          </div>
          <b>₱1,480</b>
        </v-card>
      </v-card-text>
    </v-card>
    <div class="preview-note">
      <span>↗</span>
      <div><small>Interest calculation</small><strong>Recalculated monthly</strong></div>
    </div>
  </div>
</template>

<style scoped>
.preview-shell {
  position: relative;
}
.preview-shell::before {
  position: absolute;
  inset: 1.5rem -1.5rem -1.5rem 1.5rem;
  z-index: -1;
  border-radius: 2rem;
  background: var(--lime);
  content: '';
  opacity: 0.18;
  filter: blur(2rem);
}
.preview-window {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 1.4rem;
  background: var(--surface);
  box-shadow: 0 2rem 5rem rgb(16 29 26 / 12%);
}
.preview-window__topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-family: 'DM Mono', monospace;
  font-size: 0.62rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.preview-window__dots {
  display: flex;
  gap: 0.35rem;
}
.preview-window__dots span {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: var(--line-strong);
}
.preview-window__dots span:last-child {
  background: var(--lime-dark);
}
.preview-window__body {
  padding: clamp(1.25rem, 4vw, 2rem);
}
.preview-window__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--muted);
  font-size: 0.72rem;
}
.preview-window__heading strong {
  font-family: 'DM Mono', monospace;
  font-size: clamp(1.65rem, 4vw, 2.25rem);
  letter-spacing: -0.08em;
}
.growth {
  padding: 0.45rem 0.65rem;
  border-radius: 0.5rem;
  background: var(--lime-soft);
  color: var(--lime-dark);
  font-family: 'DM Mono', monospace;
  font-size: 0.72rem;
}
.bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 0.4rem;
  height: 8rem;
  margin: 1.5rem 0 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--line);
}
.bar-chart__item {
  display: flex;
  align-items: flex-end;
  height: 100%;
  min-width: 0;
  flex: 1 1 0;
  cursor: pointer;
}
.bar-chart__item span {
  width: 100%;
  border-radius: 0.2rem 0.2rem 0 0;
  background: var(--line-strong);
  transition: background 0.2s ease;
}
.bar-chart__item:hover span,
.bar-chart__item[aria-pressed='true'] span {
  background: var(--lime-dark);
}
.bar-chart__item:focus-visible {
  outline: 2px solid var(--lime-dark);
  outline-offset: 2px;
}
.bar-chart__selection {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 1rem;
  color: var(--muted-strong);
  font-family: 'DM Mono', monospace;
  font-size: 0.75rem;
}
.bar-chart__selection strong {
  color: var(--ink);
}
.preview-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}
.preview-stat {
  padding: 0.8rem;
  border: 1px solid var(--line);
  border-radius: 0.7rem;
  background: var(--paper);
}
.preview-stat span,
.preview-stat strong {
  display: block;
}
.preview-stat span {
  color: var(--muted);
  font-size: 0.65rem;
}
.preview-stat strong {
  margin-top: 0.5rem;
  font-family: 'DM Mono', monospace;
  font-size: 1.1rem;
}
.preview-stat .is-accent {
  color: var(--lime-dark);
}
.preview-stat .is-warning {
  color: var(--orange);
}
.verified-payment {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 1rem;
  padding: 0.8rem;
  border: 1px solid rgb(159 212 74 / 35%);
  border-radius: 0.7rem;
  background: var(--lime-soft);
}
.verified-payment__icon {
  flex: 0 0 auto;
  background: var(--lime);
  color: var(--ink);
  font-weight: 800;
}
.verified-payment div {
  min-width: 0;
  flex: 1;
}
.verified-payment strong,
.verified-payment div span {
  display: block;
}
.verified-payment strong {
  font-size: 0.78rem;
}
.verified-payment div span {
  margin-top: 0.2rem;
  overflow: hidden;
  color: var(--muted);
  font-size: 0.65rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.verified-payment b {
  color: var(--lime-dark);
  font-family: 'DM Mono', monospace;
  font-size: 0.8rem;
}
.preview-note {
  position: absolute;
  right: -1rem;
  bottom: -1.2rem;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--line);
  border-radius: 0.8rem;
  background: var(--surface);
  box-shadow: 0 1rem 2rem rgb(16 29 26 / 10%);
}
.preview-note > span {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.5rem;
  background: var(--orange-soft);
  color: var(--orange);
  font-size: 1.1rem;
}
.preview-note small,
.preview-note strong {
  display: block;
}
.preview-note small {
  color: var(--muted);
  font-size: 0.6rem;
}
.preview-note strong {
  margin-top: 0.15rem;
  font-size: 0.68rem;
}
@media (max-width: 640px) {
  .bar-chart {
    gap: 0.2rem;
  }
  .preview-stat {
    padding-inline: 0.5rem;
  }
  .preview-note {
    right: 0.5rem;
  }
}
</style>
