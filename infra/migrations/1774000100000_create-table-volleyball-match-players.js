export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("volleyball_match_players", {
    id: { type: "UUID", primaryKey: true },
    match_id: {
      type: "UUID",
      notNull: true,
      references: '"volleyball_matches"(id)',
      onDelete: "CASCADE",
    },
    player_id: {
      type: "UUID",
      notNull: true,
      references: '"players"(id)',
      onDelete: "RESTRICT",
    },
    team_number: { type: "INT", notNull: true, comment: "1 or 2" },
    position_order: {
      type: "INT",
      notNull: true,
      comment: "1-based initial serving order within team",
    },
  });

  pgm.createIndex("volleyball_match_players", "match_id");
  pgm.createIndex("volleyball_match_players", "player_id");
};

export const down = (pgm) => {
  pgm.dropTable("volleyball_match_players");
};

