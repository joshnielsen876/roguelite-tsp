export type EdgeKind = 'road' | 'bridge' | 'rail' | 'path' | 'link';
export interface Pt { x: number; y: number }
export interface Edge { a: number; b: number; kind: EdgeKind; len: number; toll: number; busy?: boolean }

export type CondId = 'appointments' | 'parcels' | 'tolls' | 'rail' | 'phone' | 'parade' | 'expansion';
export type AuditId = 'quarterly' | 'race' | 'toll' | 'stretch' | 'closing';

export interface Stop {
  id: number;            // 0 is the Depot
  node: number;
  name: string;
  letter: string;
  hood: number;
  kind: 'door' | 'gold' | 'depot';
  by?: number;           // appointment: must be one of the first `by` visits
  after?: number;        // parcel: id of the stop where the parcel is collected
  rival?: number;        // race audit: Sterling's position for this door
  regular?: string;      // id of a Regular who lives here
  person?: number;       // generated customer portrait
  phoned?: boolean;      // the order arrived mid-route
  waived?: boolean;      // Marge handled it by telephone
}

export interface Territory {
  seed: string;
  act: number;           // 0 to 4
  w: number; h: number;
  nodes: Pt[];
  edges: Edge[];
  stops: Stop[];
  hoods: { name: string; x: number; y: number }[];
  river?: Pt[]; riverW?: number;
  conds: CondId[];
  audit?: AuditId;
  phone?: { after: number; x: number; y: number; stop: Stop | null };
  growth: number;        // each leg makes later legs this much longer
  crow: boolean;         // straight-line travel for everyone
  tollsWaived: boolean;
  freePairs: string[];   // legs that cost nothing
  halfFirst: number;     // number of opening legs at half price
  par: number;
  name: string;
}

export interface Held { id: string; lvl: number; n?: number }

export interface LegStep { src: string; delta: number }
export interface Leg {
  from: number; to: number;
  len: number;           // miles on the ground, after Drift and growth
  toll: number;
  ride: boolean;         // vehicle used
  cost: number;
  steps: LegStep[];      // every change to the cost, in order
}
export interface Evaluation {
  legs: Leg[];
  extra: LegStep[];      // whole-route changes and fees
  total: number;
  crossings: Pt[];
  money: LegStep[];
  leverage: LegStep[];
  missing: number[];     // required stops the route leaves out
  allowPct: number;      // added to the allowance percentage
}
