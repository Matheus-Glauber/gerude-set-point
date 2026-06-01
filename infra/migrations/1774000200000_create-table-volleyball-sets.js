export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("volleyball_sets", {
    id: { type: "UUID", primaryKey: true },
    match_id: {
      type: "UUID",
      notNull: true,
      references: '"volleyball_matches"(id)',
      onDelete: "CASCADE",
    },
    set_number: { type: "INT", notNull: true },
    team1_points: { type: "INT", notNull: true, default: 0 },
    team2_points: { type: "INT", notNull: true, default: 0 },
    status: { type: "varchar(20)", notNull: true, default: "'IN_PROGRESS'" },
    winner_team: { type: "INT", comment: "1 or 2" },
    serving_team: {
      type: "INT",
      notNull: true,
      comment: "1 or 2 – current serving team",
    },
    team1_rotation: {
      type: "JSONB",
      notNull: true,
      comment: "Ordered array of player_ids for team 1 (index 0 = current server)",
    },
    team2_rotation: {
      type: "JSONB",
      notNull: true,
      comment: "Ordered array of player_ids for team 2 (index 0 = current server)",
    },
  });

  pgm.createIndex("volleyball_sets", "match_id");
  pgm.createIndex("volleyball_sets", "status");
};

export const down = (pgm) => {
  pgm.dropTable("volleyball_sets");
};

