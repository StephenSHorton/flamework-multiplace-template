import { isLoaded, preflush } from "@common/server/systems/data";
import { addSync } from "@common/server/systems/sync";
import { PLACE_IDS } from "@common/shared";
import { GAME_SYNC_KEY, GameManager, gameAtom } from "@game/shared";
import { Players, TeleportService } from "@rbxts/services";

// Round timer: ticks once a second while players are here, then sends
// everyone back to the lobby. State reaches clients via charm-sync.

export const order = 30;

const ROUND_DURATION = 60;
let sinceTick = 0;
function returnToLobby(): void {
	const players = Players.GetPlayers().filter(isLoaded);
	if (players.size() > 0 && PLACE_IDS.LOBBY !== 0) {
		// Write the latest data to the Lapis document before the lobby server
		// steals the session lock.
		for (const player of players) preflush(player);

		const [ok, err] = pcall(() =>
			TeleportService.TeleportAsync(PLACE_IDS.LOBBY, players),
		);
		if (!ok) warn(`[round] return to lobby failed: ${tostring(err)}`);
	}
	// Teleported players leave on their own; anyone still here (skipped,
	// failed, or data not loaded yet) plays the next round.
	GameManager.updateState((state) => {
		state.timeRemaining = ROUND_DURATION;
		state.phase = "active";
	});
}

function tick(): void {
	let shouldReturn = false;

	GameManager.updateState((state) => {
		const players = Players.GetPlayers().size();
		state.players = players;

		if (state.phase === "returning") return;

		if (players === 0) {
			state.timeRemaining = ROUND_DURATION;
			return;
		}

		if (state.timeRemaining <= 1) {
			state.timeRemaining = 0;
			state.phase = "returning";
			shouldReturn = true;
			return;
		}

		state.timeRemaining -= 1;
	});

	if (shouldReturn) task.spawn(returnToLobby);
}

export function init(): void {
	if (PLACE_IDS.LOBBY === 0)
		warn(
			"[round] PLACE_IDS.LOBBY is 0, so return to lobby is skipped. Set it in places/common/src/shared/constants/places.ts.",
		);
	addSync(() => ({ [GAME_SYNC_KEY]: gameAtom }));
}

export function step(dt: number): void {
	sinceTick += dt;
	if (sinceTick < 1) return;
	sinceTick -= 1;
	tick();
}
