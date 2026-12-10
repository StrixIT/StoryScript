<template>
  <div v-if="location?.features?.collectionPicture" id="location-visual" class="box-container">
    <div class="box-title" v-html="texts.format(texts.youAreHere, [location.name])"></div>
    <div id="visual-features" ref="location-features">
      <img :alt="location.name" :src="`resources/${location.features.collectionPicture}`" :usemap="'#' + location.id"
           ref="features-image">
      <map :name="location.id">
        <area v-for="feature of location.features" :id="`feature-area-${feature.id}`" :alt="feature.name"
              :class="getFeatureClass(feature)" :coords="feature.coords"
              :shape="feature.shape" href="#" @click="game.combinations.tryCombine(feature)"/>
      </map>
      <div v-for="feature of location.features" :key="feature.id">
        <sprite :feature="feature"
                :is-visual-feature="true"
                :class="getFeatureClass(feature)"
                class="feature-picture feature-cursor"
                @click="game.combinations.tryCombine(feature)"
                @ready="onSpriteReady"
                @resize="onResized"></sprite>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
import {storeToRefs} from "pinia";
import {useStateStore, useVisualFeatures} from 'storyScript';
import {useTemplateRef} from "vue";

const store = useStateStore();
const {game} = storeToRefs(store);
const {texts} = store.services;

const containerRef = useTemplateRef('location-features');
const imageRef = useTemplateRef('features-image');
const {location, getFeatureClass, onSpriteReady, onResized} = useVisualFeatures(containerRef, imageRef);

</script>