/* Browser-only sound engine: looping tracks with crossfades, steady noise and ending bells. */
import { bellInfo, soundInfo, type NoiseColour } from "./catalog";
import type { BellId, SoundId } from "./model";

const LOOP_CROSSFADE = 4;

interface Voice {
  stop(fade: number): void;
}

function makeNoiseBuffer(ctx: AudioContext, colour: NoiseColour): AudioBuffer {
  const seconds = 12;
  const blend = Math.floor(ctx.sampleRate * 1.5);
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const raw = new Float32Array(length + blend);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < raw.length; i++) {
      const white = Math.random() * 2 - 1;
      if (colour === "white") raw[i] = white * 0.22;
      else if (colour === "pink") {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
        b6 = white * 0.115926;
      } else {
        last = (last + 0.02 * white) / 1.02;
        raw[i] = last * 2.6;
      }
    }
    // Blend the tail into the head so the loop point cannot be heard.
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const sample = raw[i] ?? 0;
      if (i < blend) {
        const mix = i / blend;
        data[i] = sample * Math.sqrt(mix) + (raw[length + i] ?? 0) * Math.sqrt(1 - mix);
      } else data[i] = sample;
    }
  }
  return buffer;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voice: Voice | null = null;
  private playing: SoundId = "none";
  private desired: SoundId = "none";
  private previewId: SoundId | null = null;
  private previewTimer: ReturnType<typeof setTimeout> | null = null;
  private volume = 0.5;
  private noise = new Map<NoiseColour, AudioBuffer>();
  blocked = false;
  onChange: () => void = () => {};

  get previewing(): SoundId | null {
    return this.previewId;
  }

  private context(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume * this.volume;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  private setBlocked(blocked: boolean): void {
    if (this.blocked === blocked) return;
    this.blocked = blocked;
    this.onChange();
  }

  /** Call from a tap or key press so the browser allows sound. */
  async unlock(): Promise<void> {
    const ctx = this.context();
    if (!ctx) return;
    try {
      if (ctx.state !== "running") await ctx.resume();
      this.setBlocked(false);
    } catch {
      this.setBlocked(true);
    }
    this.sync(0.6);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(volume * volume, this.ctx.currentTime, 0.05);
    }
  }

  /** The sound the timer wants right now; "none" for silence. */
  setDesired(id: SoundId, fade: number): void {
    this.desired = id;
    this.sync(fade);
  }

  preview(id: SoundId, seconds = 10): void {
    if (this.previewTimer) clearTimeout(this.previewTimer);
    if (this.previewId === id || id === "none") {
      this.previewId = null;
    } else {
      this.previewId = id;
      this.previewTimer = setTimeout(() => {
        this.previewId = null;
        this.sync(1);
        this.onChange();
      }, seconds * 1000);
    }
    void this.unlock();
    this.onChange();
  }

  stopPreview(): void {
    if (!this.previewId) return;
    if (this.previewTimer) clearTimeout(this.previewTimer);
    this.previewId = null;
    this.sync(0.6);
    this.onChange();
  }

  private sync(fade: number): void {
    const target = this.previewId ?? this.desired;
    if (target === this.playing) return;
    this.voice?.stop(fade);
    this.voice = null;
    this.playing = target;
    if (target === "none") return;
    const ctx = this.context();
    const info = soundInfo(target);
    if (!ctx || !this.master || !info) return;
    if (ctx.state !== "running") {
      this.playing = "none";
      void ctx.resume().then(
        () => {
          if (ctx.state === "running") {
            this.setBlocked(false);
            this.sync(fade);
          } else this.setBlocked(true);
        },
        () => this.setBlocked(true),
      );
      // Browsers that will not resume leave the promise pending, so flag it now.
      setTimeout(() => {
        if (ctx.state !== "running" && (this.previewId ?? this.desired) !== "none") this.setBlocked(true);
      }, 400);
      return;
    }
    this.voice = info.noise
      ? this.noiseVoice(ctx, this.master, info.noise, fade)
      : this.trackVoice(ctx, this.master, info.url ?? "", fade);
  }

  private noiseVoice(ctx: AudioContext, out: GainNode, colour: NoiseColour, fade: number): Voice {
    let buffer = this.noise.get(colour);
    if (!buffer) {
      buffer = makeNoiseBuffer(ctx, colour);
      this.noise.set(colour, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + Math.max(0.05, fade));
    source.connect(gain).connect(out);
    source.start();
    return {
      stop: (seconds) => {
        const end = ctx.currentTime + Math.max(0.05, seconds);
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, end);
        source.stop(end + 0.05);
      },
    };
  }

  private trackVoice(ctx: AudioContext, out: GainNode, url: string, fade: number): Voice {
    interface Deck {
      el: HTMLAudioElement;
      gain: GainNode;
    }
    let stopped = false;
    let fading = false;
    const decks: Deck[] = [];

    const release = (deck: Deck, seconds: number) => {
      const end = ctx.currentTime + Math.max(0.05, seconds);
      deck.gain.gain.cancelScheduledValues(ctx.currentTime);
      deck.gain.gain.setValueAtTime(deck.gain.gain.value, ctx.currentTime);
      deck.gain.gain.linearRampToValueAtTime(0, end);
      setTimeout(() => {
        deck.el.pause();
        deck.el.removeAttribute("src");
        deck.el.load();
        deck.gain.disconnect();
      }, (Math.max(0.05, seconds) + 0.1) * 1000);
    };

    const launch = (fadeIn: number): Deck => {
      const el = new Audio(url);
      el.preload = "auto";
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + Math.max(0.05, fadeIn));
      ctx.createMediaElementSource(el).connect(gain).connect(out);
      const deck: Deck = { el, gain };
      decks.push(deck);
      el.addEventListener("ended", () => {
        if (stopped || decks[decks.length - 1] !== deck) return;
        launch(0.05);
      });
      el.play().catch(() => {
        if (!stopped) this.setBlocked(true);
      });
      return deck;
    };

    launch(fade);
    const watch = setInterval(() => {
      const deck = decks[decks.length - 1];
      if (!deck || stopped || fading) return;
      const { duration, currentTime } = deck.el;
      if (!Number.isFinite(duration) || duration < LOOP_CROSSFADE * 3) return;
      if (currentTime >= duration - LOOP_CROSSFADE - 0.3) {
        fading = true;
        release(deck, LOOP_CROSSFADE);
        launch(LOOP_CROSSFADE);
        setTimeout(() => (fading = false), LOOP_CROSSFADE * 1000);
      }
    }, 500);

    return {
      stop: (seconds) => {
        stopped = true;
        clearInterval(watch);
        decks.forEach((deck) => release(deck, seconds));
      },
    };
  }

  playBell(id: BellId, volume: number): void {
    const el = new Audio(bellInfo(id).url);
    el.volume = Math.max(0, Math.min(1, volume));
    el.play().catch(() => {});
  }
}

export const audio = new AudioEngine();
