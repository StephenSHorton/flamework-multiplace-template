import { describe, expect, it } from "@rbxts/jest-globals";
import { lobbyStatus } from "./status";

describe("lobbyStatus", () => {
	it("shows the countdown", () => {
		expect(lobbyStatus({ phase: "countdown", countdown: 7, players: 2 })).toBe(
			"Teleporting in 7s",
		);
	});

	it("says when it is waiting", () => {
		expect(lobbyStatus({ phase: "waiting", countdown: 15, players: 0 })).toBe(
			"Waiting for players",
		);
	});
});
