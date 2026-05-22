export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("match_events", {
    id: { type: "UUID", primaryKey: true },
    match_id: {
      type: "UUID",
      references: '"single_tennis_matches"(id)',
      onDelete: "CASCADE",
    },
    set_id: {
      type: "UUID",
      references: '"single_match_sets"(id)',
      onDelete: "SET NULL",
    },
    game_id: {
      type: "UUID",
      references: '"single_match_games"(id)',
      onDelete: "SET NULL",
    },
    event_timestamp: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    player_id: { type: "UUID", references: '"players"(id)' },
    event_type: {
      type: "varchar(50)",
      comment: "POINT | GAME_WON | SET_WON | MATCH_WON | ACE | FAULT | WINNER",
    },
    description: { type: "text" },
  });

  pgm.createIndex("match_events", "match_id");
  pgm.createIndex("match_events", "event_timestamp");
};

export const down = (pgm) => {
  pgm.dropTable("match_events");
};

