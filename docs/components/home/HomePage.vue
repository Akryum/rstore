<script lang="ts" setup>
import HomeAssemble from './HomeAssemble.vue'
import HomeCodeShowcase from './HomeCodeShowcase.vue'
import HomeCta from './HomeCta.vue'
import HomeFeatures from './HomeFeatures.vue'
import HomeHero from './HomeHero.vue'
import HomeMarquee from './HomeMarquee.vue'
import HomePlugins from './HomePlugins.vue'
import HomePromises from './HomePromises.vue'
import HomeSteps from './HomeSteps.vue'
import { useForceLightTheme } from './useForceLightTheme'

useForceLightTheme()
</script>

<template>
  <div class="rs-home">
    <HomeHero />
    <HomeMarquee />
    <HomePromises />
    <HomeCodeShowcase />
    <HomeSteps />
    <HomeAssemble />
    <HomePlugins />
    <HomeFeatures />
    <HomeCta />
  </div>
</template>

<style>
/* The landing page is always light, so the appearance switch is hidden there */
.rs-force-light .VPNavBarAppearance,
.rs-force-light .VPNavScreenAppearance,
.rs-force-light .VPNavBar .divider {
  display: none;
}

/*
 * Home page tokens. They read the theme's --rs-* variables and fall back
 * to the design palette so the page renders even without the theme styles.
 */
.rs-home {
  --home-cream: var(--rs-cream, #f1e6c8);
  --home-red: var(--rs-red, #d9391f);
  --home-teal: var(--rs-teal, #0e5560);
  --home-teal-deep: var(--rs-teal-deep, #0b3a42);
  --home-mustard: var(--rs-mustard, #e9a820);
  --home-ink: var(--rs-ink, #181818);
  --home-bg: var(--rs-bg, #f1e6c8);
  --home-bg-alt: var(--rs-cream-2, #e8dbb6);
  /* Headings and strong text; body copy uses --home-muted */
  --home-fg: var(--rs-heading, #181818);
  --home-muted: var(--rs-muted, #3a3427);
  /* Teal used for text on the page background */
  --home-teal-text: var(--home-teal);
  --home-line: var(--rs-line, rgb(24 24 24 / 20%));
  --home-font-display: var(--rs-font-display, Inter, system-ui, sans-serif);
  --home-font-mono: var(--rs-font-mono, 'JetBrains Mono', ui-monospace, monospace);
  --home-shadow-hard: var(--rs-shadow-hard, 10px 10px 0 #181818);
  --home-gutter: clamp(20px, 5.6vw, 80px);

  overflow-x: clip;
  background: var(--home-bg);
  color: var(--home-fg);
  font-family: var(--home-font-display);
}

.dark .rs-home {
  --home-bg: var(--rs-bg, #141311);
  --home-bg-alt: var(--rs-cream-2, #201d18);
  --home-fg: var(--rs-heading, #f6ecd2);
  --home-muted: var(--rs-muted, #a89f86);
  --home-line: var(--rs-line, rgb(241 230 200 / 16%));
  --home-teal-text: var(--rs-label, #6cbcbc);
}

:where(.rs-home) .home-container {
  box-sizing: border-box;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding-inline: var(--home-gutter);
}

/* Big section headings */
.rs-home .home-display {
  margin: 0;
  padding: 0;
  border: none;
  color: inherit;
  font-family: var(--home-font-display);
  font-size: clamp(3rem, 6.1vw, 5.5rem);
  font-weight: 900;
  line-height: 0.92;
  letter-spacing: -0.045em;
}

.rs-home .home-eyebrow {
  margin: 0;
  font-family: var(--home-font-mono);
  font-size: clamp(0.75rem, 1.1vw, 1rem);
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.375em;
  text-transform: uppercase;
  color: var(--home-fg);
}

/* Solid call-to-action pill (ink by default, cream on colored bands) */
.rs-home .home-button {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  min-height: 4.25rem;
  padding: 0 38px;
  border-radius: 999px;
  background: var(--home-fg);
  color: var(--home-bg);
  font-family: var(--home-font-display);
  font-size: clamp(1.0625rem, 1.45vw, 1.3125rem);
  font-weight: 800;
  line-height: 1.2;
  text-decoration: none;
  transition: transform 0.15s ease;
}

.rs-home .home-button.is-cream {
  background: var(--home-cream);
  color: var(--home-ink);
}

.rs-home .home-button:hover {
  transform: translateY(-2px);
}

.rs-home .home-button:focus-visible {
  outline: 3px solid var(--home-mustard);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .rs-home .home-button {
    transition: none;
  }

  .rs-home .home-button:hover {
    transform: none;
  }
}
</style>
