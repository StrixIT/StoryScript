<template>
  <div :id="`feature-${feature.id ?? feature.name}`"
       :style="{ position: props.isVisualFeature ? 'absolute': 'relative', width: `${width}px`, height: `${height}px` }"
       class="sprite-viewport">
    <img ref="sprite" :alt="feature.name" class="sprite-img"/>
    <img ref="effect" :alt="feature.currentEffect?.name" class="effect-img"/>
  </div>
</template>
<script lang="ts" setup>
import {IFeature} from "storyScript";
import {useTemplateRef} from "vue";
import {useSpriteAnimation} from "src/UI";

const emit = defineEmits(['ready']);

const props = defineProps<{
  feature: IFeature;
  isVisualFeature?: boolean;
  onResize?: (version: number) => void;
}>();

const spriteElement = useTemplateRef<HTMLImageElement>('sprite');
const effectElement = useTemplateRef<HTMLImageElement>('effect');

const {
  width,
  height,
  ready
} = useSpriteAnimation(spriteElement, effectElement, props.feature, props.isVisualFeature, props.onResize);

ready.then(() => emit('ready', props.feature.id));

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