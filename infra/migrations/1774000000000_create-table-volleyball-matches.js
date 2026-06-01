export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("volleyball_matches", {
    id: { type: "UUID", primaryKey: true },
    sets_to_win: { type: "INT", notNull: true, comment: "1=best of 1, 2=best of 3, 3=best of 5" },
    points_per_set: { type: "INT", notNull: true, default: 25 },
    deciding_set_points: { type: "INT", notNull: true, default: 15 },
    status: { type: "varchar(20)", notNull: true, default: "'IN_PROGRESS'" },
    winner_team: { type: "INT", comment: "1 or 2" },
    serving_team_start: { type: "INT", notNull: true, comment: "1 or 2" },
    created_by: { type: "varchar(30)" },
    match_date: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    created_at: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.createIndex("volleyball_matches", "status");
};

export const down = (pgm) => {
  pgm.dropTable("volleyball_matches");
};

