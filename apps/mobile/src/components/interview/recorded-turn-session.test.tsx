import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { beforeEach, expect, jest, test } from "@jest/globals";
import { AudioModule, RecordingPresets } from "expo-audio";
import type { SessionSetupSnapshot, VoiceSessionArtifact } from "@quesiq/interview-contracts";

import { RecordedTurnSession } from "./recorded-turn-session";

const mockFetch = jest.fn<any>();
const mockRecorder = { uri: "file:///answer.m4a", prepareToRecordAsync: jest.fn(async () => undefined), record: jest.fn(), stop: jest.fn(async () => undefined) };
const mockPlayer = { pause: jest.fn(), play: jest.fn(), replace: jest.fn(), seekTo: jest.fn() };
const finalized = jest.fn<(artifact: VoiceSessionArtifact) => void>();

jest.mock("expo-crypto", () => ({ randomUUID: () => "01900000-0000-4000-8000-000000000002" }));
jest.mock("expo-audio", () => ({
  AudioModule: { requestRecordingPermissionsAsync: jest.fn(async () => ({ granted: true })) },
  RecordingPresets: { HIGH_QUALITY: {} }, setAudioModeAsync: jest.fn(async () => undefined),
  useAudioRecorder: () => mockRecorder, useAudioPlayer: () => mockPlayer,
}));
jest.mock("expo-file-system", () => ({ Paths: { cache: "file:///cache" }, File: class { exists = true; size = 100; uri = "file:///answer.m4a"; create = jest.fn(); write = jest.fn(); delete = jest.fn(); constructor(_path: unknown, _name?: string) {} } }));
jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));
jest.mock("lucide-react-native", () => new Proxy({}, { get: () => () => null }));
jest.mock("@/providers/auth-provider", () => ({ useAuth: () => ({ fetchWithAuth: mockFetch }) }));
jest.mock("@/components/ui/session-frame", () => { const { View } = require("react-native"); return { SessionFrame: ({ children, footer }: any) => <View>{children}{footer}</View> }; });
jest.mock("@/components/ui/button", () => { const { Pressable, Text } = require("react-native"); return { Button: ({ label, disabled, onPress }: any) => <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}><Text>{label}</Text></Pressable> }; });

const config = {
  schemaVersion: 1, surface: "native", revision: "a".repeat(64),
  configured: { modeKey: "coaching", enabled: true, engine: "turn_based", feedbackDepth: "coaching", maxAnswerSeconds: 60, maxDurationSeconds: 600, maxTurns: 6, textModel: "text", transcriptionModel: "transcription", ttsModel: "tts", ttsVoice: "voice" },
  effective: { modeKey: "coaching", enabled: true, engine: "turn_based", feedbackDepth: "coaching", maxAnswerSeconds: 60, maxDurationSeconds: 600, maxTurns: 6, textModel: "text", transcriptionModel: "transcription", ttsModel: "tts", ttsVoice: "voice" }, overrides: [], promptVersions: [],
} as unknown as SessionSetupSnapshot["executionConfig"];
const snapshot = { modeKey: "coaching", styleKey: "friendly", questionTypeKey: "behavioral", recordedTurnVersion: 1, executionConfig: config } as SessionSetupSnapshot;
const pipeline = { completedAt: "2026-11-26T00:00:00Z", responseAndSpeechMs: 100, textModel: "text", transcriptionModel: "transcription", ttsModel: "tts", ttsVoice: "voice" };
const validation = { corrected: false, issues: [], passed: true };
const result = (value: unknown) => new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json" } });
beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockImplementation(async (path: string, init?: RequestInit) => path.endsWith("/transcription")
    ? result({ transcript: "Recognized answer" })
    : result(JSON.parse(String(init?.body)).turnIndex === 0
      ? { done: false, question: "Tell me about your work.", state: "awaiting_answer", pipeline, validation }
      : { done: false, feedback: "Clear answer.", state: "brief_feedback_choice", pipeline, validation }));
});

test("typed answer advances once after explicit Send and preserves deliberate Coaching choices", async () => {
  const screen = await render(<RecordedTurnSession sessionId="01900000-0000-4000-8000-000000000001" snapshot={snapshot} onArtifactFinalized={finalized} />);
  await waitFor(() => expect(screen.getByText("Tell me about your work.")).toBeTruthy());
  await act(async () => { fireEvent.changeText(screen.getByLabelText("Your answer"), "I led a fictional project."); });
  await act(async () => { fireEvent.press(screen.getByRole("button", { name: "Send answer" })); });
  await waitFor(() => expect(screen.getByText("Clear answer.")).toBeTruthy());
  expect(screen.getByRole("button", { name: "More feedback" })).toBeTruthy();
  const calls = mockFetch.mock.calls.filter(([path]) => String(path).endsWith("/turn"));
  expect(calls).toHaveLength(2);
  expect(JSON.parse(String((calls[1][1] as RequestInit).body))).toEqual(expect.objectContaining({ answerTranscript: "I led a fictional project.", turnIndex: 1 }));
  expect(mockFetch.mock.calls.some(([path]) => String(path).endsWith("/transcription"))).toBe(false);
});

test("record Done uploads a bounded file and requires transcript review before Send", async () => {
  expect(RecordingPresets.HIGH_QUALITY).toBeTruthy();
  const screen = await render(<RecordedTurnSession sessionId="01900000-0000-4000-8000-000000000001" snapshot={snapshot} onArtifactFinalized={finalized} />);
  await waitFor(() => expect(screen.getByText("Tell me about your work.")).toBeTruthy());
  await act(async () => { fireEvent.press(screen.getByRole("button", { name: "Record answer" })); });
  expect(screen.getByRole("button", { name: "Done recording" })).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getByRole("button", { name: "Done recording" })); });
  await waitFor(() => expect(screen.getByLabelText("Your answer").props.value).toBe("Recognized answer"));
  expect(mockFetch.mock.calls.filter(([path]) => String(path).endsWith("/turn"))).toHaveLength(1);
  await act(async () => { fireEvent.changeText(screen.getByLabelText("Your answer"), "Corrected answer"); fireEvent.press(screen.getByRole("button", { name: "Send answer" })); });
  await waitFor(() => expect(mockFetch.mock.calls.filter(([path]) => String(path).endsWith("/turn"))).toHaveLength(2));
});

test("denied microphone permission leaves typed answer available", async () => {
  jest.mocked(AudioModule.requestRecordingPermissionsAsync).mockResolvedValueOnce({ granted: false } as Awaited<ReturnType<typeof AudioModule.requestRecordingPermissionsAsync>>);
  const screen = await render(<RecordedTurnSession sessionId="01900000-0000-4000-8000-000000000001" snapshot={snapshot} onArtifactFinalized={finalized} />);
  await waitFor(() => expect(screen.getByText("Tell me about your work.")).toBeTruthy());
  await act(async () => { fireEvent.press(screen.getByRole("button", { name: "Record answer" })); });
  expect(screen.getByRole("alert").props.children).toContain("Microphone permission");
  expect(screen.getByLabelText("Your answer")).toBeTruthy();
  expect(mockFetch.mock.calls.filter(([path]) => String(path).endsWith("/transcription"))).toHaveLength(0);
});
