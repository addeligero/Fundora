<script setup lang="ts">
defineProps<{
  number: string
  eyebrow: string
  title: string
  description: string
  tone: 'lime' | 'orange' | 'blue'
}>()
</script>

<template>
  <v-card
    class="portal-card"
    :class="`portal-card--${tone}`"
    height="100%"
    variant="outlined"
    hover
  >
    <v-card-text class="pa-6">
      <div class="portal-card__top">
        <v-avatar class="portal-card__icon" rounded="lg" size="44">
          <v-icon
            :icon="
              tone === 'lime'
                ? 'mdi-view-dashboard-outline'
                : tone === 'orange'
                  ? 'mdi-arrow-up-right'
                  : 'mdi-account-outline'
            "
          />
        </v-avatar>
        <span class="portal-card__number">{{ number }}</span>
      </div>
      <span class="portal-card__eyebrow">{{ eyebrow }}</span>
      <h3>{{ title }}</h3>
      <p>{{ description }}</p>
      <div class="portal-card__action"><slot name="action" /></div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.portal-card {
  color: var(--text);
  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}
.portal-card:hover,
.portal-card:focus-within {
  transform: translateY(-0.35rem);
  border-color: var(--primary);
  box-shadow: 0 1.5rem 3rem rgb(16 29 26 / 9%);
}
.portal-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 2.6rem;
}
.portal-card__icon {
  border-radius: 0.75rem;
}
.portal-card--lime .portal-card__icon {
  background: var(--lime-soft);
  color: var(--primary);
}
.portal-card--orange .portal-card__icon {
  background: var(--orange-soft);
  color: var(--orange);
}
.portal-card--blue .portal-card__icon {
  background: var(--blue-soft);
  color: var(--blue);
}
.portal-card__number,
.portal-card__eyebrow {
  font-family: 'DM Mono', monospace;
  font-size: 0.65rem;
}
.portal-card__number {
  color: var(--muted);
}
.portal-card__eyebrow {
  color: var(--primary);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.portal-card--orange .portal-card__eyebrow {
  color: var(--orange);
}
.portal-card--blue .portal-card__eyebrow {
  color: var(--blue);
}
.portal-card h3 {
  margin: 0.5rem 0 0.7rem;
  font-size: 1.5rem;
  letter-spacing: -0.05em;
}
.portal-card p {
  min-height: 3rem;
  margin: 0;
  color: var(--muted);
  font-size: 0.86rem;
  line-height: 1.65;
}
.portal-card__action {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}
@media (prefers-reduced-motion: reduce) {
  .portal-card {
    transition: none;
  }
  .portal-card:hover,
  .portal-card:focus-within {
    transform: none;
  }
}
</style>
