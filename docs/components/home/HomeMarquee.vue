<script lang="ts" setup>
/** Words shown in the ink strip under the hero. */
const words = ['Normalized', 'Reactive', 'Optimistic', 'Offline', 'Typed']
</script>

<template>
  <section
    class="marquee"
    aria-label="rstore traits"
  >
    <ul class="marquee-list">
      <template
        v-for="(word, index) in words"
        :key="word"
      >
        <li
          v-if="index > 0"
          class="marquee-star"
          aria-hidden="true"
        >
          ✦
        </li>
        <li class="marquee-word">
          {{ word }}
        </li>
      </template>
    </ul>
  </section>
</template>

<style scoped>
.marquee {
  background: var(--home-ink);
  color: var(--home-cream);
}

.dark .marquee {
  border-block: 1px solid var(--home-line);
}

.marquee-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 24px;
  box-sizing: border-box;
  width: 100%;
  max-width: 1440px;
  min-height: 80px;
  margin: 0 auto;
  /* Same gutters as .home-container so the words line up with the page content */
  padding: 16px var(--home-gutter);
  list-style: none;
  font-family: var(--home-font-display);
  font-size: clamp(1rem, 1.8vw, 1.625rem);
  font-weight: 900;
  letter-spacing: 0.115em;
  text-transform: uppercase;
}

.marquee-list li {
  margin: 0;
}

.marquee-star {
  color: var(--home-mustard);
}

/* When the words wrap, separators would dangle at line ends: drop them */
@media (max-width: 959px) {
  .marquee-list {
    justify-content: center;
  }

  .marquee-star {
    display: none;
  }
}
</style>
