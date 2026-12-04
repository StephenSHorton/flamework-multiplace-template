import type { LobbyState } from "./types";

/** The line the lobby shows its players. */
export function lobbyStatus(state: LobbyState): string {
	if (state.phase === "waiting") return "Waiting for players";
	if (state.phase === "countdown") return `Teleporting in ${state.countdown}s`;
	return "Teleporting to the game";
}
