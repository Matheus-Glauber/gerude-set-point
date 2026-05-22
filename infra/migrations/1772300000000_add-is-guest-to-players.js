export const shorthands = undefined;

export const up = (pgm) => {
  pgm.addColumn("players", {
    is_guest: { type: "boolean", notNull: true, default: false },
  });
};

export const down = (pgm) => {
  pgm.dropColumn("players", "is_guest");
};

