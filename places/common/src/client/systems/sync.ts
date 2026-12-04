import { dataSyncKey } from "@common/shared";
import { client, type SyncPayload } from "@rbxts/charm-sync";
import { Players } from "@rbxts/services";
import * as Net from "../net";
import { playerData } from "../state";

export const order = 0;

// A place adds its own synced atoms with client.addSignals in its init;
// every init runs before this start asks the server for state.
export function init(): void {
	client.addSignals({ [dataSyncKey(Players.LocalPlayer.UserId)]: playerData });
	Net.Sync.On((payloads) => client.patch(payloads as Array<SyncPayload>));
}

export function start(): void {
	Net.SyncReady.Fire();
}
