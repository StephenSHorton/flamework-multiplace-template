import type { Data } from "@common/shared";
import { atom } from "@rbxts/charm";

/** This player's saved data, kept in step with the server by charm-sync. */
export const playerData = atom<Data | undefined>(undefined);
