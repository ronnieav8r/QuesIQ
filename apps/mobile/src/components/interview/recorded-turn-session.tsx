import type { ChainedCoachingTurn, CoachingChoiceIntent, CoachingExerciseState, SessionSetupSnapshot, VoiceSessionArtifact, VoiceTranscriptTurn } from "@quesiq/interview-contracts";
import { chainedCoachingTurnSchema, interviewExecutionConfigSchema } from "@quesiq/interview-contracts";
import { randomUUID } from "expo-crypto";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioRecorder } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { useKeepAwake } from "expo-keep-awake";
import { Captions, CaptionsOff, CircleStop, Mic, RotateCcw } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { SessionFrame } from "@/components/ui/session-frame";
import { MobileApiError, parseApiResponse } from "@/lib/api";
import { limitPauseMessage } from "@/lib/session-limits";
import { useAuth } from "@/providers/auth-provider";
import { colors, radius, spacing } from "@/theme/tokens";

type Phase = "opening" | "ready" | "recording" | "transcribing" | "choice" | "thinking" | "completed" | "error" | "ending";
type TurnPayload = { answerTranscript?: string; explicitChoiceIntent?: CoachingChoiceIntent; sessionId: string; turnIndex: number };
const MAX_RECORDING_BYTES = 4 * 1024 * 1024;

function event(type: string) { return { createdAt: new Date().toISOString(), id: randomUUID(), type }; }
function choiceText(intent: CoachingChoiceIntent) {
  return intent === "try_again" ? "Try again" : intent === "more_feedback" ? "More feedback" : intent === "ask_que" ? "Ask Que" : "Move on";
}
function safeDelete(file?: File) { try { if (file?.exists) file.delete(); } catch { /* The OS also purges cache files. */ } }
function responsePhase(result: ChainedCoachingTurn, rapidFire: boolean): Phase {
  if (result.done) return "completed";
  return !rapidFire && (result.state === "brief_feedback_choice" || result.state === "more_feedback") ? "choice" : "ready";
}

/** New server-pinned controlled sessions only. Older pinned sessions retain the live-transcription adapter. */
export function RecordedTurnSession({ onArtifactCheckpoint, onArtifactFinalized, recoveryWarning = false, sessionId, snapshot }: {
  onArtifactCheckpoint?: (artifact: VoiceSessionArtifact) => void;
  onArtifactFinalized: (artifact: VoiceSessionArtifact) => void;
  recoveryWarning?: boolean;
  sessionId: string;
  snapshot: SessionSetupSnapshot;
}) {
  useKeepAwake("quesiq-recorded-turn");
  const { fetchWithAuth } = useAuth();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const execution = interviewExecutionConfigSchema.safeParse(snapshot.executionConfig);
  const maxAnswerSeconds = execution.success ? execution.data.effective.maxAnswerSeconds : 90;
  const maxDurationSeconds = execution.success ? execution.data.effective.maxDurationSeconds : 900;
  const rapidFire = snapshot.modeKey === "rapid_fire" && snapshot.controlledModeVersion === 1;
  const firstImpression = snapshot.modeKey === "first_impression" && snapshot.controlledModeVersion === 1;

  const [phase, setPhase] = useState<Phase>("opening");
  const [elapsed, setElapsed] = useState(0);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [captions, setCaptions] = useState(false);
  const [response, setResponse] = useState<Pick<ChainedCoachingTurn, "feedback" | "question">>({});
  const [exerciseState, setExerciseState] = useState<CoachingExerciseState>();
  const [askingQue, setAskingQue] = useState(false);
  const [turns, setTurns] = useState<VoiceTranscriptTurn[]>([]);
  const [hasRecording, setHasRecording] = useState(false);
  const [hasPlayback, setHasPlayback] = useState(false);
  const [transcriptionUncertain, setTranscriptionUncertain] = useState(false);
  const [permissionPending, setPermissionPending] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<TurnPayload | undefined>(undefined);
  const [startedAt] = useState(() => new Date().toISOString());
  const [startedMs] = useState(() => Date.now());

  const phaseRef = useRef<Phase>("opening");
  const activeRef = useRef(true);
  const busyRef = useRef(false);
  const recordingRef = useRef(false);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const permissionPendingRef = useRef(false);
  const turnIndexRef = useRef(0);
  const openingStartedRef = useRef(false);
  const pendingChoiceRef = useRef<CoachingChoiceIntent | undefined>(undefined);
  const pendingAudioRef = useRef<{ file: File; requestId: string } | undefined>(undefined);
  const playbackRef = useRef<File | undefined>(undefined);
  const turnsRef = useRef<VoiceTranscriptTurn[]>([]);
  const eventsRef = useRef([event("recorded_turn.session.started")]);
  const pendingPayloadRef = useRef<TurnPayload | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const callbacks = useRef({ checkpoint: onArtifactCheckpoint, finalized: onArtifactFinalized });
  useEffect(() => { callbacks.current = { checkpoint: onArtifactCheckpoint, finalized: onArtifactFinalized }; }, [onArtifactCheckpoint, onArtifactFinalized]);
  const mountedRef = useRef(true);

  const changePhase = useCallback((next: Phase) => { phaseRef.current = next; if (mountedRef.current) setPhase(next); }, []);
  const addTurn = useCallback((role: "assistant" | "user", value?: string) => {
    const text = value?.trim(); if (!text) return;
    const next: VoiceTranscriptTurn = { createdAt: new Date().toISOString(), id: randomUUID(), role, speaker: role === "user" ? "You" : "Que", text };
    turnsRef.current = [...turnsRef.current, next];
    if (mountedRef.current) setTurns(turnsRef.current);
  }, []);
  const artifact = useCallback((reason: VoiceSessionArtifact["endReason"]): VoiceSessionArtifact => ({
    durationSeconds: Math.max(0, Math.round((Date.now() - startedMs) / 1000)), endedAt: new Date().toISOString(),
    endReason: reason, events: eventsRef.current.map(item => ({ ...item })), startedAt,
    transcript: turnsRef.current.map(item => ({ ...item })),
  }), [startedAt, startedMs]);
  const discardPendingAudio = useCallback(() => {
    safeDelete(pendingAudioRef.current?.file); pendingAudioRef.current = undefined;
    if (mountedRef.current) setHasRecording(false);
  }, []);
  const discardPlayback = useCallback(() => {
    safeDelete(playbackRef.current); playbackRef.current = undefined;
    if (mountedRef.current) setHasPlayback(false);
  }, []);
  const finish = useCallback((reason: VoiceSessionArtifact["endReason"] = "user_ended") => {
    if (!activeRef.current) return;
    activeRef.current = false; changePhase("ending");
    requestRef.current?.abort();
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (recordingRef.current) { recordingRef.current = false; void recorder.stop().then(() => safeDelete(recorder.uri ? new File(recorder.uri) : undefined)).catch(() => undefined); }
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    discardPendingAudio();
    player.pause(); discardPlayback();
    eventsRef.current.push(event(`recorded_turn.session.${reason}`));
    callbacks.current.finalized(artifact(reason));
  }, [artifact, changePhase, discardPendingAudio, discardPlayback, player, recorder]);

  const play = useCallback((result: ChainedCoachingTurn) => {
    discardPlayback();
    const base64 = result.questionAudioBase64 || result.feedbackAudioBase64;
    if (!base64 || !activeRef.current) return;
    try {
      const file = new File(Paths.cache, `quesiq-turn-${randomUUID()}.mp3`);
      file.create(); file.write(base64, { encoding: "base64" }); playbackRef.current = file;
      setHasPlayback(true); player.replace({ uri: file.uri }); player.play();
    } catch { discardPlayback(); eventsRef.current.push(event("recorded_turn.playback.failed")); }
  }, [discardPlayback, player]);

  const requestTurn = useCallback(async (payload: TurnPayload) => {
    if (!activeRef.current || busyRef.current) return;
    busyRef.current = true; pendingPayloadRef.current = payload; setPendingPayload(payload); changePhase("thinking"); setError("");
    const controller = new AbortController(); requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 90_000);
    try {
      const result = chainedCoachingTurnSchema.parse(await parseApiResponse<unknown>(await fetchWithAuth("/api/mobile/v1/interview/chained-coaching/turn", {
        body: JSON.stringify(payload), method: "POST", signal: controller.signal,
      })));
      if (!activeRef.current || controller.signal.aborted) return;
      pendingPayloadRef.current = undefined; setPendingPayload(undefined);
      setResponse({ feedback: result.feedback, question: result.question });
      setExerciseState(result.exerciseState);
      if (result.feedback) addTurn("assistant", result.feedback);
      if (result.question) addTurn("assistant", result.question);
      if (result.limit) { setError(limitPauseMessage(result.limit)); finish("connection_lost"); return; }
      changePhase(responsePhase(result, rapidFire));
      play(result);
    } catch (cause) {
      if (!activeRef.current) return;
      if (cause instanceof MobileApiError && cause.code === "interview_limit") { setError(limitPauseMessage(cause.limit)); finish("connection_lost"); return; }
      setError(cause instanceof Error ? cause.message : "The turn could not be completed. Retry the same turn.");
      changePhase("error");
    } finally { clearTimeout(timeout); if (requestRef.current === controller) requestRef.current = undefined; busyRef.current = false; }
  }, [addTurn, changePhase, fetchWithAuth, finish, play, rapidFire]);

  useEffect(() => {
    if (openingStartedRef.current) return;
    const timer = setTimeout(() => { if (!openingStartedRef.current) { openingStartedRef.current = true; void requestTurn({ sessionId, turnIndex: 0 }); } }, 0);
    return () => clearTimeout(timer);
  }, [requestTurn, sessionId]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!activeRef.current) return;
      setElapsed(Math.floor((Date.now() - startedMs) / 1000));
      callbacks.current.checkpoint?.(artifact("connection_lost"));
    }, 5000);
    return () => clearInterval(timer);
  }, [artifact, startedMs]);
  useEffect(() => {
    if (!maxDurationSeconds) return;
    const timer = setTimeout(() => finish("connection_lost"), maxDurationSeconds * 1000);
    return () => clearTimeout(timer);
  }, [finish, maxDurationSeconds]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active" && !(state === "inactive" && permissionPendingRef.current)) finish("connection_lost");
    });
    return () => sub.remove();
  }, [finish]);
  useEffect(() => {
    mountedRef.current = true; activeRef.current = true;
    return () => {
    mountedRef.current = false; activeRef.current = false; requestRef.current?.abort();
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (recordingRef.current) { recordingRef.current = false; void recorder.stop().then(() => safeDelete(recorder.uri ? new File(recorder.uri) : undefined)).catch(() => undefined); }
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    discardPendingAudio(); discardPlayback();
    // The hook owns player release; do not call player.pause() after unmount.
    };
  }, [discardPendingAudio, discardPlayback, recorder]);

  const startRecording = async () => {
    if (!activeRef.current || busyRef.current || phaseRef.current !== "ready") return;
    busyRef.current = true; setError(""); discardPendingAudio();
    try {
      permissionPendingRef.current = true; setPermissionPending(true);
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      permissionPendingRef.current = false; if (mountedRef.current) setPermissionPending(false);
      if (!activeRef.current) return;
      if (!permission.granted) throw new Error("Microphone permission is needed to record. You can type instead.");
      player.pause();
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!activeRef.current) { await recorder.stop(); return; }
      recorder.record(); recordingRef.current = true; changePhase("recording");
      recordingTimerRef.current = setTimeout(() => { void stopRecording(); }, maxAnswerSeconds * 1000);
      eventsRef.current.push(event("recorded_turn.recording.started"));
    } catch (cause) { void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined); setError(cause instanceof Error ? cause.message : "Recording could not start."); changePhase("ready"); }
    finally { permissionPendingRef.current = false; if (mountedRef.current) setPermissionPending(false); busyRef.current = false; }
  };

  const stopRecording = async () => {
    if (!activeRef.current || phaseRef.current !== "recording" || !recordingRef.current || busyRef.current) return;
    busyRef.current = true; recordingRef.current = false; changePhase("transcribing");
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    try {
      await recorder.stop(); await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!activeRef.current) { safeDelete(recorder.uri ? new File(recorder.uri) : undefined); return; }
      if (!recorder.uri) throw new Error("No recording was saved. Record your answer again or type it.");
      const file = new File(recorder.uri);
      if (!file.exists || !file.size) { safeDelete(file); throw new Error("No speech was recorded. Try again or type your answer."); }
      if (file.size > MAX_RECORDING_BYTES) { safeDelete(file); throw new Error("The recording is too large. Try a shorter answer."); }
      pendingAudioRef.current = { file, requestId: randomUUID() }; setHasRecording(true);
      eventsRef.current.push(event("recorded_turn.recording.stopped"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Recording could not be stopped."); changePhase("ready"); busyRef.current = false; return; }
    busyRef.current = false;
    await transcribeRecording();
  };

  const transcribeRecording = async () => {
    const pending = pendingAudioRef.current;
    if (!activeRef.current || !pending || busyRef.current) return;
    busyRef.current = true; changePhase("transcribing"); setError("");
    const controller = new AbortController(); requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 60_000);
    try {
      const form = new FormData(); form.append("sessionId", sessionId); form.append("requestId", pending.requestId); form.append("audio", pending.file);
      const result = await parseApiResponse<{ transcript: string }>(await fetchWithAuth("/api/mobile/v1/interview/recorded-turn/transcription", {
        body: form, method: "POST", signal: controller.signal,
      }));
      if (!activeRef.current || pendingAudioRef.current !== pending) return;
      setTranscriptionUncertain(false);
      discardPendingAudio(); setDraft(result.transcript.trim());
      if (!result.transcript.trim()) setError("No words were recognized. Record again or type your answer.");
      changePhase("ready");
    } catch (cause) {
      if (!activeRef.current) return;
      if (cause instanceof MobileApiError && cause.code === "interview_limit") { setError(limitPauseMessage(cause.limit)); finish("connection_lost"); return; }
      setTranscriptionUncertain(cause instanceof MobileApiError && cause.code === "transcription_uncertain");
      setError(cause instanceof Error ? cause.message : "Transcription failed. Retry the same recording or type your answer.");
      changePhase("ready");
    } finally { clearTimeout(timeout); if (requestRef.current === controller) requestRef.current = undefined; busyRef.current = false; }
  };

  const retryTranscription = () => {
    const pending = pendingAudioRef.current;
    if (!pending) return;
    if (!transcriptionUncertain) { void transcribeRecording(); return; }
    Alert.alert("Start a new transcription request?", "The previous request may have incurred usage. This starts a separate request for the same recording.", [
      { text: "Cancel", style: "cancel" },
      { text: "New request", onPress: () => { pending.requestId = randomUUID(); setTranscriptionUncertain(false); void transcribeRecording(); } },
    ]);
  };

  const sendDraft = () => {
    const answer = draft.trim();
    if (!activeRef.current || busyRef.current || phaseRef.current !== "ready" || !answer) return;
    discardPendingAudio(); setDraft(""); addTurn("user", answer);
    const choice = pendingChoiceRef.current; pendingChoiceRef.current = undefined; setAskingQue(false);
    const payload: TurnPayload = { answerTranscript: answer, ...(choice ? { explicitChoiceIntent: choice } : {}), sessionId, turnIndex: ++turnIndexRef.current };
    eventsRef.current.push(event("recorded_turn.answer.submitted"));
    void requestTurn(payload);
  };

  const choose = (intent: CoachingChoiceIntent) => {
    if (!activeRef.current || busyRef.current || phaseRef.current !== "choice") return;
    if (intent === "ask_que") { pendingChoiceRef.current = intent; setAskingQue(true); changePhase("ready"); return; }
    if (snapshot.controlledModeVersion !== 1) addTurn("user", choiceText(intent));
    eventsRef.current.push(event(`recorded_turn.choice.${intent}`));
    void requestTurn({ answerTranscript: choiceText(intent), explicitChoiceIntent: intent, sessionId, turnIndex: ++turnIndexRef.current });
  };

  const timer = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const status = phase === "opening" ? "Preparing your question" : phase === "recording" ? "Recording your answer" : phase === "transcribing" ? "Transcribing your answer" : phase === "thinking" ? "Preparing feedback" : phase === "choice" ? "Choose what happens next" : phase === "completed" ? "Practice complete" : phase === "ending" ? "Saving your session" : phase === "error" ? "Turn needs attention" : askingQue ? "Ask Que" : "Your turn";
  return <SessionFrame active={phase === "recording"} keyboardAvoiding status={status} timer={timer} footer={<View style={styles.footer}>
    {phase === "recording" ? <Button label="Done recording" onPress={() => void stopRecording()} /> : null}
    {phase === "ready" ? <Button icon={Mic} disabled={permissionPending} label="Record answer" onPress={() => void startRecording()} variant="secondary" /> : null}
    {phase === "ready" && hasRecording ? <Button icon={RotateCcw} label={transcriptionUncertain ? "New transcription request" : "Retry transcription"} onPress={retryTranscription} variant="secondary" /> : null}
    {phase === "ready" ? <Button disabled={!draft.trim()} label={askingQue ? "Send question" : "Send answer"} onPress={sendDraft} /> : null}
    {phase === "error" && pendingPayload ? <Button icon={RotateCcw} label="Retry same turn" onPress={() => void requestTurn(pendingPayload)} /> : null}
    {phase === "completed" ? <Button label="Save and review" onPress={() => finish("user_ended")} /> : null}
    <Button icon={CircleStop} label="End & save" onPress={() => finish("user_ended")} variant="danger" />
  </View>}>
    <Text style={styles.que}>QUE</Text>
    <Text style={styles.title}>{status}</Text>
    {recoveryWarning ? <Text style={styles.note}>Device backup is unavailable. Keep this session open until saving finishes.</Text> : null}
    <Text style={styles.note}>Que uses an AI-generated voice. A pending recording stays temporarily on this device for retry and is deleted when you send or end the session.</Text>
    {rapidFire && exerciseState?.phase === "awaiting_answer" ? <Text style={styles.note}>Rapid Fire · Question {exerciseState.primaryQuestionIndex} of {snapshot.rapidFireQuestionCount ?? snapshot.turnBasedQuestionCount ?? 1}</Text> : null}
    {response.feedback || response.question ? <View style={styles.card}>
      {response.feedback ? <Text style={styles.body}>{response.feedback}</Text> : null}
      {response.question ? <Text style={styles.question}>{response.question}</Text> : null}
      {hasPlayback ? <View style={styles.row}><Button label="Replay Que" onPress={() => { try { player.seekTo(0); player.play(); } catch { /* Text stays available. */ } }} variant="secondary" /><Button label="Stop audio" onPress={() => player.pause()} variant="secondary" /></View> : null}
    </View> : null}
    {phase === "choice" ? <View style={styles.choices}>{firstImpression ? <>
      {exerciseState?.phase === "awaiting_choice" && exerciseState.attemptIndex < 2 ? <Button label="Try again" onPress={() => choose("try_again")} /> : null}
      <Button label="Finish" onPress={() => choose("move_on")} variant="secondary" />
    </> : <>
      <Button label="Try again" onPress={() => choose("try_again")} />
      <Button label="More feedback" onPress={() => choose("more_feedback")} variant="secondary" />
      <Button label="Ask Que" onPress={() => choose("ask_que")} variant="secondary" />
      <Button label="Move on" onPress={() => choose("move_on")} variant="secondary" />
    </>}</View> : null}
    {phase === "ready" ? <View style={styles.card}>
      <Text style={styles.label}>{askingQue ? "Your question" : "Your answer"}</Text>
      <TextInput accessibilityLabel={askingQue ? "Your question" : "Your answer"} multiline onChangeText={setDraft} placeholder="Record or type, then review the text before sending" placeholderTextColor={colors.muted} style={styles.input} value={draft} />
      <Text style={styles.note}>Review the recognized words before Send. You can correct them or record again.</Text>
    </View> : null}
    {phase === "recording" ? <Text accessibilityLiveRegion="polite" style={styles.note}>Microphone on. Tap Done recording when you finish.</Text> : <Text accessibilityLiveRegion="polite" style={styles.note}>Microphone off</Text>}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {phase === "error" && pendingPayload?.answerTranscript ? <View style={styles.card}><Text style={styles.label}>Committed answer</Text><Text style={styles.body}>{pendingPayload.answerTranscript}</Text><Text style={styles.note}>Retry uses this same answer and turn number.</Text></View> : null}
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: captions }} onPress={() => setCaptions(value => !value)} style={styles.captionToggle}>
      {captions ? <Captions color={colors.cyan} size={18} /> : <CaptionsOff color={colors.muted} size={18} />}
      <Text style={styles.note}>{captions ? "Hide captions" : "Show captions"}</Text>
    </Pressable>
    {captions ? <View style={styles.card}>{turns.slice(-8).map(turn => <Text key={turn.id} style={styles.body}>{turn.speaker}: {turn.text}</Text>)}</View> : null}
  </SessionFrame>;
}

const styles = StyleSheet.create({
  body: { color: colors.textSoft, fontSize: 15, lineHeight: 22 }, card: { backgroundColor: colors.panel, borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, gap: spacing.sm, padding: spacing.md, width: "100%" },
  captionToggle: { alignItems: "center", flexDirection: "row", gap: spacing.sm, minHeight: 48 },
  choices: { gap: spacing.sm, width: "100%" }, error: { color: colors.danger, fontSize: 14 },
  footer: { gap: spacing.sm, width: "100%" }, input: { color: colors.text, fontSize: 16, minHeight: 110, textAlignVertical: "top" },
  label: { color: colors.text, fontSize: 15, fontWeight: "800" }, note: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  que: { color: colors.cyan, fontSize: 13, fontWeight: "900", letterSpacing: 3 },
  question: { color: colors.text, fontSize: 18, fontWeight: "800", lineHeight: 25 }, row: { gap: spacing.sm },
  title: { color: colors.text, fontSize: 21, fontWeight: "800", textAlign: "center" },
});
