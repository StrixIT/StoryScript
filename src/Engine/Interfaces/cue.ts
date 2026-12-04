import {Sprite} from "src/Engine";

export interface ICue {
    /**
     * The image to display when the cue is triggered. This should be a path to an image in the resources folder.
     */
    image?: string;

    /**
     * The sound file to play when the cue is triggered. This should be a path to a sound in the resources folder.
     */
    sound?: string;

    /**
     * The animation to play when the event occurs.
     */
    animation?: Sprite;
}