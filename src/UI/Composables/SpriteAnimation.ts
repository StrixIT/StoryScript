import {onBeforeUnmount, onMounted, onUnmounted, ref, Ref, watch} from "vue";
import {IFeature, Sprite} from 'storyScript';
import {storeToRefs} from "pinia";
import {useMediaStore} from "ui/mediaStore";

export function useSpriteAnimation(
    spriteRef: Ref<HTMLImageElement>,
    effectRef: Ref<HTMLImageElement>,
    feature: IFeature,
    isVisualFeature: boolean,
    onReady: (iteration?: number) => void) {
    /**
     * This composable was build with the help of Claude Haiku 5.5. It was helpful in making a single <img /> element
     * work to display both a picture and an animation.
     */
    const store = useMediaStore();
    const {scalingFactor, scalingIteration} = storeToRefs(store);

    let spriteGeneration = 0;
    let effectGeneration = 0;
    let spriteAnim: Animation | null = null;
    let effectAnim: Animation | null = null;

    const width = ref(0);
    const height = ref(0);
    const privateScalingFactor = ref(1);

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

    const setSource = async (el: HTMLImageElement, sprite: Sprite, loaded: HTMLImageElement) => {
        let spriteWidth: number;

        if (sprite) {
            const { src, width } = await store.getSingleRowSheet(loaded, sprite);
            el.src = src;
            spriteWidth = width;
        } else {
            // When we're switching back to a picture, awaiting the decoding prevents the full sprite sheet 
            // from showing up just before the switch.
            el.src = loaded.src;
            await el.decode().catch(() => null);
        }

        return spriteWidth;
    }

    const setElement = (
        el: HTMLImageElement,
        sprite: Sprite,
        loaded: HTMLImageElement,
        sheetWidth?: number,
        setCallBack?: (width: number, height: number) => void,
        finishCallback?: () => void,
        isEffect?: boolean
    ) => {
        let spriteWidth: number, spriteHeight: number;
        let factor = isVisualFeature ? scalingFactor.value : privateScalingFactor.value;

        if (sprite?.dimensions) {
            const dimensionArray = Array.isArray(sprite.dimensions);
            spriteWidth = dimensionArray ? sprite.dimensions[0] : sprite.dimensions;
            spriteHeight = dimensionArray ? sprite.dimensions[1] : sprite.dimensions;
        }

        const naturalWidth = spriteWidth ?? loaded.naturalWidth;
        const naturalHeight = spriteHeight ?? loaded.naturalHeight;

        if (!isVisualFeature && !isEffect) {
            const container = el.closest('div.sprite-viewport')?.parentElement;
            const maxWidth = container.clientWidth;

            if (maxWidth === 0) {
                return;
            }

            factor = Math.min(1, maxWidth / naturalWidth);
            privateScalingFactor.value = factor;
        }

        const width = Math.round(naturalWidth * factor);
        const height = Math.round(naturalHeight * factor);

        if (!el.dataset.dimensions) {
            el.dataset.dimensions = `${naturalWidth},${naturalHeight}`;
        }

        setCallBack?.(width, height);

        el.style.width = `${width}px`;
        el.style.height = `${height}px`;

        if (!sprite) {
            el.style.objectFit = 'contain';
            el.style.transform = 'none';
        } else {
            const steps = sprite.steps ?? Math.round(sheetWidth * factor / width);
            loaded.width = Math.round(loaded.naturalWidth * factor);
            loaded.height = Math.round(loaded.naturalHeight * factor);

            const frames = Array.from({length: steps}, (_, i) => ({
                objectPosition: `${-i * width}px 0px`
            }));

            el.style.objectFit = 'cover';
            el.style.imageRendering = 'pixelated';

            spriteAnim = el.animate(frames, {
                duration: (sprite.speed ??= 1) * 1000,
                iterations: sprite.iterations ?? Infinity,
                easing: `steps(${steps}, jump-none)`
            });

            spriteAnim.onfinish = () => {
                finishCallback?.();

                if (sprite.finishedCallBack) {
                    sprite.finishedCallBack();
                }
            };
        }

        // Sprites that are used in visual features don't show themselves so their visibility can be controlled
        // by the visual features. This is used to hide sprites when resizing.
        if (!isVisualFeature) {
            el.style.visibility = 'visible';

            // Trigger the onReady for sprites that are not part of visual features, so we can use these for
            // other purposes too, such as setting the right amount of columns in combat.
            onReady?.();
        }
    }

    const apply = async () => {
        if (!feature) {
            return;
        }

        const id = ++spriteGeneration;
        const data = getData(feature);

        if (!data) {
            return;
        }

        const src = typeof data === 'string' ? data : data.sheet;
        const sprite = typeof data === 'string' ? null : data;
        const loaded = await store.preloadImage(src);

        if (id !== spriteGeneration || !spriteRef.value) {
            return;
        }

        spriteAnim?.cancel();
        spriteAnim = null;
        const el = spriteRef.value;
        const spriteWidth = await setSource(el, sprite, loaded);

        if (id !== spriteGeneration) {
            return;
        }

        setElement(el, sprite, loaded, spriteWidth, (w: number, h: number) => {
            width.value = w;
            height.value = h;
        });
    }

    const applyEffect = async () => {
        if (!feature.currentEffect) {
            if (effectRef.value) {
                effectRef.value.style.visibility = 'hidden';
            }

            return;
        }

        const id = ++effectGeneration;
        const sprite = feature.currentEffect?.animation;
        const src = feature.currentEffect?.animation?.sheet ?? feature.currentEffect?.image;

        if (!src) {
            return;
        }

        const loaded = await store.preloadImage(src);

        if (id !== effectGeneration || !effectRef.value) {
            return;
        }

        effectAnim?.cancel();
        effectAnim = null;
        const el = effectRef.value;
        const spriteWidth = await setSource(el, sprite, loaded);

        if (id !== effectGeneration) {
            return;
        }

        setElement(el, sprite, loaded, spriteWidth,
            (w, h) => {
                const offsetTop = height.value / 2 - h / 2;
                const offsetLeft = width.value / 2 - w / 2;
                el.style.top = `${offsetTop}px`;
                el.style.left = `${offsetLeft}px`;
            },
            () => {
                el.style.visibility = 'hidden';
            }, true);
    }

    watch(() => [feature, feature?.picture, feature?.currentCue], async () => {
        await apply();
    }, {immediate: true});

    watch(() => [feature?.currentEffect], async () => {
        await applyEffect();
    }, {immediate: true});

    if (isVisualFeature) {
        watch(scalingIteration, async (iteration) => {
            await apply();
            onReady?.(iteration);
        });
    }

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const resizeListener = async () => {
        if (isVisualFeature) {
            return;
        }

        // Reset the sprite width so the container elements can claim the space they have with the
        // new screen size before resizing the sprite.
        width.value = 0;
        height.value = 0;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(async () => {
            await Promise.all([apply(), applyEffect()]);
        }, 150);
    }

    onMounted(async () => {
        window.addEventListener('resize', resizeListener);
        await apply();
    });

    onBeforeUnmount(() => {
        spriteGeneration++;
        effectGeneration++;
        spriteAnim?.cancel();
    });

    onUnmounted(() => {
        window.removeEventListener('resize', resizeListener);
    });

    return {
        width,
        height
    }
}