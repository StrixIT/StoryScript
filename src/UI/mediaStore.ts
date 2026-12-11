import {defineStore} from "pinia";
import {ref} from "vue";
import {Sprite} from 'storyScript'

/**
 * Creating a single-row sprite sheet and caching converted sheets and preloaded images was done with the help of
 * Claude Haiku 5.5.
 */
export const useMediaStore = defineStore('mediaState', () => {
    const stripCache = new Map<string, Promise<{ src: string, width: number }>>();
    const preloadCache = new Map<string, Promise<HTMLImageElement>>();

    const scalingFactor = ref(1);
    const scalingIteration = ref(0);

    const nextScalingIteration = () => {
        scalingIteration.value += 1;
    }
    
    const setScalingFactor = (factor: number) => {
        if (scalingFactor.value !== factor) {
            scalingFactor.value = factor;
            nextScalingIteration();
        } else if (scalingIteration.value === 0) {
            nextScalingIteration();
        }
    }

    const preloadImage = (url: string): Promise<HTMLImageElement> => {
        url = url.startsWith('resources/') ? url : `resources/${url}`;
        let promise = preloadCache.get(url);

        if (!promise) {
            const img = new Image();
            img.src = url;

            promise = img.decode().then(() => img).catch((err) => {
                preloadCache.delete(url);
                throw err;
            });

            preloadCache.set(url, promise);
        }
        return promise;
    }

    const getSingleRowSheet = async (img: HTMLImageElement, sprite: Sprite): Promise<{
        src: string,
        width: number
    }> => {
        const src = img.src.split('/resources/')[1];
        const dimensionArray = Array.isArray(sprite.dimensions);
        const columns = dimensionArray ? sprite.dimensions[0] : sprite.dimensions;
        const rows = dimensionArray ? sprite.dimensions[1] : sprite.dimensions;

        const key = `${src}|${columns}x${rows}`;
        let promise = stripCache.get(key);

        if (!promise) {
            promise = toSingleRowSheet(img, columns, rows, sprite.steps, sprite.stepStart).catch((err) => {
                stripCache.delete(key);
                throw err;
            });

            stripCache.set(key, promise);
        }

        return promise;
    }

    const toSingleRowSheet = async (img: HTMLImageElement, width: number, height: number, steps?: number, stepStart?: number): Promise<{
        src: string,
        width: number
    }> => {
        const totalWidth = img.naturalWidth;
        const totalHeight = img.naturalHeight;
        const columns = totalWidth / width;
        const rows = totalHeight / height;

        // Draw the source once so we can read pixels and copy cells from it
        const src = document.createElement('canvas');
        src.width = totalWidth;
        src.height = totalHeight;
        const sctx = src.getContext('2d', {willReadFrequently: true})!
        sctx.drawImage(img, 0, 0)

        // Collect only the cells that contain visible pixels, in reading order
        const cells: { sx: number; sy: number }[] = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < columns; c++) {
                if (r * columns + c < stepStart) {
                    continue;
                }

                const sx = c * width;
                const sy = r * height;
                const {data} = sctx.getImageData(sx, sy, width, height);

                for (let i = 3; i < data.length; i += 4) {
                    if (data[i] > 0) {
                        cells.push({sx, sy});
                        break;
                    }
                }

                if (steps && cells.length >= steps) {
                    break;
                }
            }

            if (steps && cells.length >= steps) {
                break;
            }
        }

        // Build the single-row strip
        const out = document.createElement('canvas');
        out.width = width * cells.length;
        out.height = height;
        const octx = out.getContext('2d')!;

        cells.forEach((cell, i) => {
            octx.drawImage(src, cell.sx, cell.sy, width, height, i * width, 0, width, height);
        })

        const blob = await new Promise<Blob>((resolve, reject) => {
            out.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
        })

        return {src: URL.createObjectURL(blob), width: out.width};
    }

    return {
        scalingFactor,
        scalingIteration,
        setScalingFactor,
        nextScalingIteration,
        preloadImage,
        getSingleRowSheet
    }
});