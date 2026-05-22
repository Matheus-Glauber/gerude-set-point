export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("single_tennis_matches", {
    id: { type: "UUID", primaryKey: true },
    player1_id: {
      type: "UUID",
      notNull: true,
      references: '"players"(id)',
      onDelete: "RESTRICT",
    },
    player2_id: {
      type: "UUID",
      notNull: true,
      references: '"players"(id)',
      onDelete: "RESTRICT",
    },
    match_type: {
      type: "varchar(30)",
      notNull: true,
      comment: "SUPER_TIE_BREAK | RAPIDA | NORMAL_RAPIDA | NORMAL",
    },
    match_format: { type: "varchar(10)", notNull: true, default: "'SINGLES'" },
    match_date: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    status: { type: "varchar(20)", notNull: true, default: "'IN_PROGRESS'" },
    winner_id: { type: "UUID", references: '"players"(id)' },
    server_start_id: { type: "UUID", references: '"players"(id)' },
    created_at: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    created_by: { type: "varchar(30)" },
  });

  pgm.createIndex("single_tennis_matches", "player1_id");
  pgm.createIndex("single_tennis_matches", "player2_id");
  pgm.createIndex("single_tennis_matches", "status");
};

export const down = (pgm) => {
  pgm.dropTable("single_tennis_matches");
};

