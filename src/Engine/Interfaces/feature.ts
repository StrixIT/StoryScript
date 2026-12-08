import {ICombinable} from './combinations/combinable';
import {Sprite} from "./sprite";
import {ICue} from "./cue";
import {ICueTarget} from "./cueTarget";

/**
 * A feature of a location, which can be anything the player can interact with using combinations.
 */
export interface IFeature extends ICombinable {
    /**
     * The description of the feature. Used when features are added to locations
     * at run-time.
     */
    description?: string;

    /**
     * The coordinates of this feature when using image maps for visual features.
     */
    coords?: string;

    /**
     * The shape of this feature when using image maps for visual features.
     */
    shape?: string;

    /**
     * The file path for the picture to show. When using image maps for visual features, the picture will
     * be shown on top of the image map for this feature. The path should be relative to the resources folder.
     * When there is no active cue with an image or an animation, this picture will be shown.
     */
    picture?: string;

    /**
     * @deprecated Use `cues` instead.
     * The animation settings for this feature. When using image maps for visual features, the animation will
     * be shown on top of the image map for this feature. Use either a picture OR an animation.
     */
    animation?: Sprite;

    /**
     * This flag controls whether the feature can be interacted with. When not set, it defaults to true. Only when
     * explicitly set to false can the feature not be interacted with. Non-interactive features can be used to for
     * example enrich the game in visual adventure games.
     */
    interactive?: boolean;

    /**
     * The cues that can be triggered to play for the feature.
     */
    cues?: Record<string, ICue>;

    /**
     * The cue currently playing, if any, tracked by StoryScript at runtime
     */
    currentCue?: ICue;

    /**
     * The current cue effect on the feature, if any, tracked by StoryScript at runtime.
     */
    currentEffect?: ICueTarget;
}