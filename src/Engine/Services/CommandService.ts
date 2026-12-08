import {
    getItemFromParty,
    IAction,
    IActor,
    IBarrier,
    IBarrierAction,
    ICombinationAction,
    ICombinationService,
    ICommandService,
    IConversationService,
    IDataService,
    IDestination,
    IFeature,
    IGame,
    IItem,
    ILocation,
    ILocationService,
    IPerson,
    ITradeService,
    ICueTarget
} from 'storyScript';

export class CommandService implements ICommandService {

    private _combinationActions: ICombinationAction[] = [];

    constructor(
        private _locationService: ILocationService,
        private _conversationService: IConversationService,
        private _tradeService: ITradeService,
        private _combinationService: ICombinationService,
        private _dataService: IDataService,
        private _game: IGame) {
        this._combinationActions = this._combinationService.combinationActions;
    }

    go = async (location: (() => ILocation) | string, saveProgress?: boolean): Promise<void> => {
        const travel = saveProgress !== false;

        await this._locationService.changeLocation(location, travel, this._game);

        if (travel) {
            this._dataService.saveGame(this._game);
        }
    }

    talk = async (person: () => IPerson): Promise<void> => {
        const partner = this._game.currentLocation.persons.get(person);

        if (!partner) {
            throw new Error(`No person ${person.name} present at location ${this._game.currentLocation.name}!`);
        }

        await this._conversationService.talk(partner);
    }

    answer = async (node: string, reply?: string): Promise<void> => {
        node ??= 'default';
        const selectedNode = this._game.person.conversation.nodes.find(n => n.node?.toLowerCase() === node);

        if (!selectedNode) {
            throw new Error(`No node ${node} exists on the conversation with person ${this._game.person.name}!`);
        }

        reply = reply?.toLowerCase();
        const selectedReply = selectedNode.replies.find(r => r.linkToNode?.toLowerCase() == reply || (r.defaultReply && !reply));

        if (!selectedReply) {
            throw new Error(`No reply ${reply} exists on conversation node ${node} of person ${this._game.person.name}!`);
        }

        await this._conversationService.answer(selectedNode, selectedReply);
    }

    selectCombination = (combination: string): void => {
        const selectedCombination = this.getCombination(combination);
        this._combinationService.setActiveCombination(selectedCombination);
    }

    setTool = async (feature: (() => IFeature) | string): Promise<void> => {
        const selectedTool = this.getFeature(feature);

        if (!selectedTool) {
            throw new Error(`No feature ${typeof feature === 'function' ? feature.name : feature} was found to set as tool!`);
        }

        await this._combinationService.tryCombination(selectedTool);
    }

    combine = async (combination: string, target: (() => IFeature) | string, tool?: (() => IFeature) | string): Promise<void> => {
        const selectedCombination = this.getCombination(combination);
        const selectedTarget = this.getFeature(target);

        if (!selectedTarget) {
            throw new Error(`No target feature ${typeof target === 'function' ? target.name : target} was found to try combination ${combination}!`);
        }

        const selectedTool = tool ? this.getFeature(tool) : null;

        if (tool && !selectedTool) {
            throw new Error(`No tool feature ${typeof tool === 'function' ? tool.name : tool} was found to try combination ${combination}!`);
        }

        this._game.combinations.activeCombination = {
            selectedCombinationAction: selectedCombination,
            selectedTool: selectedTool
        }

        await this._game.combinations.tryCombine(selectedTarget);
    }

    useAction = async (action: string | [string, IAction]): Promise<void> => {
        const selectedAction = typeof action === 'string' ? this._game.currentLocation.actions.get(action) : action;

        if (!selectedAction) {
            throw new Error(`Action ${action} is not present at location ${this._game.currentLocation.name}!`);
        }

        await this._locationService.executeAction(selectedAction);
        this._dataService.saveGame(this._game)
    }

    useBarrierAction = async (destination: string | IDestination, barrier: string | [string, IBarrier], action: string | [string, IBarrierAction]): Promise<void> => {
        const selectedDestination = typeof destination === 'string' ? this._game.currentLocation.destinations.get(destination) : destination;

        if (!selectedDestination) {
            throw new Error(`Destination ${destination} is not present at location ${this._game.currentLocation.name}!`);
        }

        const selectedBarrier = typeof barrier === 'string' ? selectedDestination.barriers.get(barrier) : barrier;

        if (!selectedBarrier) {
            throw new Error(`Barrier ${barrier} is not present on destination ${selectedDestination.name}!`);
        }

        const selectedAction = typeof action === 'string' ? selectedBarrier[1].actions.get(action) : action;

        if (!selectedAction) {
            throw new Error(`Action ${action} is not present at barrier ${selectedBarrier[0]}!`);
        }

        await selectedAction[1].execute(this._game, selectedBarrier, selectedDestination);
        selectedBarrier[1].actions.delete(selectedBarrier[1].actions.find(([k, _]) => k === action[0]));
        this._dataService.saveGame(this._game)
    }

    trade = (trade: string | (() => IPerson)): void => {
        const partner = this._game.currentLocation.trade.get(trade);

        if (!partner) {
            const tradeName = typeof trade === 'string' ? trade : trade.name;
            throw new Error(`No trade ${tradeName} present at location ${this._game.currentLocation.name}!`);
        }

        this._tradeService.trade(partner);
    }

    buy = async (item: (() => IItem)): Promise<void> => {
        const selectedItem = this._game.trade.buy.items.get(item);

        if (!selectedItem) {
            throw new Error(`Trader ${this._game.trade.name} does not have item ${item.name} for sale!`);
        }

        await this._tradeService.buy(selectedItem, this._game.trade);
    }

    sell = async (item: (() => IItem)): Promise<void> => {
        const selectedItem = this._game.trade.sell.items.get(item);

        if (!selectedItem) {
            throw new Error(`Item ${item.name} is not available or cannot be sold to ${this._game.trade.name}!`);
        }

        await this._tradeService.sell(selectedItem, this._game.trade);
    }

    delay = (duration: number): Promise<void> => {
        return new Promise<void>((resolve) => {
            setTimeout(() => {
                resolve();
            }, duration);
        });
    }

    cue = (
        type: string,
        effectSource: IActor | IItem,
        effectTarget?: IActor,
        additionalEffects?: Promise<void>[]): Promise<void[]> => {
        const loweredType = type.toLowerCase();
        const allPromises = additionalEffects ?? [];
        const cue = effectSource?.cues?.[type] ?? effectSource?.cues?.[loweredType];
        const currentPicture = effectSource.picture;

        if (!cue) {
            return;
        }

        if (cue.delay) {
            allPromises.push(this.delay(cue.delay));
        }

        if (cue.sound) {
            const soundPromise = new Promise<void>((resolve) => {
                this._game.sounds.playSound(cue.sound, () => {
                    resolve();
                });
            });

            allPromises.push(soundPromise);
        }

        if (cue.animation) {
            effectSource.currentCue = cue;
            let resolveFunc: (value: void | PromiseLike<void>) => void;

            const animationPromise = new Promise<void>((resolve) => {
                resolveFunc = resolve;
            });

            cue.animation.finishedCallBack = () => {
                effectSource.currentCue = null;
                resolveFunc();
            }

            allPromises.push(animationPromise);
        } else if (cue.image) {
            effectSource.picture = cue.image;
        }

        if (cue.target) {
            effectTarget.currentEffect = <ICueTarget>{};

            if (cue.target.image) {
                effectTarget.currentEffect.image = cue.target.image;
            } else if (cue.target.animation) {
                effectTarget.currentEffect.animation = cue.target.animation;
                let resolveFunc: (value: void | PromiseLike<void>) => void;

                const effectPromise = new Promise<void>((resolve) => {
                    resolveFunc = resolve;
                });

                effectTarget.currentEffect.animation.finishedCallBack = () => {
                    effectTarget.currentEffect = null;
                    resolveFunc();
                }

                allPromises.push(effectPromise);
            }
        }

        const promises = Promise.all(allPromises);

        promises.then(() => {
            effectSource.picture = cue.image ?? currentPicture;
        });
        
        return promises;
    }

    playMediaEffect = (
        type: string,
        effectSource: IActor | IItem,
        effectTarget?: IActor,
        additionalEffects?: Promise<void>[]): Promise<void[]> => {

        const loweredType = type.toLowerCase();
        const allPromises = additionalEffects ?? [];
        const event = effectSource?.mediaEvents?.[type] ?? effectSource?.mediaEvents?.[loweredType];

        if (!event) {
            return;
        }

        effectTarget ??= (effectSource as IActor).hitpoints ? effectSource as IActor : null;

        if (event.image) {
            (effectTarget as any).picture = event.image;
        }

        if (event.delay) {
            allPromises.push(this.delay(event.delay));
        }

        if (event.sound) {
            const soundPromise = new Promise<void>((resolve) => {
                this._game.sounds.playSound(event.sound, () => {
                    resolve();
                });
            });

            allPromises.push(soundPromise);
        }

        if (event.animation) {
            const target = effectTarget as any;
            target.displayAnimation = event.animation;
            let resolveFunc: (value: void | PromiseLike<void>) => void;

            const animationPromise = new Promise<void>((resolve) => {
                resolveFunc = resolve;
            });

            event.animation.finishedCallBack = () => {
                target.displayAnimation = null;
                resolveFunc();
            }

            allPromises.push(animationPromise);
        }

        return Promise.all(allPromises);
    }

    private getFeature(feature: (() => IFeature) | string) {
        if (typeof feature === 'string') {
            feature = feature.toLowerCase().replace(/\s/g, '');
        }

        let selectedFeature = this._game.currentLocation.features.get(feature);
        selectedFeature ??= this._game.currentLocation.persons.get(<any>feature);
        selectedFeature ??= this._game.currentLocation.enemies.get(<any>feature);
        selectedFeature ??= getItemFromParty(this._game.party, <any>feature);
        return selectedFeature;
    }

    private getCombination = (combination: string) => {
        const selectedCombination = this._combinationActions.find(c => c.text.toLowerCase() === combination.toLowerCase());

        if (!selectedCombination) {
            throw new Error(`Combination ${combination} is not defined!`);
        }

        return selectedCombination;
    }
}