<script lang="ts" setup>
import HomeCode from './HomeCode.vue'
import ParallaxArt from './ParallaxArt.vue'
import { setupArt } from './parallaxLayers'

/** The three getting started steps with a minimal snippet each. */
const steps = [
  {
    title: 'Define collections',
    description: 'Declare each collection with its TypeScript type.',
    code: `const todos = withItemType<Todo>()
  .defineCollection({ name: 'todos' })`,
  },
  {
    title: 'Connect a backend',
    description: 'Implement the fetch and write hooks, or install a plugin.',
    code: `fetchMany: () => fetch('/api/todos')
  .then(r => r.json()),`,
  },
  {
    title: 'Query and mutate',
    description: 'Read with query(). Write with create, update and delete.',
    code: `const { data } = await store.todos
  .query(q => q.many())`,
  },
]
</script>

<template>
  <section class="steps">
    <div class="steps-inner home-container">
      <div
        class="steps-art"
        aria-hidden="true"
      >
        <ParallaxArt
          :art="setupArt"
          class="steps-stage"
        />
      </div>

      <div class="steps-content">
        <h2 class="home-display rs-display">
          Setup
        </h2>

        <ol class="steps-list">
          <li
            v-for="(step, index) in steps"
            :key="step.title"
            class="step"
          >
            <div
              class="step-number"
              aria-hidden="true"
            >
              {{ String(index + 1).padStart(2, '0') }}
            </div>
            <div class="step-body">
              <h3 class="step-title">
                {{ step.title }}
              </h3>
              <p class="step-description">
                {{ step.description }}
              </p>
              <HomeCode
                :code="step.code"
                class="step-code"
              />
            </div>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<style scoped>
.steps {
  position: relative;
  overflow: hidden;
  background: var(--home-bg);
  color: var(--home-fg);
  padding: 90px 0 110px;
}

.steps-inner {
  position: relative;
}

/* Illustration on the left (scaled-down canvas so the planet and every orbit stay whole) */
.steps-art {
  position: absolute;
  top: 50%;
  left: -480px;
  width: 1214px;
  height: 771px;
  transform: translateY(-50%);
  pointer-events: none;
  user-select: none;
}

/* Scene canvas box (1480x940) holding the depth layers, see parallaxLayers.ts */
.steps-stage {
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
}

.steps-content {
  position: relative;
  z-index: 1;
  max-width: 660px;
  margin-left: auto;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 48px;
  margin: 64px 0 0;
  padding: 0;
  list-style: none;
}

.step {
  display: grid;
  grid-template-columns: clamp(90px, 9vw, 130px) minmax(0, 1fr);
  gap: 24px;
  margin: 0;
}

.step-number {
  color: var(--home-red);
  font-family: var(--home-font-display);
  font-size: clamp(4rem, 6.5vw, 6rem);
  font-weight: 900;
  line-height: 0.8;
  letter-spacing: -0.05em;
}

.step-body {
  min-width: 0;
}

.step-title {
  margin: 0;
  padding: 0;
  border: none;
  color: var(--home-fg);
  font-family: var(--home-font-display);
  font-size: clamp(1.75rem, 2.8vw, 2.5rem);
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: -0.0375em;
}

.step-description {
  margin: 10px 0 18px;
  color: var(--home-muted);
  font-size: clamp(1.0625rem, 1.4vw, 1.25rem);
  line-height: 1.45;
}

.step-code {
  padding: 20px 22px;
  border-radius: 12px;
  background: var(--home-ink);
  font-size: clamp(0.8125rem, 1.05vw, 0.9375rem);
  line-height: 1.6;
}

.dark .step-code {
  box-shadow: inset 0 0 0 1px var(--home-line);
}

/* Smaller desktop: scale the art down further and give the text less width */
@media (max-width: 1439px) {
  .steps-art {
    left: -409px;
    width: 1066px;
    height: 677px;
  }

  .steps-content {
    max-width: 580px;
  }
}

/* Narrow: art above the steps, cropped to the planet */
@media (max-width: 1199px) {
  .steps {
    padding: 64px 0 80px;
  }

  .steps-inner {
    display: flex;
    flex-direction: column;
  }

  .steps-content {
    max-width: none;
    margin-left: 0;
  }

  .steps-art {
    position: relative;
    top: auto;
    left: auto;
    align-self: flex-start;
    order: -1;
    width: min(100%, 520px);
    height: auto;
    aspect-ratio: 1000 / 940;
    margin: 0 0 32px;
    transform: none;
    overflow: hidden;
  }

  /* Crop the 1480px wide scene to its right 1000px so the whole planet and its orbits show */
  .steps-stage {
    right: auto;
    left: -48%;
    width: 148%;
    height: auto;
  }

  .steps-list {
    gap: 40px;
    margin-top: 40px;
  }
}

@media (max-width: 639px) {
  .step {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>
