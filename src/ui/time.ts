import { app } from '../app';
import type { Time } from '../data/script';

/** Which painting shows a place at an hour. Places that are missing here look the same at every hour. */
const LIGHT: Record<string, Partial<Record<Time, string>>> = {
  bg_porch: { morning: 'bg_porch-day', day: 'bg_porch-day', dusk: 'bg_porch-dusk' },
  bg_toll: { morning: 'bg_toll-day', day: 'bg_toll-day' },
  bg_bridge: { morning: 'bg_bridge-day', day: 'bg_bridge-day' },
  bg_shelf: { morning: 'bg_shelf-day', day: 'bg_shelf-day' },
  bg_diner: { morning: 'st_diner', day: 'st_diner' },
  bg_office: { morning: 'st_office', day: 'st_office' },
  bg_depot: { morning: 'st_lot', day: 'st_lot', dusk: 'st_lot-dusk' },
  st_lot: { dusk: 'st_lot-dusk', night: 'st_lot-night' },
  st_diner: { dusk: 'st_diner-night', night: 'st_diner-night' },
  st_office: { dusk: 'st_office-night', night: 'st_office-night' },
  st_room: { dusk: 'st_room-night', night: 'st_room-night' },
  st_yard: { dusk: 'st_yard-night', night: 'st_yard-night' },
};
export const litArt = (bg: string, time: Time = app.time) => LIGHT[bg]?.[time] ?? bg;

/** The hour moves with the walk: a route starts in the morning and brings the player home at dusk. */
export const hourOfWalk = (walked: number, doors: number): Time => { const u = walked / Math.max(1, doors); return u < .3 ? 'morning' : u < .85 ? 'day' : 'dusk'; };
