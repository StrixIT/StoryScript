import {onBeforeUnmount, onMounted, ref, Ref, watch} from "vue";
import {IFeature, Sprite} from 'storyScript';
import {storeToRefs} from "pinia";
import {useMediaStore} from "ui/mediaStore";

export function useSpriteAnimation(viewPortRef: Ref<HTMLImageElement>, spriteRef: Ref<HTMLImageElement>, feature: IFeature, isVisualFeature: boolean) {
    let originalDimensions: [number, number] = null;
    const store = useMediaStore();
    const {scalingFactor} = storeToRefs(store);

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    let anim: Animation | null = null;

    const width = ref(0);
    const height = ref(0);

    const getData = (feature: IFeature): string | Sprite => {
        if (!feature.currentCue) {
            if (feature.picture) {
                return feature.picture;
            }

            const cueKey = feature.cues ? Object.keys(feature.cues)?.[0] : null;
            feature.currentCue = cueKey ? feature.cues[cueKey] : null;
        }

        return feature.currentCue?.animation ?? feature.currentCue?.image;
    }

    const apply = async () => {
        if (!feature) {
            return;
        }

        const id = ++generation;
        const data = getData(feature);

        if (!data) {
            return;
        }

        const src = typeof data === 'string' ? data : data.sheet;
        const sprite = typeof data === 'string' ? null : data;
        const loaded = await store.preloadImage(src);

        const factor = isVisualFeature ? scalingFactor.value : 1;

        if (!originalDimensions) {
            originalDimensions = [sprite?.width ?? loaded.naturalWidth, sprite?.height ?? loaded.naturalHeight];
        }

        if (id !== generation || !spriteRef.value) {
            return;
        }

        // Todo: maybe set this from the VisualFeatures?
        viewPortRef.value.style.position = isVisualFeature ? 'absolute' : 'relative';
        const el = spriteRef.value;
        anim?.cancel();
        anim = null;
        el.src = sprite ? await store.getSingleRowSheet(loaded, sprite.width, sprite.height) : loaded.src;

        if (!sprite) {
            await el.decode().catch(() => null);
        }

        if (id !== generation) {
            return;
        }

        width.value = Math.round(originalDimensions[0] * factor);
        height.value = Math.round(originalDimensions[1] * factor);
        el.style.width = `${width.value}px`;
        el.style.height = `${height.value}px`;

        if (!sprite) {
            // Static image: fit inside the wrapper without changing its size
            el.style.objectFit = 'contain'
            el.style.transform = 'none'
        } else {
            loaded.width = Math.round(loaded.naturalWidth * factor);
            loaded.height = Math.round(loaded.naturalHeight * factor);
            const steps = sprite.steps ?? loaded.width / width.value;

            const frames = Array.from({length: steps}, (_, i) => ({
                objectPosition: `${-i * width.value}px 0px`
            }));

            el.style.objectFit = 'cover';
            el.style.imageRendering = 'pixelated';

            anim = el.animate(frames, {
                duration: (sprite.speed ??= 1) * 1000,
                iterations: sprite.iterations ?? Infinity,
                easing: `steps(${steps}, jump-none)`
            });

            anim.onfinish = () => {
                if (sprite.finishedCallBack) {
                    sprite.finishedCallBack();
                }
            };
        }

        el.style.visibility = 'visible';
    }

    watch(() => [feature, feature?.picture, feature?.currentCue], async () => {
        await apply();
    }, {immediate: true});

    if (isVisualFeature) {
        watch(scalingFactor, async () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(apply, 150);
        }, {immediate: true});
    }

    onMounted(apply);

    onBeforeUnmount(() => {
        generation++;
        anim?.cancel();
    });

    return {
        width,
        height
    }
}