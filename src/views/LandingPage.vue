<script setup lang="ts">
import BrandMark from '@/components/BrandMark.vue'
import FeatureCard from '@/components/FeatureCard.vue'
import PortfolioPreview from '@/components/PortfolioPreview.vue'
import PortalCard from '@/components/PortalCard.vue'

const features = [
  {
    number: '01',
    title: 'Borrower-first records',
    description: 'Agreements, schedules, balances, and payment history stay connected.',
  },
  {
    number: '02',
    title: 'Payments you can trust',
    description: 'Review every GCash report before it changes your official ledger.',
  },
  {
    number: '03',
    title: 'Field-ready collections',
    description: 'Give collectors a focused view of assigned accounts and next steps.',
  },
]

const portals = [
  {
    number: '01',
    eyebrow: 'Full operations',
    title: 'Administrator',
    description: 'Manage loans, borrowers, collections, and investor shares.',
    tone: 'lime' as const,
    route: 'admin',
    summary: [
      { label: 'Active loans', value: '86' },
      { label: 'GCash reports to verify', value: '12' },
      { label: 'Outstanding portfolio', value: '₱1,284,500' },
    ],
  },
  {
    number: '02',
    eyebrow: 'Field visibility',
    title: 'Collector',
    description: 'Review assigned accounts and know exactly who needs a follow-up.',
    tone: 'orange' as const,
    route: 'collector',
    summary: [
      { label: 'Assigned accounts', value: '14' },
      { label: 'Follow-ups due today', value: '3' },
      { label: 'Verified collections today', value: '₱4,440' },
    ],
  },
  {
    number: '03',
    eyebrow: 'Self-service',
    title: 'Borrower',
    description: 'Track loan progress and report GCash payments in a few taps.',
    tone: 'blue' as const,
    route: 'borrower',
    summary: [
      { label: 'Remaining loan balance', value: '₱8,520' },
      { label: 'Next installment', value: '₱1,480' },
      { label: 'Last GCash report', value: 'Verified' },
    ],
  },
]
</script>

<template>
  <div class="landing-page bg-background">
    <div class="landing-page__grid" aria-hidden="true"></div>
    <header class="site-header">
      <v-container
        tag="nav"
        class="landing-container site-header__nav"
        aria-label="Primary navigation"
      >
        <RouterLink
          class="site-header__logo"
          :to="{ name: 'home', hash: '#top' }"
          aria-label="Fundora home"
        >
          <BrandMark />
        </RouterLink>
        <div class="site-header__links d-none d-sm-flex">
          <v-btn variant="text" size="small" :to="{ name: 'home', hash: '#features' }"
            >Platform</v-btn
          >
          <v-btn variant="text" size="small" :to="{ name: 'home', hash: '#portals' }"
            >Portals</v-btn
          >
        </div>
        <v-btn
          color="secondary"
          class="site-header__cta"
          elevation="2"
          :to="{ name: 'home', hash: '#portals' }"
        >
          View workspaces <v-icon end icon="mdi-arrow-up-right" />
        </v-btn>
      </v-container>
    </header>

    <main id="top">
      <v-container class="landing-container hero">
        <div class="hero__copy">
          <p class="kicker"><span></span> Lending clarity for Philippine teams</p>
          <h1>Every loan.<em>One clear story.</em></h1>
          <p class="hero__description">
            Run your lending business with less guesswork. From borrower onboarding to GCash
            verification, Fundora keeps every peso and every promise in view.
          </p>
          <div class="hero__actions">
            <v-btn color="primary" size="large" :to="{ name: 'home', hash: '#portals' }">
              Explore the workspace <v-icon end icon="mdi-arrow-right" />
            </v-btn>
            <v-btn variant="outlined" size="large" :to="{ name: 'home', hash: '#features' }"
              >See how it works</v-btn
            >
          </div>
          <div class="hero__proof">
            <span>✓</span><span>Diminishing balance</span><span>✓</span
            ><span>GCash verification</span><span>✓</span><span>Flexible schedules</span>
          </div>
        </div>
        <PortfolioPreview />
      </v-container>

      <section id="features" class="feature-band" tabindex="-1" aria-label="Platform features">
        <v-container class="landing-container"
          ><v-row class="feature-grid"
            ><v-col v-for="feature in features" :key="feature.number" cols="12" md="4"
              ><FeatureCard v-bind="feature" /></v-col></v-row
        ></v-container>
      </section>

      <v-container
        id="portals"
        tag="section"
        class="landing-container portal-section"
        tabindex="-1"
        aria-labelledby="portal-heading"
      >
        <div class="portal-section__heading">
          <div>
            <p class="kicker">Three views, one source of truth</p>
            <h2 id="portal-heading">Enter the workspace built for your role.</h2>
          </div>
          <p>Sign in as an administrator or collector, or open the borrower demo.</p>
        </div>
        <v-row class="portal-grid">
          <v-col
            v-for="{ summary, route, ...portal } in portals"
            :key="portal.number"
            cols="12"
            md="4"
          >
            <v-dialog max-width="520" :aria-labelledby="`portal-demo-${portal.number}`">
              <template #activator="{ props }">
                <PortalCard v-bind="portal">
                  <template #action>
                    <v-btn
                      :to="{ name: route }"
                      :aria-label="`Open ${portal.title} workspace`"
                      variant="flat"
                      color="primary"
                      >Open workspace</v-btn
                    >
                    <v-btn
                      v-bind="props"
                      variant="text"
                      color="primary"
                      :aria-label="`Preview ${portal.title} workspace`"
                    >
                      Preview
                    </v-btn>
                  </template>
                </PortalCard>
              </template>
              <template #default="{ isActive }">
                <v-card rounded="xl">
                  <v-card-text class="pa-6">
                    <p class="kicker">Sample workspace</p>
                    <h2 :id="`portal-demo-${portal.number}`" class="mt-2 mb-2">
                      {{ portal.title }}
                    </h2>
                    <p>{{ portal.description }}</p>
                    <dl class="portal-demo__summary mt-5">
                      <div v-for="item in summary" :key="item.label">
                        <dt>{{ item.label }}</dt>
                        <dd>{{ item.value }}</dd>
                      </div>
                    </dl>
                  </v-card-text>
                  <v-card-actions class="justify-end px-6 pb-5">
                    <v-btn variant="text" @click="isActive.value = false">Close preview</v-btn>
                    <v-btn :to="{ name: route }" color="primary" variant="flat"
                      >Open workspace</v-btn
                    >
                  </v-card-actions>
                </v-card>
              </template>
            </v-dialog>
          </v-col>
        </v-row>
      </v-container>
    </main>

    <footer class="site-footer">
      <v-container class="landing-container site-footer__inner">
        <BrandMark /><span>Philippine lending management, made clear.</span
        ><small>10% monthly · Diminishing balance · GCash + Cash</small>
      </v-container>
    </footer>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap');
:root {
  --background: #070c18;
  --paper: #070c18;
  --surface: #0d1526;
  --text: #eef2ff;
  --ink: #eef2ff;
  --ink-soft: #a8bbdd;
  --muted: #7a90b8;
  --muted-strong: #a8bbdd;
  --line: #1e2d4a;
  --line-strong: #2a3d60;
  --primary: #00c47c;
  --lime: #00c47c;
  --lime-dark: #00c47c;
  --lime-soft: rgb(0 196 124 / 15%);
  --orange: #f5b84b;
  --orange-soft: rgb(245 184 75 / 15%);
  --blue: #3d7aff;
  --blue-soft: rgb(61 122 255 / 15%);
}
html {
  scroll-behavior: smooth;
}
body {
  margin: 0;
  min-width: 320px;
  background: var(--background);
  color: var(--text);
  font-family: 'DM Sans', sans-serif;
}
.landing-page {
  position: relative;
  overflow: clip;
  min-height: 100vh;
  background: var(--background);
}
.landing-page__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.55;
  background-image:
    linear-gradient(rgb(30 45 74 / 24%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(30 45 74 / 24%) 1px, transparent 1px);
  background-size: 4rem 4rem;
  mask-image: linear-gradient(to bottom, black, transparent 70%);
}
.site-header {
  position: sticky;
  top: 0;
  z-index: 2;
  border-bottom: 1px solid rgb(30 45 74 / 75%);
  background: rgb(7 12 24 / 82%);
  backdrop-filter: blur(1rem);
}
.landing-page .landing-container {
  width: calc(100% - 2 * clamp(1rem, 4vw, 4rem));
  max-width: 80rem;
  margin-inline: auto;
  padding-inline: 0;
}
#top,
#features,
#portals {
  scroll-margin-top: 5.5rem;
}
.site-header__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block: 0;
  min-height: 5rem;
}
.site-header__logo {
  color: inherit;
  text-decoration: none;
}
.site-header__links {
  display: flex;
  gap: 2rem;
  margin-left: auto;
  margin-right: 2.5rem;
}
.hero {
  display: grid;
  grid-template-columns: minmax(0, 0.98fr) minmax(0, 1.02fr);
  align-items: center;
  gap: clamp(3rem, 8vw, 7rem);
  min-height: 45rem;
  padding: 7rem 0 8rem;
}
.hero__copy {
  animation: rise 0.7s ease both;
}
.kicker {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin: 0;
  color: var(--lime-dark);
  font-family: 'DM Mono', monospace;
  font-size: 0.68rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}
.kicker span {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: var(--lime-dark);
  box-shadow: 0 0 0 0.3rem var(--lime-soft);
}
.hero h1 {
  max-width: 38rem;
  margin: 1.7rem 0 0;
  font-size: clamp(3.8rem, 5.2vw, 6rem);
  font-family: 'DM Serif Display', Georgia, serif;
  font-weight: 400;
  letter-spacing: -0.095em;
  line-height: 0.92;
}
.hero h1 em {
  display: block;
  color: var(--primary);
  font-style: normal;
}
.hero__description {
  max-width: 31rem;
  margin: 1.8rem 0 0;
  color: var(--muted-strong);
  font-size: 1rem;
  line-height: 1.8;
}
.hero > .preview-shell {
  width: 100%;
  max-width: 52rem;
  margin-left: auto;
}
.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 2rem;
}
.hero__proof {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  margin-top: 2.2rem;
  color: var(--muted);
  font-family: 'DM Mono', monospace;
  font-size: 0.63rem;
}
.hero__proof span:nth-child(odd) {
  display: grid;
  width: 1.25rem;
  height: 1.25rem;
  place-items: center;
  border-radius: 50%;
  background: var(--lime-soft);
  color: var(--lime-dark);
}
.hero__proof span:nth-child(even) {
  margin-right: 0.5rem;
}
.feature-band {
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  background: rgb(13 21 38 / 62%);
}
.portal-section {
  padding-top: 7rem;
  padding-bottom: 8rem;
}
.portal-section__heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  margin-bottom: 2.5rem;
}
.portal-section h2 {
  max-width: 38rem;
  margin: 1rem 0 0;
  font-family: 'DM Serif Display', Georgia, serif;
  font-weight: 400;
  font-size: clamp(2.2rem, 4vw, 3.7rem);
  letter-spacing: -0.08em;
  line-height: 0.98;
}
.portal-section__heading > p {
  max-width: 19rem;
  margin: 0 0 0.2rem;
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.7;
}
.portal-demo__summary > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  padding-block: 0.75rem;
  border-top: 1px solid var(--line);
}
.portal-demo__summary dd {
  color: var(--primary);
  font-weight: 700;
}
.site-footer {
  border-top: 1px solid var(--line);
  background: rgb(13 21 38 / 62%);
}
.site-footer__inner {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-height: 5.5rem;
  color: var(--muted);
  font-size: 0.72rem;
}
.site-footer__inner .brand {
  margin-right: 0.4rem;
}
.site-footer__inner small {
  margin-left: auto;
  font-family: 'DM Mono', monospace;
  font-size: 0.63rem;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 959px) {
  .hero {
    grid-template-columns: 1fr;
    justify-items: center;
    min-height: auto;
    padding-top: 5rem;
  }
  .hero__copy {
    max-width: 40rem;
    text-align: center;
  }
  .hero__copy .kicker,
  .hero__actions,
  .hero__proof {
    justify-content: center;
  }
  .hero h1,
  .hero__description,
  .hero > .preview-shell {
    margin-inline: auto;
  }
  .hero h1 {
    font-size: clamp(3.7rem, 15vw, 6rem);
  }
  .portal-section__heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
@media (max-width: 640px) {
  .site-header__cta {
    min-height: 2.5rem;
    padding-inline: 0.8rem;
    font-size: 0.7rem;
  }
  .hero {
    gap: 4rem;
    padding-top: 4rem;
    padding-bottom: 6rem;
  }
  .hero__description {
    font-size: 0.9rem;
  }
  .portal-section {
    padding-top: 5rem;
    padding-bottom: 6rem;
  }
  .site-footer__inner {
    align-items: flex-start;
    flex-direction: column;
    justify-content: center;
    padding-block: 1.5rem;
  }
  .site-footer__inner small {
    margin-left: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  .hero__copy {
    animation: none;
  }
}
</style>
