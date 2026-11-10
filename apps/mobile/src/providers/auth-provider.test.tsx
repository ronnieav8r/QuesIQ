import type { MobileTokenPair } from "@quesiq/interview-contracts";
import { beforeEach, expect, jest, test } from "@jest/globals";
import { act, render, waitFor } from "@testing-library/react-native";
import { useEffect } from "react";
import { Text } from "react-native";
import { AuthProvider, useAuth } from "./auth-provider";

const mockGetItemAsync = jest.fn<(key: string) => Promise<string | null>>();
const mockSetItemAsync = jest.fn<(key: string, value: string) => Promise<void>>();
const mockDeleteItemAsync = jest.fn<(key: string) => Promise<void>>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: (key: string) => mockGetItemAsync(key),
  setItemAsync: (key: string, value: string) => mockSetItemAsync(key, value),
  deleteItemAsync: (key: string) => mockDeleteItemAsync(key),
}));

function Probe({ onAuth }: { onAuth: (value: ReturnType<typeof useAuth>) => void }) {
  const auth = useAuth();
  useEffect(() => onAuth(auth), [auth, onAuth]);
  return <Text>{auth.ready ? auth.tokens?.user.id ?? "signed-out" : "opening"}</Text>;
}

function tokenPair(accessExpiresAt: string, refreshToken = "refresh-one"): MobileTokenPair {
  return {
    accessExpiresAt,
    accessToken: "access-one",
    refreshExpiresAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
    refreshToken,
    user: { id: "owner", name: "Test Owner" },
  };
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockGetItemAsync.mockReset();
  mockSetItemAsync.mockReset().mockResolvedValue(undefined);
  mockDeleteItemAsync.mockReset().mockResolvedValue(undefined);
  mockGetItemAsync.mockResolvedValue(JSON.stringify(tokenPair(new Date(Date.now() - 60_000).toISOString())));
});

test("offline startup retains saved sign-in and refreshes it when the API returns", async () => {
  let auth: ReturnType<typeof useAuth> | undefined;
  const onAuth = (value: ReturnType<typeof useAuth>) => { auth = value; };
  const refreshed = { ...tokenPair(new Date(Date.now() + 30 * 60_000).toISOString(), "refresh-two"), accessToken: "access-two" };
  const fetchMock = jest.spyOn(global, "fetch")
    .mockRejectedValueOnce(new TypeError("Network request failed"))
    .mockResolvedValueOnce(new Response(JSON.stringify(refreshed), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

  const screen = await render(<AuthProvider><Probe onAuth={onAuth} /></AuthProvider>);
  await waitFor(() => expect(screen.getByText("owner")).toBeTruthy());
  expect(mockDeleteItemAsync).not.toHaveBeenCalled();
  expect(auth?.tokens?.refreshToken).toBe("refresh-one");

  let result: { ok: boolean } | undefined;
  await act(async () => { result = await auth!.request<{ ok: boolean }>("/test"); });
  expect(result).toEqual({ ok: true });
  expect(auth?.tokens?.refreshToken).toBe("refresh-two");
  expect(mockSetItemAsync).toHaveBeenCalledWith(expect.any(String), JSON.stringify(refreshed));
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(fetchMock.mock.calls[2]?.[1]).toEqual(expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer access-two" }) }));
});

test("temporary refresh service failure keeps saved sign-in", async () => {
  let auth: ReturnType<typeof useAuth> | undefined;
  const onAuth = (value: ReturnType<typeof useAuth>) => { auth = value; };
  jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "refresh_unavailable", message: "Try again when connected.", retryable: true } }), { status: 503 }));
  const screen = await render(<AuthProvider><Probe onAuth={onAuth} /></AuthProvider>);
  await waitFor(() => expect(screen.getByText("owner")).toBeTruthy());
  expect(auth?.tokens?.refreshToken).toBe("refresh-one");
  expect(mockDeleteItemAsync).not.toHaveBeenCalled();
});

test("rejected refresh clears the saved sign-in", async () => {
  let auth: ReturnType<typeof useAuth> | undefined;
  const onAuth = (value: ReturnType<typeof useAuth>) => { auth = value; };
  jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "invalid_refresh_token", message: "Session expired. Sign in again.", retryable: false } }), { status: 401 }));
  const screen = await render(<AuthProvider><Probe onAuth={onAuth} /></AuthProvider>);
  await waitFor(() => expect(screen.getByText("signed-out")).toBeTruthy());
  expect(mockDeleteItemAsync).toHaveBeenCalledTimes(1);
  expect(auth?.tokens).toBeUndefined();
});
