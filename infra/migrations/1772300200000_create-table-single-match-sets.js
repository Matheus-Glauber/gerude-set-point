export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("single_match_sets", {
    id: { type: "UUID", primaryKey: true },
    match_id: {
      type: "UUID",
      notNull: true,
      references: '"single_tennis_matches"(id)',
      onDelete: "CASCADE",
    },
    set_number: { type: "int", notNull: true },
    player1_id: { type: "UUID", notNull: true, references: '"players"(id)' },
    player2_id: { type: "UUID", notNull: true, references: '"players"(id)' },
    player1_games: { type: "int", notNull: true, default: 0 },
    player2_games: { type: "int", notNull: true, default: 0 },
    tie_break: { type: "boolean", default: false },
    status: { type: "varchar(20)", notNull: true, default: "'IN_PROGRESS'" },
    winner_id: { type: "UUID", references: '"players"(id)' },
  });

  pgm.createIndex("single_match_sets", "match_id");
  pgm.createIndex("single_match_sets", "status");
};

export const down = (pgm) => {
  pgm.dropTable("single_match_sets");
};

