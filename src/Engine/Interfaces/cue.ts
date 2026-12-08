import {ICueTarget} from "./cueTarget";
import {Sprite} from "./sprite";


export interface ICue {
    /**
     * The image to display when the cue is triggered. This should be a path to an image in the resources folder. Note
     * that when the cue has a duration, the image is displayed when the cue ends. This allows you to show a different
     * picture after a cue has played than when the cue started.
     */
    image?: string;

    /**
     * The sound file to play when the cue is triggered. This should be a path to a sound in the resources folder.
     */
    sound?: string;

    /**
     * The animation to play when the cue is triggered.
     */
    animation?: Sprite;

    /**
     * The amount of milliseconds to wait when the cue is triggered.
     */
    delay?: number;

    /**
     * If the cue has a target, specify the effect to show on the target.
     */
    target?: ICueTarget
}