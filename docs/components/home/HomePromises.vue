<script lang="ts" setup>
import ParallaxArt from './ParallaxArt.vue'
import { promiseArts } from './parallaxLayers'

/** The three promise cards, each with its own surface color and illustration. */
const promises = [
  {
    title: ['Normalized', 'cache'],
    description: 'Each record is stored once, by collection and key. Every query reads from it.',
    art: promiseArts.cache,
    tone: 'red',
  },
  {
    title: ['Any', 'backend'],
    description: 'Collection hooks or a plugin call your API. Components do not depend on it.',
    art: promiseArts.backend,
    tone: 'teal',
  },
  {
    title: ['Optimistic', 'writes'],
    description: 'Mutations update the cache immediately and reconcile with the server. Offline writes are queued.',
    art: promiseArts.spinners,
    tone: 'mustard',
  },
]
</script>

<template>
  <section class="promises">
    <div class="home-container">
      <div class="promises-header">
        <h2 class="home-display rs-display">
          How it works
        </h2>
        <p class="promises-lead">
          Records are cached once on the client.
          Writes update the cache before the server answers.
        </p>
      </div>

      <div class="promises-grid">
        <article
          v-for="promise in promises"
          :key="promise.tone"
          class="promise"
          :class="`is-${promise.tone}`"
        >
          <ParallaxArt
            :art="promise.art"
            class="promise-art"
          />
          <h3 class="promise-title">
            {{ promise.title[0] }}<br>{{ promise.title[1] }}
          </h3>
          <p class="promise-description">
            {{ promise.description }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.promises {
  background: var(--home-bg);
  color: var(--home-fg);
  padding: 80px 0 110px;
}

.promises-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 540px);
  gap: 24px 60px;
  align-items: start;
}

.promises-lead {
  margin: 24px 0 0;
  color: var(--home-muted);
  font-size: clamp(1.125rem, 1.55vw, 1.375rem);
  line-height: 1.45;
}

.promises-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 40px;
  margin-top: 64px;
}

/* Art layers shift with scroll and are padded past the art box: the card edge clips them */
.promise {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 560px;
  padding: 0 32px 36px;
  color: var(--home-cream);
}

.promise.is-red {
  background: var(--home-red);
}

.promise.is-teal {
  background: var(--home-teal);
}

.promise.is-mustard {
  background: var(--home-mustard);
  color: var(--home-ink);
}

/* The art is designed edge to edge at the top of the card */
.promise-art {
  width: calc(100% + 64px);
  max-width: none;
  height: auto;
  margin: 0 -32px;
}

/* Text paints above the art layers, which are positioned */
.promise-title,
.promise-description {
  position: relative;
}

.promise-title {
  margin: auto 0 0;
  padding: 0;
  border: none;
  color: inherit;
  font-family: var(--home-font-display);
  font-size: clamp(2.5rem, 4.2vw, 3.75rem);
  font-weight: 900;
  line-height: 0.92;
  letter-spacing: -0.05em;
}

/* Bottom-aligned three-line box keeps titles on the same line across cards */
.promise-description {
  display: flex;
  align-items: flex-end;
  min-height: 4.2em;
  max-width: 340px;
  margin: 36px 0 0;
  font-size: 1.125rem;
  line-height: 1.4;
  opacity: 0.9;
}

@media (max-width: 959px) {
  .promises-header {
    grid-template-columns: 1fr;
  }

  .promises-lead {
    margin-top: 0;
  }

  .promises-grid {
    grid-template-columns: 1fr;
    gap: 24px;
    margin-top: 40px;
  }

  .promise {
    min-height: 0;
  }

  .promise-art {
    align-self: center;
    width: min(calc(100% + 64px), 400px);
    margin: 0;
  }

  .promise-title {
    margin-top: 8px;
  }

  .promise-description {
    display: block;
    min-height: 0;
    margin-top: 20px;
  }
}
</style>
