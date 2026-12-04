import { LOBBY_SYNC_KEY, lobbyAtom } from "@lobby/shared";
import { client } from "@rbxts/charm-sync";

export const order = 10;

export function init(): void {
	client.addSignals({ [LOBBY_SYNC_KEY]: lobbyAtom });
}
