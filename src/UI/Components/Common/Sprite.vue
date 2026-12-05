<template>
  <div ref="viewport" class="sprite-viewport" :id="`feature-${feature.id}`" :style="{ width: `${width}px`, height: `${height}px` }">
    <img ref="sprite" class="sprite-img" :alt="feature.name" />
  </div>
</template>
<script setup lang="ts">
import {IFeature} from "storyScript";
import {useTemplateRef} from "vue";
import {useSpriteAnimation} from "src/UI";

const props = defineProps<{
  isVisualFeature?: boolean;
  feature: IFeature;
}>();

const viewPortElement = useTemplateRef<HTMLImageElement>('viewport');
const spriteElement = useTemplateRef<HTMLImageElement>('sprite');

const {width, height} = useSpriteAnimation(viewPortElement, spriteElement, props.feature, props.isVisualFeature);

</script>
<style scoped>
.sprite-viewport {
  overflow: hidden;
  display: inline-block;
  vertical-align: middle;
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