import { isLoaded, preflush } from "@common/server/systems/data";
import { addSync } from "@common/server/systems/sync";
import { PLACE_IDS } from "@common/shared";
import { LOBBY_SYNC_KEY, LobbyManager, lobbyAtom } from "@lobby/shared";
import { Players, TeleportService } from "@rbxts/services";

// Lobby countdown: ticks once a second while players are here, then sends
// every loaded player to the game place. State reaches clients via charm-sync.

export const order = 30;

const LOBBY_COUNTDOWN = 15;
let sinceTick = 0;

function teleportPlayers(): void {
	// Only players whose data has loaded; the rest go next round.
	const players = Players.GetPlayers().filter(isLoaded);
	if (players.size() > 0 && PLACE_IDS.GAME !== 0) {
		// Write the latest data to the Lapis document before the game server
		// steals the session lock.
		for (const player of players) preflush(player);

		const [ok, err] = pcall(() =>
			TeleportService.TeleportAsync(PLACE_IDS.GAME, players),
		);
		if (!ok) warn(`[lobby] teleport failed: ${tostring(err)}`);
	}
	// Teleported players leave on their own; anyone still here (skipped,
	// failed, or data not loaded yet) starts the next countdown.
	LobbyManager.updateState((state) => {
		state.countdown = LOBBY_COUNTDOWN;
		state.phase = "waiting";
	});
}

function tick(): void {
	let shouldTeleport = false;

	LobbyManager.updateState((state) => {
		const players = Players.GetPlayers().size();
		state.players = players;

		// teleportPlayers resets the phase once its attempt is done.
		if (state.phase === "teleporting") return;

		if (players === 0) {
			state.countdown = LOBBY_COUNTDOWN;
			state.phase = "waiting";
			return;
		}

		if (state.countdown <= 1) {
			state.countdown = LOBBY_COUNTDOWN;
			state.phase = "teleporting";
			shouldTeleport = true;
			return;
		}

		state.countdown -= 1;
		state.phase = "countdown";
	});

	if (shouldTeleport) task.spawn(teleportPlayers);
}

export function init(): void {
	if (PLACE_IDS.GAME === 0)
		warn(
			"[lobby] PLACE_IDS.GAME is 0, so teleports are skipped. Set it in places/common/src/shared/constants/places.ts.",
		);
	addSync(() => ({ [LOBBY_SYNC_KEY]: lobbyAtom }));
}

export function step(dt: number): void {
	sinceTick += dt;
	if (sinceTick < 1) return;
	sinceTick -= 1;
	tick();
}
