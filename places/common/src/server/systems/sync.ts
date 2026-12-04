import { DataManager, dataSyncKey } from "@common/shared";
import { server } from "@rbxts/charm-sync";
import * as Net from "../net";
import { onPlayerRemoving } from "./players";

export const order = 20;

/** The atoms (or selectors) one player gets, by charm-sync key. */
export type SyncSelect = (player: Player) => Record<string, () => unknown>;

const picks: SyncSelect[] = [];
const ready = new Set<Player>();

/**
 * Sync more state to every client, e.g. a place's own atom:
 * `addSync(() => ({ lobby: lobbyAtom }))`. The client registers the same key
 * with `client.addSignals`. Call from a module's init.
 */
export function addSync(pick: SyncSelect): void {
	picks.push(pick);
	for (const player of ready) server.addSignalsToClient(player, pick(player));
}

/**
 * Sends Charm state to clients as charm-sync patches over the Blink `Sync`
 * event. A client is added when it fires `SyncReady`; its first payload is
 * the full state, later ones only what changed.
 */
export function init(): void {
	addSync((player) => ({
		[dataSyncKey(player.UserId)]: DataManager.selectDataEntry(player.UserId),
	}));

	server.connect((player, payloads) => Net.Sync.Fire(player, payloads));

	Net.SyncReady.On((player) => {
		if (ready.has(player)) return;
		ready.add(player);
		for (const pick of picks) server.addSignalsToClient(player, pick(player));
	});

	onPlayerRemoving((player) => {
		ready.delete(player);
		server.removeClient(player);
	});
}
