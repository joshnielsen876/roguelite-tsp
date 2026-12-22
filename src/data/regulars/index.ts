import type { Regular } from '../script';
import { edna } from './edna';
import { twins } from './twins';
import { barbara } from './barbara';
import { gerald } from './gerald';
import { lorraine } from './lorraine';
import { ruth } from './ruth';
import { keeper } from './keeper';
import { halina } from './halina';
import { dunmore } from './dunmore';
import { stefan } from './stefan';
import { customer } from './customer';

export type { Gift, Regular, Scene } from '../script';
export const REGULARS: Regular[] = [edna, twins, barbara, gerald, lorraine, ruth, keeper, halina, dunmore, stefan, customer];
export const REGULAR = Object.fromEntries(REGULARS.map(r => [r.id, r])) as Record<string, Regular>;
