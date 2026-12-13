import {computed, onMounted, onUnmounted, onUpdated, Ref, watch} from "vue";
import {useStateStore} from "ui/StateStore";
import {useMediaStore} from "ui/mediaStore";
import {storeToRefs} from "pinia";
import {isTouchDevice} from 'src/constants';
import {IFeature} from "storyScript";

export function useVisualFeatures(locationFeatures: Ref<HTMLDivElement>, featureImage: Ref<HTMLImageElement>) {
    const stateStore = useStateStore();
    const mediaStore = useMediaStore();

    const {game, defaultCombination, combinationCursor} = storeToRefs(stateStore);
    const {scalingFactor, scalingIteration} = storeToRefs(mediaStore);

    const location = computed(() => game.value.currentLocation);
    const locationImageOriginalWidth = new Map<string, number>();
    const areaOriginalCoordinates = new Map<string, string>();
    const locationId = computed(() => game.value.currentLocation.id);
    const combinationPicture = computed(() => game.value.combinations.activeCombination?.selectedCombinationAction?.picture ?? defaultCombination.value?.picture);

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let round: { iteration: number, count: number, resolve: (value?: unknown) => void } = null;

    /**
     * Callback for sprites to report back once they are done updating.
     * @param iteration The iteration number for this round of updates.
     */
    const onReady = (iteration: number) => {
        if (!round || round.iteration !== iteration) {
            return;
        }

        if (++round.count === location.value.features.length) {
            round.resolve();
        }
    };

    const spritesReady = async () => {
        const readyPromise = new Promise((resolve) => {
            round = {iteration: scalingIteration.value, count: 0, resolve};
        });

        await readyPromise;
    }

    // Hide all sprites before a resize timeout starts so the sprites don't appear to teleport when the screen is resized. 
    // Show all sprites at once when updating is complete
    const changeSpriteVisibility = (visibility: string) => {
        const spriteContainers = Array.from(locationFeatures.value.querySelectorAll('img.sprite-img, img.combination-symbol')) as HTMLImageElement[];
        spriteContainers.forEach(c => c.style.visibility = visibility);
    }

    const calculateFactor = () => {
        if (!locationFeatures.value) {
            return;
        }

        const mainImage = locationFeatures.value.querySelector('img');
        mediaStore.setScalingFactor(mainImage.width / locationImageOriginalWidth.get(game.value.currentLocation.id));
    }

    const update = async () => {
        const oldFactor = scalingFactor.value;
        const iteration = scalingIteration.value;
        calculateFactor();

        if (scalingFactor.value !== oldFactor || iteration === 0) {
            await spritesReady();
            await prepareFeatures();
        }

        changeSpriteVisibility('visible');
    }

    const resizeListener = async () => {
        if (!locationFeatures.value) {
            return;
        }

        changeSpriteVisibility('hidden');

        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(async () => {
            await update();
        }, 150);
    };

    onMounted(async () => {
        window.addEventListener('resize', resizeListener);

        if (!featureImage.value) {
            return;
        }

        await featureImage.value.decode().catch(() => null);

        if (!locationImageOriginalWidth.has(locationId.value)) {
            locationImageOriginalWidth.set(locationId.value, featureImage.value.naturalWidth);
        }

        await update();
    });

    onUnmounted(() => {
        window.removeEventListener('resize', resizeListener);
    })

    onUpdated(async () => {
        if (!featureImage.value) {
            return;
        }

        await featureImage.value.decode().catch(() => null);

        if (!locationImageOriginalWidth.has(locationId.value)) {
            locationImageOriginalWidth.set(locationId.value, featureImage.value.naturalWidth);
        }

        mediaStore.nextScalingIteration();
        await spritesReady();
        await prepareFeatures();
        changeSpriteVisibility('visible');
    });

    watch(() => game.value.combinations.activeCombination, () => setCombinationSymbols());

    const getFeatureClass = (feature: IFeature) => feature.interactive === false ? '' : 'feature-cursor';

    const prepareFeatures = async () => {
        if (!locationFeatures.value) {
            return;
        }

        // Reposition areas and images for features and add symbols for the active combination.
        const areas = Array.from(locationFeatures.value.querySelectorAll('area'));

        for (const area of areas) {
            const featureId = area.id.split('-')[2];
            const areaKey = `${locationId.value}-${featureId}`;

            if (!areaOriginalCoordinates.has(areaKey)) {
                areaOriginalCoordinates.set(areaKey, area.coords);
            }

            const originalCoords = areaOriginalCoordinates.get(areaKey);
            const calculatedCoords = originalCoords.split(',').map(c => Math.round(parseInt(c.trim()) * scalingFactor.value));
            area.coords = calculatedCoords.join(',');

            // Calculate the center of the area to place a symbol later on.
            let totalX = 0, totalY = 0;

            calculatedCoords.forEach((c, i) => {
                (i + 1) % 2 !== 0 ? totalX += c : totalY += c;
            })

            const avgX = Math.round(totalX / (calculatedCoords.length / 2));
            const avgY = Math.round(totalY / (calculatedCoords.length / 2));
            area.dataset.imageCoords = `${avgX},${avgY}`;
            positionFeatureImage(featureId, avgX, avgY);
            setCombinationSymbols();
        }
    }

    const positionFeatureImage = (featureId: string, x: number, y: number) => {
        const feature = game.value.currentLocation.features.get(featureId);

        if (!feature?.picture && !feature?.cues) {
            return;
        }

        const featureContainer = Array.from(locationFeatures.value.querySelectorAll('div.sprite-viewport'))
            .find(a => a.id.split('-')[1] === featureId) as HTMLDivElement;

        if (!featureContainer) {
            return;
        }

        const featureImage = featureContainer.querySelector('img');
        const naturalDimensions = featureImage.dataset.dimensions.split(',').map(c => parseInt(c));
        const top = Math.round(y - Math.round(naturalDimensions[1] * scalingFactor.value) / 2);
        const left = Math.round(x - Math.round(naturalDimensions[0] * scalingFactor.value) / 2);
        featureContainer.style.top = top + 'px';
        featureContainer.style.left = left + 'px';
    }

    const setCombinationSymbols = () => {
        if (!isTouchDevice || !locationFeatures.value) {
            return;
        }

        const areas = Array.from(locationFeatures.value.querySelectorAll('area'));
        const existingSymbols = Array.from(locationFeatures.value.querySelectorAll('.combination-symbol'));

        existingSymbols?.forEach(s => {
            const symbolImage = s as HTMLImageElement;
            symbolImage.onclick = null;
            locationFeatures.value.removeChild(symbolImage);
        });

        if (!combinationPicture.value) {
            return;
        }

        areas?.forEach(a => {
            const coords = a.dataset.imageCoords?.split(',').map(c => parseInt(c));

            if (!coords || !coords.length) {
                return;
            }

            const featureId = a.id.split('-')[2];
            const feature = game.value.currentLocation.features.get(featureId);

            if (!feature || feature.interactive === false) {
                return;
            }

            const image = document.createElement('img');
            image.src = `resources/${combinationPicture.value}`;
            const imageWidth = Math.round(combinationCursor.value.dimensions.width * scalingFactor.value);
            const imageHeight = Math.round(combinationCursor.value.dimensions.height * scalingFactor.value);
            const imagePosX = Math.round(coords[0] - imageWidth / 2);
            const imagePosY = Math.round(coords[1] - imageHeight / 2);

            image.style.position = 'absolute';
            image.style.width = imageWidth + 'px';
            image.style.height = imageHeight + 'px';
            image.style.top = `${imagePosY}px`;
            image.style.left = `${imagePosX}px`;
            image.classList.add('combination-symbol');
            image.onclick = async () => await game.value.combinations.tryCombine(feature);
            locationFeatures.value.appendChild(image);
        });
    }

    return {
        location,
        onReady,
        getFeatureClass
    }
}