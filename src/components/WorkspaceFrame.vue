<script setup lang="ts">
import BrandMark from './BrandMark.vue'

withDefaults(defineProps<{ title: string; subtitle: string; demo?: boolean }>(), { demo: true })
</script>

<template>
  <div class="workspace">
    <header class="workspace__header">
      <v-container class="workspace__container d-flex align-center justify-space-between ga-4">
        <RouterLink to="/" class="text-decoration-none" aria-label="Fundora home"
          ><BrandMark
        /></RouterLink>
        <div class="d-flex flex-wrap justify-end ga-2">
          <v-btn to="/" variant="text" prepend-icon="mdi-arrow-left">Switch role</v-btn>
          <slot name="header" />
        </div>
      </v-container>
    </header>
    <v-container tag="main" class="workspace__container workspace__main">
      <div class="mb-6">
        <p v-if="demo" class="workspace__eyebrow">Demo workspace</p>
        <h1>{{ title }}</h1>
        <p class="text-medium-emphasis mt-2">{{ subtitle }}</p>
      </div>
      <slot />
    </v-container>
  </div>
</template>

<style>
.workspace__header {
  border-bottom: 1px solid var(--line);
}
.workspace .workspace__container {
  max-width: 77rem;
  padding-inline: clamp(1rem, 4vw, 3rem);
}
.workspace__main {
  padding-block: clamp(1.5rem, 5vw, 3.5rem);
}
.workspace h1 {
  font:
    400 clamp(2rem, 5vw, 3.6rem) / 1.1 'DM Serif Display',
    Georgia,
    serif;
}
.workspace__eyebrow {
  color: rgb(var(--v-theme-primary));
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.workspace__panel {
  border-color: var(--line);
  padding: clamp(1rem, 3vw, 1.6rem);
}
.workspace__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}
.workspace__metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr));
  gap: 0.75rem;
  margin-bottom: 1rem;
}
.workspace__metric {
  padding: 1rem;
}
.workspace__metric strong {
  display: block;
  margin-top: 0.25rem;
  font-size: 1.25rem;
  overflow-wrap: anywhere;
}
.workspace__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
  column-gap: 0.75rem;
}
.workspace-table td,
.workspace-table th {
  white-space: nowrap;
}
.workspace__agreement {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
