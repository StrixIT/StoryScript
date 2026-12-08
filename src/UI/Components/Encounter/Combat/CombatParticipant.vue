<template>
  <div ref="participant-container" class="combat-participant-container">
    <h4>{{ participant.name }}</h4>
    <p :class="healthClass">
      {{ texts.format(hitPointText, [participant.currentHitpoints?.toString(), participant.hitpoints.toString()]) }}
    </p>
    <sprite :feature="participant" class="combat-participant"></sprite>
  </div>
</template>
<script lang="ts" setup>
import {ICombatParticipant, useStateStore} from 'storyScript';
import {computed} from "vue";

const store = useStateStore();
const {texts} = store.services;

const {participant} = defineProps<{
  participant: ICombatParticipant;
}>();

const healthClass = computed(() => participant.type ? 'enemy-health' : 'character-health');
const hitPointText = computed(() => participant.type ? texts.enemyHitpoints : texts.characterHitpoints);

</script>