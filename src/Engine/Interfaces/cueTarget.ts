import {Sprite} from "./sprite";

export interface ICueTarget {
    /**
     * The name of the cue effect to show on the target.
     */
    name: string;
    
    /**
     * The image to display on top of the target when the cue is triggered.
     * This should be a path to an image in the resources folder.
     */
    image?: string;

    /**
     * The animation to play on top of the target when the event occurs.
     */
    animation?: Sprite;
}