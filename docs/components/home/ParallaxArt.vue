<script lang="ts" setup>
import type { Illustration } from './parallaxLayers'
import type { ParallaxOrigin } from './useParallax'
import { useTemplateRef } from 'vue'
import { layerPieces } from './layerPieces'
import { useParallax } from './useParallax'

const props = withDefaults(defineProps<{
  /** Layered illustration to stack. */
  art: Illustration
  /** Where the scroll offset is measured from, see {@link ParallaxOrigin}. */
  origin?: ParallaxOrigin
  /** Loads the layers right away (art above the fold); otherwise they load when near the viewport. */
  eager?: boolean
}>(), {
  origin: 'center',
  eager: false,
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
    <!-- One element per layer carries the parallax, so a layer made of many pieces is one animation -->
    <div
      v-for="layer in art.layers"
      :key="layer.src"
      :style="{ '--parallax-rate': layer.rate }"
      :class="{ 'parallax-layer': layer.rate }"
      class="art-layer"
    >
      <img
        v-for="piece in layerPieces(art, layer)"
        :key="piece.key"
        :src="piece.src"
        :style="{ ...piece.style,
                  '--piece-top': piece.top,
                  '--piece-height': piece.height }"
        :loading="eager ? 'eager' : 'lazy'"
        class="art-piece"
        decoding="async"
        alt=""
      >
    </div>
  </div>
</template>

<style scoped>
/* Low specificity so the parent's placement class wins */
:where(.parallax-art) {
  position: relative;
  pointer-events: none;
  user-select: none;
}

/* The layer covers the stage; its pieces are placed over it like the stage itself */
.art-layer {
  position: absolute;
  inset: 0;
}

.art-piece {
  position: absolute;
  max-width: none;
}
</style>
