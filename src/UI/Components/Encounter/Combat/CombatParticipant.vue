<template>
  <div class="participant">
    <div class="participant-data">
      <h4>{{ participant.name }}</h4>
      <p :class="healthClass">
        {{ texts.format(hitPointText, [participant.currentHitpoints?.toString(), participant.hitpoints.toString()]) }}
      </p>
    </div>
    <div class="participant-image">
      <sprite :feature="participant" class="combat-participant" :on-ready="onReady"></sprite>
    </div>
  </div>
</template>
<script lang="ts" setup>
import {IActor, useStateStore} from 'storyScript';
import {computed} from "vue";

const store = useStateStore();
const {texts} = store.services;

const {participant} = defineProps<{
  participant: IActor;
  onReady?: (iteration: number) => void;
}>();

const healthClass = computed(() => participant.type ? 'enemy-health' : 'character-health');
const hitPointText = computed(() => participant.type ? texts.enemyHitpoints : texts.characterHitpoints);

</script>