<template>
  <div :id="`feature-${feature.id ?? feature.name}`"
       :style="{ position: isVisualFeature ? 'absolute': 'relative', width: `${width}px`, height: `${height}px` }"
       class="sprite-viewport">
    <img ref="sprite" :alt="feature.name" class="sprite-img"/>
    <img ref="effect" :alt="feature.currentEffect?.name" class="effect-img"/>
  </div>
</template>
<script lang="ts" setup>
import {IFeature} from "storyScript";
import {useTemplateRef} from "vue";
import {useSpriteAnimation} from "src/UI";

const props = defineProps<{
  feature: IFeature;
  onReady?: (iteration: number) => void;
}>();

const isVisualFeature = Boolean(props.onReady);
const spriteElement = useTemplateRef<HTMLImageElement>('sprite');
const effectElement = useTemplateRef<HTMLImageElement>('effect');

const {
  width,
  height,
} = useSpriteAnimation(spriteElement, effectElement, props.feature, isVisualFeature, props.onReady);

</script>
<style scoped>
.sprite-viewport {
  overflow: hidden;
  display: inline-block;
  vertical-align: middle;
}

.sprite-img, .effect-img {
  position: absolute;
  transform-origin: 0 0;
  image-rendering: pixelated;
  visibility: hidden;
}

.sprite-img, .effect-img {
  left: 0;
  top: 0;
}

.sprite-img {
  z-index: 10;
}

.effect-img {
  z-index: 20;
}
</style>