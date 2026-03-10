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
  pgm.createTable("players", {
    id: { type: "UUID", primaryKey: true },
    nickName: { type: "varchar(30)", notNull: true, unique: true },
    name: { type: "varchar(255)", notNull: true },
    dateOfBirth: { type: "timestamp", notNull: true },
    height: { type: "double precision" },
    weight: { type: "double precision" },
    gender: { type: "varchar(20)" },
    ethnicity: { type: "varchar(50)" },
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

  pgm.createIndex("players", "id");
  pgm.createIndex("players", ["name", "dateOfBirth"]);
  pgm.createIndex("players", "createdAt");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {};
