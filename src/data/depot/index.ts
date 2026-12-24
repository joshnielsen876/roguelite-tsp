import type { Resident } from '../script';
import { marge } from './marge';
import { dutch } from './dutch';
import { priya } from './priya';
import { toby } from './toby';
import { gus } from './gus';
import { odalys } from './odalys';
import { meander } from './meander';
import { ignatius } from './ignatius';
import { wendell } from './wendell';
import { winona } from './winona';
import { sterling } from './sterling';
import { finch } from './finch';

export const RESIDENTS: Resident[] = [marge, dutch, priya, toby, gus, odalys, meander, ignatius, wendell, winona, sterling, finch];
export const RESIDENT = Object.fromEntries(RESIDENTS.map(r => [r.id, r])) as Record<string, Resident>;
