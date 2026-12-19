import {IDataSynchronizer}from 'storyScript';
import {StateProperties} from "src/Engine/stateProperties";
import {getPlural, isDataRecord, propertyMatch} from "src/Engine/utilityFunctions";
import {InitEntityCollection} from "src/Engine/EntityCreatorFunctions";

export class DataSynchronizer implements IDataSynchronizer {
    constructor(private _pristineEntities: Record<string, Record<string, any>>) {
    }

    synchronizeEntityData = (
        entity: any,
        pristineEntity?: any,
        parentEntity?: any,
        pristineParentEntity?: any,
        parentProperty?: string
    ): void => {
        if (this.updateDataRecord(entity, pristineEntity)) {
            return;
        }

        if (this.updateArray(entity, pristineEntity, parentEntity, pristineParentEntity, parentProperty)) {
            return;
        }

        if (this.isEntity(entity)) {
            if (pristineEntity === undefined) {
                pristineEntity = this._pristineEntities[getPlural(entity.type)][entity.id];

                // When an enemy started out as a person, we need to get the person entity.
                if (!pristineEntity && entity.type === 'enemy') {
                    pristineEntity = this._pristineEntities.persons[entity.id];
                }
            }
        }

        // We don't have pristine entities for the 'world' and 'maps' properties of saved games.
        // Use the pristine collections for these. When location and map files are deleted from
        // the game, we need to remove them from the stored data as well.
        if (parentProperty === 'world') {
            pristineEntity = this._pristineEntities['locations'];
            this.deleteRemovedEntities(entity, pristineEntity);
        } else if (parentProperty === 'maps') {
            pristineEntity = this._pristineEntities['maps'];
            this.deleteRemovedEntities(entity, pristineEntity);
        }

        // Use the properties of both the entity and the pristine entity, but only
        // process them once.
        let propertyNames = [...new Set(
            ((pristineEntity && Object.keys(pristineEntity)) ?? [])
                .concat((entity && Object.keys(entity)) ?? []))];

        propertyNames.forEach(p => {
            let currentProperty = entity[p];

            // If there is no pristine entity, recurse down the object to find entities to synchronize.
            if (pristineEntity === undefined) {
                if (Array.isArray(currentProperty) || typeof currentProperty === 'object') {
                    this.synchronizeEntityData(currentProperty, undefined, entity, pristineEntity, p);
                }
                return;
            }

            let pristineProperty = pristineEntity[p];

            if (currentProperty === undefined) {
                if (Array.isArray(pristineProperty)) {
                    entity[p] = [];
                } else if (typeof pristineProperty === 'object' && pristineProperty !== null) {
                    entity[p] = {};
                } else {
                    // If there is no value for this property on the object yet, 
                    // it wasn't changed during runtime. Set it now.
                    entity[p] = pristineProperty;
                    return;
                }
            }

            currentProperty = entity[p];

            if (pristineProperty === undefined) {
                if (Array.isArray(currentProperty)) {
                    pristineProperty = [];
                } else if (typeof currentProperty === 'object') {
                    pristineProperty = {};
                }
            }

            if (Array.isArray(pristineProperty) || typeof pristineProperty === 'object') {
                this.synchronizeEntityData(currentProperty, pristineProperty, entity, pristineEntity, p);
            }

            // Either the property is the same on the entity and the pristine entity (a key value)
            // or the value was changed at runtime. Either way, do nothing.
        });
    }

    private updateDataRecord = (entity: any, pristineEntity: any): boolean => {
        if (!isDataRecord(pristineEntity?.[0]) && !isDataRecord(entity?.[0])) {
            return false;
        }

        pristineEntity.forEach((p: any[]) => {
            const match = entity.concat(entity.getDeleted()).find((e: any[]) => e[0] === p[0]);

            if (!match) {
                // If there is no match, it means the record was added during design-time.
                // Add it to the entity as well.
                entity.push(p);
            } else if (match[StateProperties.Deleted]) {
                return;
            } else if (typeof (p[1]) === 'function') {
                match[1] = p[1];
            } else {
                if (!match[1]) {
                    match.push(p?.[1] && Array.isArray(p[1]) ? [] : {});
                }

                this.synchronizeEntityData(match[1], p[1], entity, pristineEntity, '1');
            }
        });

        const newRecords = entity.filter((e: any[]) => !pristineEntity.find(p => p[0] === e[0]));
        const recordsToRemove = newRecords.filter((e: any[]) => !e[1]?.[StateProperties.Added]);
        recordsToRemove.forEach(r => entity.splice(entity.indexOf(r), 1));
        const recordsToKeep = newRecords.filter((e: any[]) => e[1]?.[StateProperties.Added]);
        recordsToKeep.forEach(r => {
            if (r[1].function) {
                r[1] = r[1].function;
                r[1][StateProperties.Added] = true;
            }
        })

        this.markEntriesAsDeleted(entity);
        return true;
    }

    private updateArray(
        entity: any[],
        pristineEntity: any[],
        parentEntity?: any,
        pristineParentEntity?: any,
        parentProperty?: string
    ): boolean {
        if (!Array.isArray(entity) || !Array.isArray(pristineEntity)) {
            return false;
        }

        if (entity.length == 0 && pristineEntity.length == 0) {
            // Empty arrays weren't included in the serialized data. Call InitEntityCollection
            // on them now to properly restore entities.
            InitEntityCollection(parentEntity, parentProperty);
            return true;
        }

        const existingItems = entity.filter(e => e[StateProperties.Added] && !pristineEntity.find(p => propertyMatch(e, p)));
        const matchedItems = pristineEntity.filter(e => entity.find(p => propertyMatch(e, p)));
        const itemsToAdd = pristineEntity.filter(e => !entity.concat(entity.getDeleted()).find(p => propertyMatch(e, p)));
        const finalItems = [];

        // matched and existing items need to be recursively checked. Added items aren't in the stored data yet, so they
        // can be added straight away. The order is very important! Matched items are in both and need to go first. Added 
        // items second, as these are now part of the design. Existing items have been added at runtime and should go last.
        matchedItems.forEach(e => {
            finalItems.push(this.updateArrayElement(e, entity, parentEntity, pristineParentEntity, parentProperty));
        });

        itemsToAdd.forEach(i => finalItems.push(i));

        existingItems.forEach(e => {
            finalItems.push(this.updateArrayElement(e, entity, parentEntity, pristineParentEntity, parentProperty));
        });

        entity.length = 0;

        finalItems.forEach(i => {
            entity.push(typeof i === 'object' ? {...i} : i);
        });

        this.markEntriesAsDeleted(entity);
        return true;
    }

    private updateArrayElement = (element: any, entity: any, parentEntity, pristineParentEntity, parentProperty) => {
        const currentValue = entity.filter(p => propertyMatch(element, p))[0];

        // In case of an entity with the 'added' flag, 'i' is a skeleton value. Set the pristine entity to 'undefined' 
        // so it will be looked up again later on.
        const pristineValue = element[StateProperties.Added] && this.isEntity(element) ? undefined : element;

        if (!currentValue[StateProperties.Deleted]) {
            this.synchronizeEntityData(currentValue, pristineValue, parentEntity, pristineParentEntity, parentProperty);
        }

        return currentValue;
    }

    private isEntity = (entity: any): boolean => {
        return entity?.type !== undefined && entity?.id !== undefined;
    }

    private markEntriesAsDeleted = (item: any[]) => {
        const itemsToDelete = item.filter(i => i[StateProperties.Deleted]);
        itemsToDelete.forEach(i => item.delete(i));
    }

    private deleteRemovedEntities = (entity: any, pristineEntity: any): void => {
        if (!pristineEntity) {
            return;
        }

        const entityKeys = Object.keys(entity);
        const pristineKeys = Object.keys(pristineEntity);

        entityKeys.forEach(k => {
            if (pristineKeys.indexOf(k) < 0) {
                delete entity[k];
            }
        });
    }
}