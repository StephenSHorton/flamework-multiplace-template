import { GAME_SYNC_KEY, gameAtom } from "@game/shared";
import { client } from "@rbxts/charm-sync";

export const order = 10;

export function init(): void {
	client.addSignals({ [GAME_SYNC_KEY]: gameAtom });
}
