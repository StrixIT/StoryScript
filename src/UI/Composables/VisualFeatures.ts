import {computed, nextTick, onMounted, onUnmounted, onUpdated, Ref, watch} from "vue";
import {useStateStore} from "ui/StateStore";
import {useMediaStore} from "ui/mediaStore";
import {storeToRefs} from "pinia";
import {isTouchDevice} from 'src/constants';
import {IFeature} from "storyScript";

export function useVisualFeatures(locationFeatures: Ref<HTMLDivElement>, featureImage: Ref<HTMLImageElement>) {
    const stateStore = useStateStore();
    const mediaStore = useMediaStore();
    
    const {game, defaultCombination, combinationCursor,} = storeToRefs(stateStore);
    const {scalingFactor, scalingFactorVersion} = storeToRefs(mediaStore);

    const location = computed(() => game.value.currentLocation);
    const locationImageOriginalWidth = new Map<string, number>();
    const areaOriginalCoordinates = new Map<string, string>();
    const locationId = computed(() => game.value.currentLocation.id);
    const combinationPicture = computed(() => game.value.combinations.activeCombination?.selectedCombinationAction?.picture ?? defaultCombination.value?.picture);

    let readyCount = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let round = null; // { version, count, resolve }
    
    const calculateFactor = () => {
        if (!locationFeatures.value) {
            return;
        }

        const mainImage = locationFeatures.value.querySelector('img');
        mediaStore.setScalingFactor(mainImage.width / locationImageOriginalWidth.get(game.value.currentLocation.id));
    }

    const resizeListener = async () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(async () => {
            const oldFactor = scalingFactor.value;
            calculateFactor();
    
            if (scalingFactor.value !== oldFactor) {
                const spritesResized = new Promise((resolve) => {
                    round = { version: scalingFactorVersion.value, count: 0, resolve };
                });
    
                await spritesResized;
                await prepareFeatures();
            }
        }, 150);
    };

    const onSpriteReady = async () => {
        if (++readyCount === location.value.features.length) {
            await featureImage.value.decode().catch(() => null);
            await initFeatures();
        }
    };

    /**
     * Callback for sprites once they resized.
     * @param version
     */
    const onResized = (version) => {
        if (!round || round.version !== version) {
            return;
        }
        
        if (++round.count === location.value.features.length) {
            round.resolve();
        }
    };
    
    onMounted(() => {
        window.addEventListener('resize', resizeListener);
    });

    onUnmounted(() => {
        window.removeEventListener('resize', resizeListener);
    })

    onUpdated(async () => {
        await prepareFeatures();
    });

    watch(() => game.value.combinations.activeCombination, () => setCombinationSymbols());

    const getFeatureClass = (feature: IFeature) => feature.interactive === false ? '' : 'feature-cursor';

    const initFeatures = async () => {
        const mainImage = locationFeatures.value?.querySelector('img');

        if (!locationImageOriginalWidth.has(locationId.value)) {
            locationImageOriginalWidth.set(locationId.value, mainImage.naturalWidth);
        }

        calculateFactor();
        await prepareFeatures();
    }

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

            // We need a timeout here to allow the DOM to update so we can get the updated coordinates for
            // the symbols from the area data attributes.
            setTimeout(() => {
                setCombinationSymbols();
            });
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
        const top = Math.round(y - Math.round(featureImage.height * scalingFactor.value) / 2);
        const left = Math.round(x - Math.round(featureImage.width * scalingFactor.value) / 2);
        featureContainer.style.top = top + 'px';
        featureContainer.style.left = left + 'px';
    }

    const setCombinationSymbols = () => {
        if (!isTouchDevice) {
            return;
        }

        const areas = Array.from(locationFeatures.value?.querySelectorAll('area'));
        const existingSymbols = Array.from(locationFeatures.value?.querySelectorAll('.combination-symbol'));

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
        onResized,
        onSpriteReady,
        getFeatureClass
    }
}