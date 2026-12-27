import acoustic_sleepy_strings from "@/assets/audio/acoustic_sleepy_strings.mp3.asset.json";
import ambient_starlight_float from "@/assets/audio/ambient_starlight_float.mp3.asset.json";
import bell_bowl from "@/assets/audio/bell_bowl.mp3.asset.json";
import bell_chime from "@/assets/audio/bell_chime.mp3.asset.json";
import bell_glass from "@/assets/audio/bell_glass.mp3.asset.json";
import bell_kalimba from "@/assets/audio/bell_kalimba.mp3.asset.json";
import bell_temple from "@/assets/audio/bell_temple.mp3.asset.json";
import chill_sunset_tape from "@/assets/audio/chill_sunset_tape.mp3.asset.json";
import dream_cloud_waltz from "@/assets/audio/dream_cloud_waltz.mp3.asset.json";
import jazz_bossa_bloom from "@/assets/audio/jazz_bossa_bloom.mp3.asset.json";
import jazz_sunday_sax from "@/assets/audio/jazz_sunday_sax.mp3.asset.json";
import jazz_velvet_swing from "@/assets/audio/jazz_velvet_swing.mp3.asset.json";
import lofi_cocoa_break from "@/assets/audio/lofi_cocoa_break.mp3.asset.json";
import lofi_moonlit_notes from "@/assets/audio/lofi_moonlit_notes.mp3.asset.json";
import lofi_petal_study from "@/assets/audio/lofi_petal_study.mp3.asset.json";
import nature_fireside from "@/assets/audio/nature_fireside.mp3.asset.json";
import nature_forest_morning from "@/assets/audio/nature_forest_morning.mp3.asset.json";
import nature_rainfall from "@/assets/audio/nature_rainfall.mp3.asset.json";
import piano_morning from "@/assets/audio/piano_morning.mp3.asset.json";
import synth_candy_circuit from "@/assets/audio/synth_candy_circuit.mp3.asset.json";

import { BELL_IDS, SOUND_IDS, type BellId, type SoundId } from "./model";

export type NoiseColour = "brown" | "pink" | "white";

export interface SoundInfo {
  id: SoundId;
  name: string;
  note: string;
  group: string;
  url?: string;
  noise?: NoiseColour;
}

export const SOUND_GROUPS = [
  "Lo-fi",
  "Jazz",
  "Piano & guitar",
  "Ambient & electronic",
  "Nature",
  "Steady noise",
] as const;

const sound = (
  id: SoundId,
  name: string,
  note: string,
  group: (typeof SOUND_GROUPS)[number],
  source: { url: string } | NoiseColour,
): SoundInfo =>
  typeof source === "string"
    ? { id, name, note, group, noise: source }
    : { id, name, note, group, url: source.url };

export const SOUNDS: SoundInfo[] = [
  sound("lofi_petal_study", "Petal Study", "Muted keys and a soft, dusty beat", "Lo-fi", lofi_petal_study),
  sound("lofi_moonlit_notes", "Moonlit Notes", "Electric piano and nylon guitar", "Lo-fi", lofi_moonlit_notes),
  sound("lofi_cocoa_break", "Cocoa Break", "Jazzy chords with a warm groove", "Lo-fi", lofi_cocoa_break),
  sound("jazz_velvet_swing", "Velvet Swing", "A relaxed café piano trio", "Jazz", jazz_velvet_swing),
  sound("jazz_bossa_bloom", "Bossa Bloom", "Sunny guitar and light percussion", "Jazz", jazz_bossa_bloom),
  sound("jazz_sunday_sax", "Sunday Sax", "Slow, smooth late-evening sax", "Jazz", jazz_sunday_sax),
  sound("piano_morning", "Morning Piano", "Tender solo felt piano", "Piano & guitar", piano_morning),
  sound("acoustic_sleepy_strings", "Sleepy Strings", "Quiet fingerpicked guitar", "Piano & guitar", acoustic_sleepy_strings),
  sound("dream_cloud_waltz", "Cloud Waltz", "Celesta and harp in a slow waltz", "Piano & guitar", dream_cloud_waltz),
  sound("ambient_starlight_float", "Starlight Float", "Weightless pads, no beat", "Ambient & electronic", ambient_starlight_float),
  sound("chill_sunset_tape", "Sunset Tape", "Hazy chords and a lazy backbeat", "Ambient & electronic", chill_sunset_tape),
  sound("synth_candy_circuit", "Candy Circuit", "Bright, upbeat and motivating", "Ambient & electronic", synth_candy_circuit),
  sound("nature_rainfall", "Rainfall", "Steady rain with a soft pad", "Nature", nature_rainfall),
  sound("nature_forest_morning", "Forest Morning", "Leaves, breeze and far-off birds", "Nature", nature_forest_morning),
  sound("nature_fireside", "Fireside", "A gently crackling fireplace", "Nature", nature_fireside),
  sound("noise_brown", "Brown noise", "Deep and rumbly, masks chatter", "Steady noise", "brown"),
  sound("noise_pink", "Pink noise", "Balanced, like steady rainfall", "Steady noise", "pink"),
  sound("noise_white", "White noise", "Bright and even, like a fan", "Steady noise", "white"),
];

export interface BellInfo {
  id: BellId;
  name: string;
  note: string;
  url: string;
}

export const BELLS: BellInfo[] = [
  { id: "bell_bowl", name: "Singing bowl", note: "Warm and long", url: bell_bowl.url },
  { id: "bell_chime", name: "Soft chime", note: "Three rising notes", url: bell_chime.url },
  { id: "bell_glass", name: "Glass bell", note: "Clear and bright", url: bell_glass.url },
  { id: "bell_kalimba", name: "Kalimba", note: "A playful little run", url: bell_kalimba.url },
  { id: "bell_temple", name: "Temple gong", note: "Deep and slow", url: bell_temple.url },
];

export const soundInfo = (id: SoundId): SoundInfo | undefined => SOUNDS.find((s) => s.id === id);
export const soundName = (id: SoundId): string =>
  id === "none" ? "Quiet focus" : (soundInfo(id)?.name ?? "Quiet focus");
export const bellInfo = (id: BellId): BellInfo => BELLS.find((b) => b.id === id) ?? BELLS[0]!;

// Keeps the catalogue honest: every id the model knows has an entry here.
export const CATALOG_COMPLETE =
  SOUND_IDS.every((id) => id === "none" || SOUNDS.some((s) => s.id === id)) &&
  BELL_IDS.every((id) => BELLS.some((b) => b.id === id));

export interface Companion {
  name: string;
  colour: string;
  filter: string;
}

export const COMPANIONS: Companion[] = [
  { name: "Rosie", colour: "blush pink", filter: "none" },
  { name: "Plum", colour: "soft mauve", filter: "hue-rotate(295deg) saturate(.45)" },
  { name: "Biscuit", colour: "warm beige", filter: "grayscale(1) sepia(.3) saturate(.7) brightness(.98)" },
  { name: "Pearl", colour: "pearl white", filter: "grayscale(1) brightness(1.08)" },
  { name: "Cocoa", colour: "soft taupe", filter: "grayscale(1) sepia(.3) saturate(.65) brightness(.78)" },
  { name: "Mist", colour: "silver grey", filter: "grayscale(1) brightness(.88)" },
  { name: "Lilac", colour: "pale lilac", filter: "hue-rotate(270deg) saturate(.3) brightness(1.03)" },
  { name: "Peach", colour: "soft peach", filter: "sepia(.22) saturate(.65) brightness(1.02)" },
  { name: "Bluebell", colour: "dusty blue", filter: "hue-rotate(145deg) saturate(.48) brightness(.96)" },
  { name: "Rosebud", colour: "deep rose", filter: "hue-rotate(330deg) saturate(1.15) brightness(.88)" },
  { name: "Midnight", colour: "deep violet", filter: "hue-rotate(250deg) saturate(.72) brightness(.63)" },
  { name: "Caramel", colour: "warm caramel", filter: "grayscale(.18) sepia(.62) saturate(1.05) brightness(.82)" },
  { name: "Cloud", colour: "cool blue-white", filter: "grayscale(.75) sepia(.08) hue-rotate(150deg) saturate(.38) brightness(1.08)" },
];
export const companion = (index: number): Companion => COMPANIONS[index] ?? COMPANIONS[0]!;

export const ACHIEVEMENTS = [
  { id: "first_hop", name: "First Hop", note: "Complete your first focus session." },
  { id: "cosy_morning", name: "Cosy Morning", note: "Finish a session before 09:00." },
  { id: "deep_burrow", name: "Deep Burrow", note: "Focus for 100 minutes in one day." },
  { id: "little_routine", name: "Little Routine", note: "Build a three-day focus streak." },
  { id: "quiet_companion", name: "Quiet Companion", note: "Complete a session in quiet mode." },
] as const;

export const BREAK_TIPS = [
  "Roll your shoulders slowly and let them soften.",
  "Look at something far away for twenty seconds.",
  "Take a few sips of water.",
  "Stand up and stretch your legs gently.",
  "Take five slow breaths before your next session.",
  "Rest your hands and unclench your jaw.",
  "Walk around for a minute if you can.",
];

export const ACCENTS = [
  { id: "rose", name: "Rose" },
  { id: "peach", name: "Peach" },
  { id: "honey", name: "Honey" },
  { id: "sage", name: "Sage" },
  { id: "mint", name: "Mint" },
  { id: "sky", name: "Sky" },
  { id: "periwinkle", name: "Periwinkle" },
  { id: "lavender", name: "Lavender" },
  { id: "plum", name: "Plum" },
  { id: "cocoa", name: "Cocoa" },
  { id: "paper", name: "Paper" },
  { id: "petal", name: "Petal" },
  { id: "lilac", name: "Lilac" },
  { id: "buttercream", name: "Buttercream" },
  { id: "cherry", name: "Cherry" },
  { id: "mauve", name: "Mauve" },
  { id: "midnight", name: "Midnight" },
  { id: "ocean", name: "Ocean" },
  { id: "iris", name: "Iris" },
] as const;
export type AccentId = (typeof ACCENTS)[number]["id"];
