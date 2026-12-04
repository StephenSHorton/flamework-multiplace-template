import type { GameState } from "./types";

/** The line the game shows its players. */
export function gameStatus(state: GameState): string {
	if (state.phase === "returning") return "Returning to the lobby";
	return `Round time: ${state.timeRemaining}s`;
}
