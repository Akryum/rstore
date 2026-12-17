<script lang="ts" setup>
import InstallPill from './InstallPill.vue'
import ParallaxArt from './ParallaxArt.vue'
import { heroArt } from './parallaxLayers'
</script>

<template>
  <section class="hero">
    <div class="hero-inner home-container">
      <div
        class="hero-art"
        aria-hidden="true"
      >
        <ParallaxArt
          :art="heroArt"
          origin="top"
          eager
          class="hero-stage"
        />
      </div>

      <div class="hero-content">
        <p class="home-eyebrow rs-eyebrow">
          Data store for Vue and Nuxt
        </p>

        <h1 class="hero-title rs-display">
          <span class="hero-title-main">The Data<br>Layer</span>
          <span class="hero-title-sub">that fits your needs</span>
        </h1>

        <p class="hero-lead">
          rstore is a normalized, reactive cache for Vue and Nuxt. Components directly query or
          mutate data. A collection hook or plugin talks to your backend.
        </p>

        <div class="hero-actions">
          <a
            href="/guide/getting-started"
            class="home-button rs-pill rs-pill-solid"
          >
            Read the guide →
          </a>
          <InstallPill />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  background: var(--home-bg);
  color: var(--home-fg);
}

.hero-inner {
  position: relative;
  min-height: 960px;
  padding-top: 190px;
  padding-bottom: 84px;
}

/*
 * Desktop: the art is anchored bottom-right behind the text, its bottom edge on the
 * hero's bottom edge. hero.svg is a 1480x940 canvas whose hill crest is horizontal at
 * the canvas right edge; past it, ::after continues the ground as flat bands.
 */
.hero-art {
  position: absolute;
  bottom: 0;
  right: -130px;
  width: 1480px;
  height: 940px;
  pointer-events: none;
  user-select: none;
}

/* Scene canvas box (1480x940) holding the depth layers, see parallaxLayers.ts */
.hero-stage {
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
}

/*
 * Ground continuation from the art's right edge to the viewport edge (clipped by the
 * section). hero-ground-ext.svg is a 1-column strip with the same y offsets as the art's
 * right edge, scaled to the art box height so the join is seamless at every size.
 */
.hero-art::after {
  content: '';
  position: absolute;
  left: 100%;
  bottom: 0;
  width: 100vw;
  height: 100%;
  background: url('/illustrations/hero-ground-ext.svg') left bottom / auto 100% repeat-x;
}

.hero-content {
  position: relative;
  z-index: 1;
  max-width: 640px;
}

.hero-title {
  margin: 34px 0 0 -4px;
  font-family: var(--home-font-display);
  font-weight: 900;
  color: var(--home-fg);
  border: none;
  padding: 0;
}

.hero-title-main {
  display: block;
  font-size: clamp(3.75rem, 8.4vw, 7.5rem);
  line-height: 0.86;
  letter-spacing: -0.053em;
}

.hero-title-sub {
  display: block;
  margin-top: 40px;
  margin-left: 4px;
  font-size: clamp(1.875rem, 3.4vw, 3rem);
  line-height: 1.2;
  letter-spacing: -0.033em;
  color: var(--home-teal-text);
}

.hero-lead {
  max-width: 560px;
  margin: 14px 0 0;
  color: var(--home-muted);
  font-size: clamp(1.125rem, 1.7vw, 1.5rem);
  line-height: 1.45;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-top: 36px;
}

/*
 * Tablet: scale the art with the viewport so the scene (canvas x 650..1350) fills the
 * space right of the ~640px text column; the ground bleeds past the viewport edge.
 */
@media (max-width: 1279px) {
  .hero-art {
    --hero-art-scale: calc((100vw - 640px) / 700);
    right: calc(8px - 130 * var(--hero-art-scale));
    width: calc(1480 * var(--hero-art-scale));
    height: calc(940 * var(--hero-art-scale));
  }

  .hero-inner {
    min-height: 700px;
  }
}

/* Narrow: stack the text, then show the scene (canvas x 590..1350) below it, flush right */
@media (max-width: 959px) {
  .hero-inner {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding-top: 48px;
    padding-bottom: 0;
  }

  .hero-content {
    max-width: none;
  }

  .hero-art {
    position: relative;
    order: 1;
    top: auto;
    bottom: auto;
    right: auto;
    align-self: flex-end;
    width: min(100%, 520px);
    height: auto;
    aspect-ratio: 760 / 940;
    /* reach the viewport edge so the ground runs off it instead of stopping at the gutter */
    margin: 16px calc(-1 * var(--home-gutter)) 0 0;
    overflow: hidden;
  }

  /* Hide the canvas right of x 1350 (130 / 760 of the box width) */
  .hero-stage {
    right: -17.105%;
  }
}
</style>
