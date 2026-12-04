import {onBeforeUnmount, onMounted, ref, Ref, watch} from "vue";
import {IFeature, Sprite, useStateStore} from 'storyScript';
import {storeToRefs} from "pinia";

export function useSpriteAnimation(viewPortRef: Ref<HTMLImageElement>, spriteRef: Ref<HTMLImageElement>, feature: IFeature, isVisualFeature: boolean) {
    let originalDimensions: [number, number] = null;
    const store = useStateStore();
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

    const preload = async (url: string): Promise<HTMLImageElement | null> => {
        const img = new Image();
        img.src = url;
        return img.decode().then(() => img).catch(() => null);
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
        const loaded = await preload(`resources/${src}`);

        if (id !== generation || !loaded || !spriteRef.value) {
            return;
        }

        viewPortRef.value.style.position = isVisualFeature ? 'absolute' : 'relative';
        const el = spriteRef.value;
        anim?.cancel();
        anim = null;
        el.src = loaded.src;
        await el.decode().catch(() => null);

        if (id !== generation) {
            return;
        }

        const factor = isVisualFeature ? scalingFactor.value : 1;
        
        if (!originalDimensions) {
            originalDimensions = [sprite?.width ?? el.clientWidth, sprite?.height ?? el.clientHeight];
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
            const columns = Math.round(loaded.width / width.value);
            const rows = Math.round(loaded.height / height.value);
            const steps = sprite.steps ?? columns * rows;

            const frames = Array.from({length: columns * rows}, (_, i) => ({
                objectPosition: `${-(i % columns) * width.value}px ${-Math.floor(i / columns) * height.value}px`
            }));

            el.style.objectFit = factor != 1 ? 'cover' : 'none';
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

    watch(() => [feature, feature?.currentCue], async () => {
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