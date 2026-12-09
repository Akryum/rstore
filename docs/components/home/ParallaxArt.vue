<script lang="ts" setup>
import type { Illustration } from './parallaxLayers'
import type { ParallaxOrigin } from './useParallax'
import { useTemplateRef } from 'vue'
import { layerBox } from './parallaxLayers'
import { useParallax } from './useParallax'

const props = withDefaults(defineProps<{
  /** Layered illustration to stack. */
  art: Illustration
  /** Where the scroll offset is measured from, see {@link ParallaxOrigin}. */
  origin?: ParallaxOrigin
}>(), {
  origin: 'center',
})

useParallax(useTemplateRef('stage'), props.origin)
</script>

<template>
  <!-- Box of the scene canvas; parents size and place it like the former single <img> -->
  <div
    ref="stage"
    class="parallax-art"
    :style="{ aspectRatio: `${art.width} / ${art.height}` }"
    aria-hidden="true"
  >
    <img
      v-for="layer in art.layers"
      :key="layer.src"
      :src="layer.src"
      :style="layerBox(art, layer)"
      :data-parallax-rate="layer.rate"
      class="parallax-layer"
      alt=""
    >
  </div>
</template>

<style scoped>
/* Low specificity so the parent's placement class wins */
:where(.parallax-art) {
  position: relative;
  pointer-events: none;
  user-select: none;
}

.parallax-layer {
  position: absolute;
  max-width: none;
}
</style>
