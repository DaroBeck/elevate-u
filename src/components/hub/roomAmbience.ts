"use client";

import type { RoomPreferences } from "@/lib/studyRoom";

/** Original, local Web Audio ambience. No microphone, downloads or network. */
export async function createRoomAmbience(sound: RoomPreferences["sound"], volume: number) {
  const Audio = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Audio) throw new Error("Audio isn't available in this browser.");
  const context = new Audio();
  try {
    await context.resume();
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let brown = 0;
    for (let i=0; i<samples.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + .025 * white) / 1.025;
      samples[i] = sound === "rain" ? white * .48 + brown * 1.7 : brown * 3;
    }
    // Fade the seam, avoiding a sharp click at each loop boundary.
    const fade = Math.round(context.sampleRate * .02);
    for (let i=0; i<fade; i++) {
      const gain = i / fade;
      samples[i] *= gain; samples[samples.length - 1 - i] *= gain;
    }
    const source = context.createBufferSource();
    source.buffer=buffer; source.loop=true;
    const filter = context.createBiquadFilter();
    filter.type="lowpass";
    filter.frequency.value = sound === "rain" ? 2800 : sound === "noise" ? 400 : sound === "waves" ? 1050 : 1700;
    const motion = context.createGain();
    motion.gain.value = sound === "waves" ? .55 : sound === "breeze" ? .7 : .88;
    let oscillator: OscillatorNode | undefined;
    if (sound === "waves" || sound === "breeze") {
      oscillator=context.createOscillator();
      oscillator.frequency.value=sound === "waves" ? .14 : .21;
      const depth=context.createGain();depth.gain.value=sound === "waves" ? .34 : .17;
      oscillator.connect(depth).connect(motion.gain);
      oscillator.start();
    }
    const gain=context.createGain();
    source.connect(filter).connect(motion).connect(gain).connect(context.destination);
    gain.gain.value=Math.max(0,Math.min(1,volume/100))*.34;
    source.start();
    return {
      volume(next: number) { gain.gain.setTargetAtTime(Math.max(0,Math.min(1,next/100))*.34,context.currentTime,.06); },
      stop() {
        try {source.stop(); oscillator?.stop();} catch {/* already ended */}
        void context.close().catch(() => {});
      },
    };
  } catch (error) {void context.close().catch(() => {});throw error;}
}
