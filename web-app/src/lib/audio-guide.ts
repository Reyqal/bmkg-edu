"use client";

let activeSessionId = 0;
let activeHtmlAudio: HTMLAudioElement | null = null;

function pickExpressiveIndonesianVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const idVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith("id")
  );
  if (idVoices.length === 0) return null;

  const score = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let s = 0;
    if (name.includes("gadis") || name.includes("natural")) s += 60;
    if (name.includes("online") || name.includes("neural")) s += 40;
    if (name.includes("google") && name.includes("indonesia")) s += 50;
    if (name.includes("ardi") || name.includes("damayanti")) s += 30;
    return s;
  };

  return [...idVoices].sort((a, b) => score(b) - score(a))[0];
}

function splitSentences(text: string): string[] {
  const matches = text.trim().match(/[^.!?]+[.!?]*/g) ?? [];
  return matches.map((s) => s.trim()).filter(Boolean);
}

export function stopEnergeticAudioGuide(): void {
  activeSessionId++;
  if (activeHtmlAudio) {
    activeHtmlAudio.pause();
    activeHtmlAudio.currentTime = 0;
    activeHtmlAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithWebSpeechFallback(
  sessionId: number,
  text: string,
  onFinished: () => void
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onFinished();
    return;
  }
  const synth = window.speechSynthesis;
  const sentences = splitSentences(text);
  if (sentences.length === 0) {
    onFinished();
    return;
  }

  const voice = pickExpressiveIndonesianVoice(synth.getVoices());
  const speakIndex = (idx: number) => {
    if (sessionId !== activeSessionId) return;
    if (idx >= sentences.length) {
      onFinished();
      return;
    }
    const sentence = sentences[idx];
    const isExclamation = sentence.endsWith("!");
    const isQuestion = sentence.endsWith("?");
    const utter = new SpeechSynthesisUtterance(sentence);
    utter.lang = "id-ID";
    if (voice) utter.voice = voice;
    utter.pitch = isExclamation || idx === 0 ? 1.18 : isQuestion ? 1.14 : 1.09;
    utter.rate = isExclamation || idx === 0 ? 1.08 : 1.04;
    utter.onend = () => {
      if (sessionId !== activeSessionId) return;
      window.setTimeout(() => speakIndex(idx + 1), isExclamation ? 130 : 90);
    };
    utter.onerror = () => {
      if (sessionId !== activeSessionId) return;
      onFinished();
    };
    synth.speak(utter);
  };
  speakIndex(0);
}

/**
 * Memutar audio guide suara neural Bahasa Indonesia yang natural & bersemangat
 * dari `/audio/<instrumentId>.mp3` (hanya saat tombol speaker diklik),
 * dengan fallback Web Speech API bila file MP3 tidak tersedia.
 */
export function speakEnergeticAudioGuide(
  instrumentId: string,
  text: string,
  onFinished: () => void
): void {
  if (typeof window === "undefined") {
    onFinished();
    return;
  }

  stopEnergeticAudioGuide();
  const sessionId = ++activeSessionId;

  const audio = new Audio(`/audio/${encodeURIComponent(instrumentId)}.mp3`);
  activeHtmlAudio = audio;

  audio.onended = () => {
    if (sessionId !== activeSessionId) return;
    activeHtmlAudio = null;
    onFinished();
  };

  audio.onerror = () => {
    if (sessionId !== activeSessionId) return;
    activeHtmlAudio = null;
    speakWithWebSpeechFallback(sessionId, text, onFinished);
  };

  void audio.play().catch(() => {
    if (sessionId !== activeSessionId) return;
    activeHtmlAudio = null;
    speakWithWebSpeechFallback(sessionId, text, onFinished);
  });
}
