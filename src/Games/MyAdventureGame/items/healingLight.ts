import { IGame, Item } from '../types';
import { EquipmentType } from 'storyScript';
export function HealingLight() {
	return Item({
		name: 'Healing light',
		equipmentType: EquipmentType.Miscellaneous,
		interactive: false,
		cues: {
			twinkle: {
				animation: {
					sheet: 'candlelight_anim.png',
					height: 48,
					width: 48,
					steps: 6,
					speed: 1,
				}
			}
		}
	});
}