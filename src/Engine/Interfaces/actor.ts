import {IFeature} from "./feature";

export interface IActor extends IFeature {
    /**
     * The type of the actor, set at runtime by StoryScript.
     */
    type?: string;

    /**
     * The total health of the actor when in top condition.
     */
    hitpoints: number;

    /**
     * The current health of the actor, tracked by StoryScript at runtime.
     */
    currentHitpoints?: number;
} 