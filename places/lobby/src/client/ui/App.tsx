import { playerData } from "@common/client/state";
import { Coins } from "@common/client/ui/Coins";
import { lobbyAtom, lobbyStatus } from "@lobby/shared";
// biome-ignore lint/correctness/noUnusedImports: JSX factory
import Vide from "@rbxts/vide";
import { useAtom } from "@rbxts/vide-charm";

export function App() {
	const data = useAtom(playerData);
	const lobby = useAtom(lobbyAtom);
	return (
		<screengui Name="App" ResetOnSpawn={false} IgnoreGuiInset={true}>
			<Coins coins={() => data()?.profile.coins ?? 0} />
			<textlabel
				Name="Status"
				AnchorPoint={new Vector2(0.5, 0)}
				Position={new UDim2(0.5, 0, 0, 20)}
				Size={new UDim2(0, 320, 0, 32)}
				BackgroundTransparency={1}
				Text={() => lobbyStatus(lobby())}
				TextColor3={Color3.fromRGB(255, 255, 255)}
				TextSize={22}
				Font={Enum.Font.GothamBold}
			/>
		</screengui>
	);
}
