import { randomUUID } from "expo-crypto";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { File } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { parseApiResponse } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { colors, radius, spacing } from "@/theme/tokens";

type Kind = "story" | "introduction";
const prompts: Record<Kind, string[]> = {
  story: ["What happened, and what was your responsibility?", "What did you personally do?", "What was the result, and what did you learn?"],
  introduction: ["What background should an interviewer know?", "What strength and example would you highlight?", "Why does this role interest you, and how would you close?"],
};
const MAX_BYTES = 4 * 1024 * 1024;
function removeFile(file?: File) { try { if (file?.exists) file.delete(); } catch { /* Cache cleanup is best effort. */ } }

export function StoryLabCapture({ kind, onAppend }: { kind: Kind; onAppend: (prompt: string, answer: string) => boolean }) {
  const { fetchWithAuth } = useAuth();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState("");
  const [phase, setPhase] = useState<"ready" | "recording" | "uploading">("ready");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const live = useRef(true);
  const appActive = useRef(true);
  const recording = useRef(false);
  const busy = useRef(false);
  const audio = useRef<{ file: File; requestId: string } | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const discard = useCallback(() => { removeFile(audio.current?.file); audio.current = undefined; if (live.current) setPending(false); }, []);
  const stopAndDiscard = useCallback(() => {
    request.current?.abort(); if (timer.current) clearTimeout(timer.current);
    if (recording.current) { recording.current = false; void recorder.stop().then(() => removeFile(recorder.uri ? new File(recorder.uri) : undefined)).catch(() => undefined); }
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    discard(); if (live.current) setPhase("ready");
  }, [discard, recorder]);
  useEffect(() => { live.current = true; return () => { live.current = false; stopAndDiscard(); }; }, [stopAndDiscard]);
  useEffect(() => {
    const listener = AppState.addEventListener("change", state => {
      if (state === "active") appActive.current = true;
      if (state === "background") appActive.current = false;
      if (state !== "active" && recording.current) stopAndDiscard();
    });
    return () => listener.remove();
  }, [stopAndDiscard]);
  const upload = async () => {
    const current = audio.current; if (!current || busy.current || !live.current) return;
    busy.current = true; setPhase("uploading"); setError("");
    const controller = new AbortController(); request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 60_000);
    try {
      const form = new FormData(); form.append("requestId", current.requestId); form.append("audio", current.file);
      const result = await fetchWithAuth("/api/mobile/v1/interview/story-lab/transcription", { method: "POST", body: form, signal: controller.signal }).then(parseApiResponse<{ transcript: string }>);
      if (!live.current || audio.current !== current) return;
      setAnswer(result.transcript.trim()); setUncertain(false); discard();
      if (!result.transcript.trim()) setError("No words were recognized. Record again or type your answer.");
    } catch (cause) {
      if (!live.current || !appActive.current) return;
      setUncertain(cause instanceof Error && /uncertain|pending/i.test(cause.message));
      setError(cause instanceof Error ? cause.message : "Transcription failed. Retry or type your answer.");
    } finally { clearTimeout(timeout); if (request.current === controller) request.current = undefined; busy.current = false; if (live.current) setPhase("ready"); }
  };
  const stop = async () => {
    if (!recording.current || busy.current) return;
    busy.current = true; recording.current = false; if (timer.current) clearTimeout(timer.current);
    try {
      await recorder.stop(); await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!live.current) { removeFile(recorder.uri ? new File(recorder.uri) : undefined); return; }
      const file = recorder.uri ? new File(recorder.uri) : undefined;
      if (!file?.exists || !file.size) { removeFile(file); throw new Error("No recording was saved. Try again or type."); }
      if (file.size > MAX_BYTES) { removeFile(file); throw new Error("Recording is too large. Try a shorter answer."); }
      discard(); audio.current = { file, requestId: randomUUID() }; setPending(true);
    } catch (cause) { if (live.current) setError(cause instanceof Error ? cause.message : "Recording could not be stopped."); }
    finally { busy.current = false; if (live.current) setPhase("ready"); }
    if (audio.current && live.current) await upload();
  };
  const start = async () => {
    if (busy.current || phase !== "ready") return;
    busy.current = true; setError(""); discard();
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!live.current) return;
      if (!permission.granted) throw new Error("Microphone permission is needed to record. You can type instead.");
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!live.current || !appActive.current) { await recorder.stop(); await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }); return; }
      recorder.record(); recording.current = true; setPhase("recording");
      timer.current = setTimeout(() => { void stop(); }, 90_000);
    } catch (cause) { void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined); if (live.current) setError(cause instanceof Error ? cause.message : "Recording could not start."); }
    finally { busy.current = false; }
  };
  const submit = () => {
    const value = answer.trim(); if (!value || phase !== "ready") return;
    if (!onAppend(prompts[kind][step], value)) return;
    discard(); setAnswer(""); setError(""); setStep(current => current + 1);
  };
  const retry = () => {
    if (!audio.current) return;
    if (!uncertain) { void upload(); return; }
    Alert.alert("Start a new transcription request?", "The previous request may have incurred usage.", [
      { text: "Cancel", style: "cancel" },
      { text: "New request", onPress: () => { if (audio.current) audio.current.requestId = randomUUID(); setUncertain(false); void upload(); } },
    ]);
  };
  return <View style={styles.box}>
    <Text style={styles.heading}>Spoken capture</Text>
    <Text style={styles.note}>Answer one prompt at a time. Review the words before adding them to your original notes. You can type instead.</Text>
    {step < prompts[kind].length ? <>
      <Text style={styles.prompt}>{prompts[kind][step]}</Text>
      {phase === "recording" ? <Button label="Done recording" onPress={() => void stop()} /> : <Button disabled={phase === "uploading"} label="Record this answer" onPress={() => void start()} variant="secondary" />}
      {phase === "recording" ? <Text style={styles.note}>Microphone on</Text> : <Text style={styles.note}>Microphone off</Text>}
      {phase === "uploading" ? <Text style={styles.note}>Transcribing recording…</Text> : null}
      {pending && phase === "ready" ? <Button label={uncertain ? "New transcription request" : "Retry same recording"} onPress={retry} variant="secondary" /> : null}
      <TextInput accessibilityLabel="Captured answer" editable={phase === "ready"} multiline maxLength={12000} onChangeText={setAnswer} placeholder="Record or type your answer" placeholderTextColor={colors.muted} style={styles.input} value={answer} />
      <Button disabled={phase !== "ready" || !answer.trim()} label="Add answer to notes" onPress={submit} />
      <Button disabled={phase !== "ready"} label="Skip this prompt" onPress={() => { discard(); setAnswer(""); setStep(current => current + 1); }} variant="secondary" />
    </> : <Text style={styles.note}>Capture complete. Review and edit the original notes below, then save or request a draft.</Text>}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  box: { borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, gap: spacing.sm, padding: spacing.md },
  error: { color: colors.danger }, heading: { color: colors.text, fontSize: 17, fontWeight: "800" },
  input: { backgroundColor: colors.backgroundRaised, borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, color: colors.text, minHeight: 88, padding: spacing.sm, textAlignVertical: "top" },
  note: { color: colors.muted, lineHeight: 19 }, prompt: { color: colors.text, fontSize: 16, fontWeight: "700" },
});
