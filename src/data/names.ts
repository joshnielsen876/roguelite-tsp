/** Place names, one list per act. Each door on a map gets a different initial letter. */
export const NAMES: string[][] = [
  // Act 1: households in a suburb
  'Abernathy,Bellweather,Castellano,Dombrowski,Eklund,Fairbanks,Goldfarb,Hollis,Ishikawa,Jankowski,Keating,Lombardi,McAllister,Nakamura,Okafor,Pettibone,Quigley,Rasmussen,Santangelo,Trimble,Underhill,Vanderhoof,Whitcomb,Xenakis,Yarborough,Zimmer'.split(','),
  // Act 2: towns in a county
  "Amity Falls,Biscuit Creek,Cold Kettle,Dry Goods,Eggleston,Fiddler's Rest,Gravy Junction,Hush,Idle Hour,Jellicoe,Kettle Ridge,Lower Upton,Mild Bluff,Near Enough,Old Newtown,Plumb,Quarrel,Rutabaga,Sorrel Crossing,Tern Harbor,Upper Lowton,Vesper Flats,Wend Center,Xylophone,Yonder,Zephyr Hills".split(','),
  // Act 3: the coast, where the maps disagree
  'Aft Lantern,Buoy Nine,Customs House,Deck Forty,East Pier,Ferrymans Row,Greater Interval,Halden Gate,Isle of Ifs,Jetty Lane,Keepers Light,Lesser Interval,Midspan,Net Loft,Out Beyond,Pier Zero,Quay Street,Riveters Hall,Span End,Tidewater,Undertow,Vigil Point,Watch House,Xebec Dock,Yardarm,Zinc Works'.split(','),
  // Act 4: neighborhoods coming loose from the ground
  "Almost Avon,Borrowed Heights,Cul-de-Sky,Driftwood Court,Evenfall,Far Larch Lane,Gone Quiet,Hanging Gardens Mobile Park,Isthmus Formerly,Just Out of Reach,Kitchen Light,Last Known Address,Maple Hollow Also,Nowhere Near,Once Removed,Parallel Street,Quondam,Receding Pines,Still Here,The Other Side,Unincorporated,Verge,Was Harmon,X Marks,Yesterday's Lot,Zoned Elsewhere".split(','),
  // Act 5: the sky, and then ideas
  'Andromeda,Betelgeuse,Cassiopeia,Deneb,Elsewhere,First Light,Gravity,Hindsight,Infinity Lane,July,Kepler,Lantern Station,Monday,Nebula Court,Orion,Polaris,Quiet Itself,Regret,Sirius,Tuesday,Umbra,Vega,Wonder,X of Unknown,Your Old Room,Zero'.split(','),
];
export const HOODS: string[][] = [
  ['Larch Lane', 'Orchard Street', 'Porchlight Hills', 'Little Quarry', 'Millpond'],
  ['North County', 'The Flats', 'Turnpike Side', 'Salt Hollow', 'The Orchards'],
  ['Concordian Shore', 'Halden Shore', 'The Intervals', 'The Deck', 'Outer Banks'],
  ['The Near Shelf', 'The Far Shelf', 'The Loose Block', 'The Upstairs', 'The Leftover'],
  ['The Near Dark', 'The Lantern', 'The Calendar', 'The Long Quiet', 'The Attic'],
];
export const TERRITORY_NAMES: string[][] = [
  ['Maple Hollow', 'Larchmont Rows', 'Tidy Acres', 'Porter Glen', 'Evenside', 'Mulberry Loop', 'Shady Gore', 'Newlywed Park'],
  ['Wend County', 'The Turnpike Towns', 'Lower Wend', 'The Grain Belt', 'Route Nine', 'Tri-County', 'Bluff Country'],
  ['The Narrows', 'Tern Harbor', 'The Long Bridge', 'The Interval Islands', 'Midspan Reach', 'The Halden Side'],
  ['The Upper Drift', 'What Was Harmon', 'The Loose Provinces', 'The Parting', 'The Fold Country'],
  ['High Orbit', 'The Calendar', 'The Attic of the World', 'The Long Quiet', 'The Edge Survey'],
];
