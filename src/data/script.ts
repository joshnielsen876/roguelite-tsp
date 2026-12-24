/**
 * The shapes that every piece of dialogue uses.
 *
 * A spoken line is `'who:face words'`, where face is 0 (usual), 1 (glad) or 2 (troubled). The player speaks as `'me: words'`.
 * Narration is a line in parentheses. `{name}` becomes the first name of whoever the player is playing.
 * A `pick` lets the player choose what to say. The label is what the player says aloud, and `then` plays afterwards.
 */
export type Line = string | { pick: { say: string; then: Line[] }[] };

/** The light outside. A visit on a route takes the hour of the walk unless the scene sets its own. */
export type Time = 'morning' | 'day' | 'dusk' | 'night';

export interface Gift { lev?: number; money?: number; standing?: number; favor?: string; drift?: number; tune?: boolean; text?: string }

/** One visit. A scene with `needs` waits until that flag is set. `flag` is set when the scene has played. */
export interface Scene { lines: Line[]; gift?: Gift; needs?: string; flag?: string; time?: Time }
export interface Regular {
  id: string; door: string; acts: number[]; bg: string; miles: number;
  /** What the player sees before choosing, and the two buttons. */
  ask: string; stay: string; leave: string;
  /** The first greeting is for the first visit. */
  greet: string[]; scenes: Scene[]; after: Line[][];
}

/** A talk at the Depot between runs. It waits for `runs` finished runs and for `needs`. */
export interface Chat { runs?: number; needs?: string; lines: Line[]; tenure?: number; flag?: string; time?: Time }
/** A short scene at the Depot at the end of a day's route. `after` is how many days the player has worked in total. */
export interface Evening { after: number; needs?: string; /** The scene is skipped when this flag is set. */ unless?: string; bg?: string; lines: Line[]; flag?: string; time?: Time }
export interface Resident { id: string; chats: Chat[]; evenings: Evening[]; idle: string[] }

export interface Choice { text: string; note?: string; need?: { money?: number; lev?: number; standing?: number; products?: number }; result: Line[]; gift?: Gift & { product?: string; lose?: boolean; reveal?: boolean } }
export interface RoadEvent { id: string; who: string; bg: string; acts: number[]; title: string; lines: Line[]; choices: Choice[]; time?: Time }
export interface Fellow { id: string; lines: Line[]; gift: Gift & { product?: string }; note: string }
export interface Auditor { bg: string; time?: Time; first: Line[]; again: Line[][]; pass: Line[]; fail?: Line[] }

/** Every string in a list of lines, including the ones behind choices. */
export const flat = (ls: Line[]): string[] => ls.flatMap(l => typeof l === 'string' ? [l] : l.pick.flatMap(p => ['me: ' + p.say, ...flat(p.then)]));
