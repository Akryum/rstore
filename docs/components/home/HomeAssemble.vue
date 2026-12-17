<script lang="ts" setup>
import { useTemplateRef } from 'vue'
import ParallaxArt from './ParallaxArt.vue'
import { assembleArt, assembleBackdrop } from './parallaxLayers'
import { useParallax } from './useParallax'

useParallax(useTemplateRef('backdrop'), 'center')

/** The pieces that can be added to the core of the store, each linking to its guide page. */
const pieces = [
  {
    title: 'Plugins',
    description: 'Connect REST, GraphQL, a local database or any other source.',
    href: '/guide/plugin/setup',
  },
  {
    title: 'Hooks',
    description: 'Intercept fetches, writes and cache updates.',
    href: '/guide/plugin/hooks',
  },
  {
    title: 'Modules',
    description: 'Share reusable logic between components with defineModule.',
    href: '/guide/data/module',
  },
  {
    title: 'Collection defaults',
    description: 'Apply the same behavior to every collection.',
    href: '/guide/schema/collection-defaults',
  },
  {
    title: 'Federation',
    description: 'Combine several data sources in one collection.',
    href: '/guide/schema/federation',
  },
  {
    title: 'Devtools',
    description: 'Inspect the cache, queries and mutations.',
    href: '/guide/devtools',
  },
]
</script>

<template>
  <section class="assemble">
    <!-- Star tiles behind the whole section, whatever its width -->
    <div
      ref="backdrop"
      class="assemble-backdrop"
      aria-hidden="true"
    >
      <div
        v-for="layer in assembleBackdrop"
        :key="layer.src"
        :style="{ 'backgroundImage': `url(${layer.src})`,
                  'backgroundSize': `${layer.width}px ${layer.height}px`,
                  '--parallax-rate': layer.rate }"
        class="backdrop-layer parallax-layer"
      />
    </div>

    <div class="assemble-inner home-container">
      <div class="assemble-content">
        <h2 class="home-display rs-display">
          Assemble your stack
        </h2>

        <p class="assemble-lead">
          rstore is a small core: a normalized cache with a query and mutation API. Data sources,
          shared logic and tooling are added as plugins and modules, so you only install what your
          app needs.
        </p>

        <ul class="assemble-list">
          <li
            v-for="piece in pieces"
            :key="piece.title"
          >
            <a
              :href="piece.href"
              class="piece"
            >
              <span class="piece-text">
                <span class="piece-title">{{ piece.title }}</span>
                <span class="piece-description">{{ piece.description }}</span>
              </span>
              <span
                class="piece-arrow"
                aria-hidden="true"
              >→</span>
            </a>
          </li>
        </ul>
      </div>

      <div
        class="assemble-art"
        aria-hidden="true"
      >
        <ParallaxArt
          :art="assembleArt"
          class="assemble-stage"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.assemble {
  /* Height of the diagonal cut of the top edge, rising from the bottom left to the top right */
  --assemble-cut: clamp(48px, 8vw, 140px);

  position: relative;
  overflow: hidden;
  background: var(--home-mustard);
  color: var(--home-ink);
  padding: calc(var(--assemble-cut) + 96px) 0 120px;
}

/*
 * The diagonal cut of the top edge: the corner above it is painted over in the color of the
 * section before. (A clip-path on the section would make the browser redraw the moving layers
 * through a mask on every scroll frame.)
 */
.assemble::after {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  height: var(--assemble-cut);
  background: var(--home-bg);
  clip-path: polygon(0 0, 100% 0, 0 100%);
  pointer-events: none;
}

.assemble-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/*
 * Stars everywhere on the text side; gone over the art column, whose own star layers keep clear of
 * the station. The fade is the section color painted over the stars with a growing opacity,
 * which looks the same as masking them but does not make the browser redraw the moving layers
 * through a mask on every scroll frame.
 */
.assemble-backdrop::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, transparent calc(50% - 100px), var(--home-mustard) calc(50% + 20px));
}

/* Taller than the section so the parallax offset never shows an edge */
.backdrop-layer {
  position: absolute;
  inset: -420px 0;
  background-repeat: repeat;
  background-position: center;
}

.assemble-inner {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 48px;
  align-items: center;
}

.assemble-content {
  /* Above the sky layers, which spread from the art under the text column */
  position: relative;
  z-index: 1;
  max-width: 600px;
}

/*
 * Blurred mustard patch behind the text: stars fade out around it, whatever the viewport.
 * It is the shadow of a smaller box, which blurs like `filter: blur(24px)` (a 48px shadow blur
 * is the same 24px deviation) but is cached instead of redrawn on every scroll frame. The box
 * is 72px (3 deviations) inside the patch, where the blurred patch is already solid.
 */
.assemble-content::before {
  content: '';
  position: absolute;
  inset: 32px 16px;
  z-index: -1;
  background: var(--home-mustard);
  box-shadow: 0 0 48px 72px var(--home-mustard);
}

.assemble-lead {
  max-width: 560px;
  margin: 28px 0 0;
  color: var(--home-ink);
  font-size: clamp(1.0625rem, 1.5vw, 1.3125rem);
  line-height: 1.5;
}

.assemble-list {
  max-width: 600px;
  margin: 40px 0 0;
  padding: 0;
  border-top: 3px solid var(--home-ink);
  list-style: none;
}

.assemble-list li {
  margin: 0;
  border-bottom: 3px solid var(--home-ink);
}

.piece {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding: 16px 12px;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

/* Inverted row on hover, like the pills elsewhere on the page */
.piece:hover,
.piece:focus-visible {
  background: var(--home-ink);
  color: var(--home-mustard);
}

.piece-text {
  min-width: 0;
}

.piece-title {
  display: block;
  font-family: var(--home-font-display);
  font-size: clamp(1.375rem, 2vw, 1.75rem);
  font-weight: 900;
  line-height: 1.15;
  letter-spacing: -0.03em;
}

.piece-description {
  display: block;
  margin-top: 4px;
  font-size: 1rem;
  line-height: 1.4;
  opacity: 0.8;
}

.piece-arrow {
  flex: none;
  font-family: var(--home-font-mono);
  font-size: 1.5rem;
  font-weight: 700;
}

.assemble-art {
  justify-self: start;

  /* Bleed past the column into the right gutter and, on wide screens, up to the viewport edge. The station sits inside 80px of transparent padding, so nothing visible is clipped. */
  width: calc(100% + var(--home-gutter) + max(0px, (100vw - 1440px) / 2));
}

.assemble-stage {
  width: 100%;
}

@media (max-width: 959px) {
  .assemble {
    padding: calc(var(--assemble-cut) + 56px) 0 80px;
  }

  .assemble-inner {
    grid-template-columns: minmax(0, 1fr);
  }

  /* Single column: stars all over, the blurred patch keeps the text readable */
  .assemble-backdrop::after {
    display: none;
  }

  /*
   * The heading sits under the art here: cut the sky and debris layers well above the art's
   * bottom edge (their bottom padding + 240 canvas px of parallax drift), so nothing drifts onto it
   */
  /* Cut at the canvas y that is 900 + 240 px above the layer's bottom (900 + 900 below the art top); pieces are small images, so it is per piece */
  .assemble-stage :deep(img[src*='-sky-']) {
    clip-path: inset(0 0 clamp(0%, calc((var(--piece-top) + var(--piece-height) - 660) / var(--piece-height) * 100%), 100%) 0);
  }

  .assemble-stage :deep(img[src*='-debris']) {
    clip-path: inset(0 0 calc((600 + 240) / 2100 * 100%) 0);
  }

  .assemble-art {
    order: -1;
    justify-self: center;
    width: 100%;
    max-width: 640px;
  }
}
</style>
