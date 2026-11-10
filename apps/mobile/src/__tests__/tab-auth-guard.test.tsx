import { beforeEach, expect, jest, test } from "@jest/globals";
import { render } from "@testing-library/react-native";
import TabsLayout from "../app/(tabs)/_layout";

let mockAuth: { ready: boolean; tokens?: { user: { id: string } } } = { ready: false };
jest.mock("@/providers/auth-provider", () => ({ useAuth: () => mockAuth }));
jest.mock("@/components/ui/states", () => ({ LoadingState: () => {
  const { Text } = jest.requireActual<typeof import("react-native")>("react-native");
  return <Text>Opening QuesIQ Interview…</Text>;
} }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock("lucide-react-native", () => ({ BookOpen: () => null, Clock3: () => null, Home: () => null, Mic2: () => null, UserRound: () => null }));
jest.mock("expo-router", () => {
  const { Text, View } = jest.requireActual<typeof import("react-native")>("react-native");
  const Tabs = Object.assign(({ children }: { children: React.ReactNode }) => <View testID="authenticated-tabs">{children}</View>, { Screen: () => null });
  return { Tabs, Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text> };
});

beforeEach(() => { mockAuth = { ready: false }; });

test("waits for saved sign-in to load before choosing a route", async () => {
  const screen = await render(<TabsLayout />);
  expect(screen.getByText("Opening QuesIQ Interview…")).toBeTruthy();
  expect(screen.queryByTestId("authenticated-tabs")).toBeNull();
});

test("redirects to sign-in after definitive token loss", async () => {
  mockAuth = { ready: true };
  const screen = await render(<TabsLayout />);
  expect(screen.getByText("redirect:/sign-in")).toBeTruthy();
  expect(screen.queryByTestId("authenticated-tabs")).toBeNull();
});

test("renders tabs while a saved session is retained during an outage", async () => {
  mockAuth = { ready: true, tokens: { user: { id: "owner" } } };
  const screen = await render(<TabsLayout />);
  expect(screen.getByTestId("authenticated-tabs")).toBeTruthy();
});
