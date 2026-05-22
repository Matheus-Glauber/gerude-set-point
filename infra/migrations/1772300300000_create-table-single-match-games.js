export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("single_match_games", {
    id: { type: "UUID", primaryKey: true },
    set_id: {
      type: "UUID",
      notNull: true,
      references: '"single_match_sets"(id)',
      onDelete: "CASCADE",
    },
    game_number: { type: "int", notNull: true },
    player1_id: { type: "UUID", notNull: true, references: '"players"(id)' },
    player2_id: { type: "UUID", notNull: true, references: '"players"(id)' },
    player1_points: { type: "int", notNull: true, default: 0 },
    player2_points: { type: "int", notNull: true, default: 0 },
    server_id: { type: "UUID", references: '"players"(id)' },
    is_tiebreak: { type: "boolean", notNull: true, default: false },
    status: { type: "varchar(20)", notNull: true, default: "'IN_PROGRESS'" },
    winner_id: { type: "UUID", references: '"players"(id)' },
  });

  pgm.createIndex("single_match_games", "set_id");
  pgm.createIndex("single_match_games", "status");
};

export const down = (pgm) => {
  pgm.dropTable("single_match_games");
};

