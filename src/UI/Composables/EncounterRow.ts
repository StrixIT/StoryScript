import {computed, onMounted, onUpdated, Ref} from "vue";
import {useStateStore} from "src/UI";
import {storeToRefs} from "pinia";
import {IEnemy} from "storyScript";

export function useEncounterRow(rowRef: Ref<HTMLUListElement>, type: string) {
    const store = useStateStore();
    const {game} = storeToRefs(store);

    let round: { count: number, resolve: (value?: unknown) => void } = null;
    
    const rowElements = computed(() => game.value.currentLocation[type].filter((e: IEnemy) => !e.inactive).length);

    const onReady = () => {
        if (!round) {
            return;
        }

        if (++round.count === rowElements.value) {
            round.resolve();
        }
    };

    const spritesReady = async () => {
        const readyPromise = new Promise((resolve) => {
            round = {count: 0, resolve};
        });

        await readyPromise;
    }

    onMounted(async () => {
        await update();
    });

    onUpdated(async () => {
        await update();
    });

    const update = async () => {
        await spritesReady();

        const cssColumns = window.getComputedStyle(rowRef.value).gridTemplateColumns?.split(' ').length;

        if (cssColumns !== rowElements.value) {
            rowRef.value.style.gridTemplateColumns = `repeat(${rowElements.value}, 1fr)`;
        }
    }

    return {
        onReady
    }
}