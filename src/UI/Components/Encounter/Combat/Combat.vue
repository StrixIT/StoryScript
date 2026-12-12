<template>
  <modal-dialog :canClose="!enemiesPresent"
                :closeButton="true"
                :openState="PlayState.Combat"
                :title="texts.combatTitle">
    <div v-if="enemiesPresent" id="combat">
      <h3 class="combat-header">{{ game.combat.roundHeader }}</h3>

      <ul ref="enemy-row" class="combat-list enemy-row">
        <li v-for="enemy of game.combat.enemies" :key="enemy.id" :class="rowClass(enemy)">
          <combat-participant :on-ready="onReady" :participant="enemy"></combat-participant>
        </li>
      </ul>

      <ul ref="character-row" class="combat-list character-row">
        <li v-for="turn of game.combat" :key="turn.character.id" :class="rowClass(turn.character)">
          <combat-participant :on-ready="onReady" :participant="turn.character"></combat-participant>
          <combat-target-select :setup="game.combat" :turn="turn"></combat-target-select>
        </li>
      </ul>

      <div class="fight-row">
        <button
            :disabled="!actionsEnabled"
            class="btn btn-danger"
            type="button"
            @click="fight()">
          {{ texts.fight }}
        </button>
      </div>

      <combat-actions :actions="game.currentLocation.combatActions" :enabled="actionsEnabled"></combat-actions>
    </div>

    <combat-win v-else :winnings="game.combat.winnings"></combat-win>

    <fieldset class="combatlog">
      <legend>{{ texts.messages }}</legend>
      <ul class="list-unstyled action-log">
        <li v-for="message of game.combatLog">{{ message }}</li>
      </ul>
    </fieldset>
  </modal-dialog>
</template>
<script lang="ts" setup>
import {storeToRefs} from "pinia";
import {ModalDialog, PlayState, useCombat, useStateStore} from 'storyScript';
import {useTemplateRef} from "vue";

const store = useStateStore();
const {game, enemiesPresent} = storeToRefs(store);
const {texts} = store.services;

const enemyRowRef = useTemplateRef('enemy-row');
const characterRowRef = useTemplateRef('character-row');
const {actionsEnabled, rowClass, onReady, fight} = useCombat(enemyRowRef, characterRowRef);

</script>