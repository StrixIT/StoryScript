export interface Sprite {
    /**
     * The path to the animation's sprite sheet. It should be relative to the resources folder.
     */
    sheet: string;

    /**
     * The dimensions of a single frame. Use a single number if the frames are square, supply
     * both a width and height when they are not.
     */
    dimensions: number | [number, number]

    /**
     * The number of frames to display. If you omit this number, the number of steps will be equal to the
     * amount of non-empty frames in the sprite sheet.
     */
    steps?: number;

    /**
     * The number of frames to skip in the sheet before the first frame of the animation is found. Note
     * that this DOES include the number of empty frames present.
     */
    stepStart?: number;

    /**
     * The speed at which to display one iteration through all the animation steps, in seconds. When
     * omitted, a default of 1 second is used.
     */
    speed?: number;

    /**
     * The number of times the animation should be played. When omitted, the animation will continue playing until
     * stopped via code.
     */
    iterations?: number;

    /**
     * When specified, this function will be called when the animation has finished playing the number of specified
     * iterations or is stopped via code.
     */
    finishedCallBack?: () => void;
}