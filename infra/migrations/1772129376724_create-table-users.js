/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.createTable("users", {
    id: { type: "UUID", primaryKey: true },
    email: { type: "varchar(150)", notNull: true, unique: true },
    password: { type: "varchar(250)", notNull: true },
    nickname: { type: "varchar(30)", notNull: true, unique: true },
    id_players: { type: "UUID", references: "players(id)", notNull: true },
    createdAt: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    createdBy: { type: "varchar(30)", notNull: true },
    updatedAt: { type: "timestamp" },
    updatedBy: { type: "varchar(30)" },
    auditObservations: { type: "varchar(255)" },
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {};
