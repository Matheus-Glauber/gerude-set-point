export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("volleyball_match_events", {
    id: { type: "UUID", primaryKey: true },
    match_id: {
      type: "UUID",
      notNull: true,
      references: '"volleyball_matches"(id)',
      onDelete: "CASCADE",
    },
    set_id: {
      type: "UUID",
      references: '"volleyball_sets"(id)',
      onDelete: "SET NULL",
    },
    scoring_team: { type: "INT", notNull: true, comment: "1 or 2" },
    player_id: {
      type: "UUID",
      references: '"players"(id)',
      onDelete: "SET NULL",
      comment: "Player who executed the scoring action (nullable)",
    },
    event_type: {
      type: "varchar(30)",
      notNull: true,
      default: "'OTHER'",
      comment: "ATTACK | BLOCK | ACE | OPPONENT_ERROR | OTHER",
    },
    description: { type: "TEXT" },
    created_at: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.createIndex("volleyball_match_events", "match_id");
  pgm.createIndex("volleyball_match_events", "set_id");
  pgm.createIndex("volleyball_match_events", "player_id");
};

export const down = (pgm) => {
  pgm.dropTable("volleyball_match_events");
};

