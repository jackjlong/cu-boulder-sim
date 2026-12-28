// The name on the party house. This is the only place that has it: the wall, the porch, the corner sign, the court, the
// map and the "Go to" list all read it from here, so one edit renames the house everywhere.
//
// The name is invented, and so are its letters.

export const chapter = {
  /** What the map and the list of places call it. */
  place: "Buff House",
  /** In full, on the porch and the corner sign. */
  name: "BETA UPSILON PHI PHI",
  /** Greek capitals to the left and to the right of the badge on the front wall. */
  letters: ["ΒΥ", "ΦΦ"],
  /** Arms of the badge between them. */
  /** Over the DJ at the party. A build can give another name in VITE_HOUSE. */
  banner: ((import.meta as { env?: { VITE_HOUSE?: string } }).env?.VITE_HOUSE ?? "House on the Hill").toUpperCase(),
  arms: 6,
  /** The two small lines of the corner sign. Capitals and spaces only. */
  sign: ["UNIVERSITY HILL", "BOULDER COLORADO"],
  /** Other words that find it on the map. */
  aliases: "fraternity frat party house hill pleasant dj dance",
} as const;
