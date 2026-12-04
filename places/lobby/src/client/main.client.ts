import { BUILD_HASH, BUILD_TIME } from "@common/shared/constants/build";
import { load, systemsOf } from "@common/shared/loader";
import { Scheduler } from "@common/shared/scheduler";
import { RunService } from "@rbxts/services";

print(`[CLIENT] lobby build: ${BUILD_HASH} (${BUILD_TIME})`);

const scheduler = new Scheduler();
load(systemsOf(script), scheduler);
scheduler.run(RunService.RenderStepped);
