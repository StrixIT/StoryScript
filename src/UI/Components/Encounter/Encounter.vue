<template>
  <div v-if="activePersons.length > 0 && !enemiesPresent" id="encounters" class="box-container">
    <div class="box-title">{{ texts.encounters }}</div>
    <ul ref="encounter-row" class="encounter-list">
      <li v-for="(person, index) of activePersons" :key="`${person.id}-${index}`"
          :class="game.combinations.getCombineClass(person)" @click="game.combinations.tryCombine(person)">
        <span class="person-name">{{ person.name }}</span>
        <div class="inline">
          <button v-if="person.conversation" class="btn btn-info talk" type="button"
                  @click="conversationService.talk(person)">
            {{ texts.format(texts.talk, [person.name]) }}
          </button>
          <button v-if="person.trade" class="btn btn-info trade" type="button"
                  @click="store.trade(game.currentLocation, person)">
            {{ texts.format(texts.trade, [person.name]) }}
          </button>
          <button v-if="hasDescription(person)" class="btn btn-info examine" type="button"
                  @click="store.showDescription('person', person, person.name)">
            {{ texts.format(texts.examine, [person.name]) }}
          </button>
          <button v-if="person.canAttack === undefined || person.canAttack === true" class="btn btn-danger"
                  type="button" @click="store.startCombat(game.currentLocation, person)">
            {{ texts.format(texts.attack, [person.name]) }}
          </button>
        </div>
        <sprite :feature="person" :on-ready="onReady" class="person-picture"/>
      </li>
    </ul>
  </div>
</template>
<script lang="ts" setup>
import {storeToRefs} from "pinia";
import {hasDescription, useStateStore} from 'storyScript';
import {useTemplateRef} from "vue";
import {useEncounterRow} from "ui/Composables/EncounterRow";

const store = useStateStore();
const {game, enemiesPresent, activePersons} = storeToRefs(store);
const {texts, conversationService} = store.services;

const encounterRowRef = useTemplateRef('encounter-row');
const {onReady} = useEncounterRow(encounterRowRef, 'persons');

</script>