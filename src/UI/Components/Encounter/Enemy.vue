<template>
  <div v-if="enemiesPresent" class="box-container">
    <div class="box-title">{{ texts.encounters }}</div>
    <p>{{ texts.enemiesToFight }}</p>
    <ul ref="enemy-row" class="enemy-list">
      <li v-for="(enemy, index) of activeEnemies" :key="`${enemy.id}-${index}`"
          :class="game.combinations.getCombineClass(enemy)" @click="game.combinations.tryCombine(enemy)">
        <span class="enemy-name">{{ enemy.name }}</span>
        <div :class="game.combinations.getCombineClass(enemy)" class="inline">
          <button v-if="hasDescription(enemy)" class="btn btn-info btn-sm" type="button"
                  @click="store.showDescription('enemy', enemy, enemy.name)">{{ texts.view }}
          </button>
        </div>
        <sprite :feature="enemy" :on-ready="onReady" class="enemy-picture"/>
      </li>
    </ul>
    <button id="start-combat" class="btn btn-danger" type="button" @click="store.startCombat(game.currentLocation)">
      {{ texts.startCombat }}
    </button>
  </div>
</template>
<script lang="ts" setup>
import {storeToRefs} from "pinia";
import {hasDescription, useStateStore} from 'storyScript';
import {useEncounterRow} from "ui/Composables/EncounterRow";
import {useTemplateRef} from "vue";
import Sprite from "ui/Components/Common/Sprite.vue";

const store = useStateStore();
const {game, enemiesPresent, activeEnemies} = storeToRefs(store);
const {texts} = store.services;

const enemyRowRef = useTemplateRef('enemy-row');
const {onReady} = useEncounterRow(enemyRowRef, 'enemies');

</script>