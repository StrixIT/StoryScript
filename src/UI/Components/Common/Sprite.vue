<template>
  <div class="sprite-viewport" :id="`feature-${feature.id}`" :style="{ width: `${width}px`, height: `${height}px` }">
    <img ref="sprite" class="sprite-img" :alt="feature.name" />
  </div>
</template>
<script setup lang="ts">
import {IFeature} from "storyScript";
import {useTemplateRef} from "vue";
import {useSpriteAnimation} from "src/UI";

const props = defineProps<{
  useScaling?: boolean;
  feature: IFeature;
}>();

const spriteElement = useTemplateRef<HTMLImageElement>('sprite');

const {width, height} = useSpriteAnimation(spriteElement, props.feature, props.useScaling);

</script>
<style scoped>
.sprite-viewport {
  position: absolute;
  overflow: hidden;
}

.sprite-img {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  image-rendering: pixelated;
  visibility: hidden;   /* shown only once the first file is ready */
}
</style>