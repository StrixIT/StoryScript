import {computed, onMounted, onUnmounted, ref, Ref} from "vue";
import {IActor} from "src/Engine";
import {useStateStore} from "src/UI";
import {storeToRefs} from "pinia";

export function useCombat(enemyRowRef: Ref<HTMLUListElement>, characterRowRef: Ref<HTMLUListElement>,) {
    const store = useStateStore();
    const {game} = storeToRefs(store);
    const {combatService} = store.services;

    const actionsEnabled = ref(true);

    /**
     * Use a separate array for the display of enemies here so we can keep showing defeated
     * enemies while continuing combat with only the ones left.
     */
    const enemies = ref([...game.value.combat.enemies]);

    const rowClass = (participant: IActor) => participant.currentHitpoints <= 0 ? 'unavailable' : '';

    const fight = (): void => {
        actionsEnabled.value = false;

        Promise.resolve(combatService.fight(game.value.combat)).then(() => {
            actionsEnabled.value = true;
        });
    }

    let round: { count: number, resolve: (value?: unknown) => void } = null;

    const roundLength = computed(() => {
        const numberOfEnemySprites = game.value.combat.enemies.filter(actorsWithSpriteFilter).length;
        const numberOfCharacterSprites = game.value.combat.characters.filter(actorsWithSpriteFilter).length;
        return numberOfEnemySprites + numberOfCharacterSprites;
    });

    const actorsWithSpriteFilter = (a: IActor) => a.picture ?? (a.cues && Object.values(a.cues).some(c => c.animation || c.image));

    const onReady = () => {
        if (!round) {
            return;
        }

        if (++round.count === roundLength.value) {
            round.resolve();
        }
    };

    const spritesReady = async () => {
        const readyPromise = new Promise((resolve) => {
            round = {count: 0, resolve};
        });

        await readyPromise;
    }

    const centerActors = (element: HTMLElement, numberOfActors: number) => {
        const cssColumns = window.getComputedStyle(element).gridTemplateColumns?.split(' ').length;

        if (cssColumns !== numberOfActors) {
            element.style.gridTemplateColumns = `repeat(${numberOfActors}, 1fr)`
        }

        Array.from(element.querySelectorAll('li')).forEach(el => {
            el.style.justifySelf = 'center';
        });
    }

    const resetCenter = (element: HTMLElement) => {
        Array.from(element.querySelectorAll('li')).forEach(el => {
            el.style.justifySelf = 'normal';
        });
    }

    const update = async () => {
        await spritesReady();
        centerActors(enemyRowRef.value, game.value.combat.enemies.length);
        centerActors(characterRowRef.value, game.value.combat.characters.length);
    }

    onMounted(async () => {
        window.addEventListener('resize', resizeListener);
        await update();
    });

    onUnmounted(() => {
        window.removeEventListener('resize', resizeListener);
    });

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const resizeListener = async () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(async () => {
            resetCenter(enemyRowRef.value);
            resetCenter(characterRowRef.value);
            await update();
        }, 150);
    }
    
    return {
        actionsEnabled,
        enemies,
        rowClass,
        fight,
        onReady
    }
}