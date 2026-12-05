import {
    IAction,
    IActor,
    IBarrier,
    IBarrierAction,
    IDestination,
    IFeature,
    IItem,
    ILocation,
    IPerson
} from 'storyScript';

export interface ICommandService {
    /**
     * Go to the location specified. If you set the saveProgress flag to false, the game progress will NOT be saved.
     * @param location The location to travel to.
     * @param saveProgress Omit if you want to save the game progress, set to false if you don't want to save.
     */
    go: (location: (() => ILocation) | string, saveProgress?: boolean) => Promise<void>;

    /**
     * Talk to the specified person at the current location.
     * @param person The person to talk to
     */
    talk: (person: () => IPerson) => Promise<void>;

    /**
     * Answer to the specified node. If no reply is specified, the default reply will be used.
     * @param node
     * @param reply
     */
    answer: (node: string, reply?: string) => Promise<void>;

    /**
     * Set the specified combination as the active one.
     * @param combination The combination to set as the active one.
     */
    selectCombination: (combination: string) => void;

    /**
     * Set the specified feature as the currently active tool.
     * @param feature The feature to make the currently active tool.
     */
    setTool: (feature: (() => IFeature) | string) => Promise<void>;

    /**
     * Try the combination specified on the target, optionally using the tool.
     * @param combination The combination to try.
     * @param target The target to try the combination on.
     * @param tool The tool to use in the combination.
     */
    combine: (combination: string, target: (() => IFeature) | string, tool?: (() => IFeature) | string) => Promise<void>;

    /**
     * Use the action specified at the current location.
     * @param action The action to use
     */
    useAction: (action: string | [string, IAction]) => Promise<void>;

    /**
     * Use the barrier action specified on the barrier and destination at the current location.
     * @param destination The destination the barrier is on
     * @param barrier The barrier to use the action on
     * @param action The barrier action to use
     */
    useBarrierAction: (destination: string | IDestination, barrier: string | [string, IBarrier], action: string | [string, IBarrierAction]) => Promise<void>;

    /**
     * Trade with the specified person or object at the current location.
     * @param trade The person or object to trade with.
     */
    trade: (trade: string | (() => IPerson)) => void;

    /**
     * Buy the specified item from the current trader
     * @param item The item to buy
     */
    buy: (item: (() => IItem)) => Promise<void> | void;

    /**
     * Sell the specified item to the current trader
     * @param item The item to sell
     */
    sell: (item: (() => IItem)) => Promise<void> | void;

    /**
     * @deprecated Use `cue` instead.
     * Play a media effect
     * @param name The name of the effect to play.
     * @param effectSource The source of the effect.
     * @param effectTarget The target for the effect, if any.
     * @param additionalEffects Additional custom effects to include in this run.
     */
    playMediaEffect: (
        name: string,
        effectSource: IActor | IItem,
        effectTarget?: IActor,
        additionalEffects?: Promise<void>[]) => Promise<void[]> | void;

    /**
     * Trigger a cue
     * @param name The name of the cue.
     * @param effectSource The source of the cue.
     * @param effectTarget The target for the cue, if any.
     * @param additionalEffects Additional custom effects to include in this run.
     */
    cue: (
        name: string,
        effectSource: IActor | IItem,
        effectTarget?: IActor,
        additionalEffects?: Promise<void>[]) => Promise<void[]> | void;

    /**
     * Delay the execution of the next step in the game. This is useful to e.g. allow players to read messages in
     * the combat log before the next step in combat is resolved. This way, you can control the pace of the game.
     * @param duration The duration of the delay in milliseconds.
     */
    delay: (duration: number) => Promise<void>;
}