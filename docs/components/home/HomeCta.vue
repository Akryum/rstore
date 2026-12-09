<script lang="ts" setup>
import InstallPill from './InstallPill.vue'
import ParallaxArt from './ParallaxArt.vue'
import { ctaArt } from './parallaxLayers'
</script>

<template>
  <section class="cta">
    <div
      class="cta-art"
      aria-hidden="true"
    >
      <ParallaxArt
        :art="ctaArt"
        class="cta-stage"
      />
    </div>

    <div class="cta-inner home-container">
      <h2 class="cta-title rs-display">
        Add it to<br>your app
      </h2>
      <div class="cta-actions">
        <a
          href="/guide/getting-started"
          class="home-button is-cream rs-pill"
        >
          Get started →
        </a>
        <InstallPill variant="solid" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta {
  position: relative;
  overflow: hidden;
  background: var(--home-red);
  color: var(--home-cream);
}

/* Full-bleed art centered on a 1440 canvas, so wide screens keep the planet on the right */
.cta-art {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.cta-stage {
  flex: none;
  width: 1440px;
  max-width: none;
  height: 560px;
}

.cta-inner {
  position: relative;
  z-index: 1;
  min-height: 560px;
  padding-top: 110px;
  padding-bottom: 80px;
}

.cta-title {
  margin: 0;
  padding: 0;
  border: none;
  color: var(--home-cream);
  font-family: var(--home-font-display);
  font-size: clamp(3.5rem, 8.3vw, 7.5rem);
  font-weight: 900;
  line-height: 0.88;
  letter-spacing: -0.05em;
}

.cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 80px;
}

/* Tablet: slide the art right so the title keeps clear of the rocket */
@media (max-width: 1279px) {
  .cta-art {
    justify-content: flex-end;
  }

  .cta-stage {
    margin-right: -360px;
  }
}

/* Narrow: art below the text, showing the planet half only */
@media (max-width: 959px) {
  .cta {
    display: flex;
    flex-direction: column;
  }

  .cta-inner {
    min-height: 0;
    padding-top: 72px;
    padding-bottom: 0;
  }

  .cta-actions {
    margin-top: 40px;
  }

  .cta-art {
    position: relative;
    order: 1;
    align-self: flex-end;
    justify-content: flex-end;
    width: min(100%, 560px);
    aspect-ratio: 600 / 480;
    overflow: hidden;
  }

  .cta-stage {
    width: auto;
    height: 100%;
    margin-right: 0;
  }
}
</style>
