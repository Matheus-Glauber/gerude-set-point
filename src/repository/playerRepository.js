import database from "infra/database";
const { query } = database;
import { Player } from "src/models/Player";
import { v4 as uuidv4 } from "uuid";

async function createPlayer(player) {
  const result = await query({
    text: `INSERT INTO players (id, "nickName", name, "dateOfBirth", height, weight, gender, ethnicity, "createdAt", "createdBy", "auditObservations")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
    values: [
      uuidv4(),
      player.nickName,
      player.name,
      player.dateOfBirth,
      player.height,
      player.weight,
      player.gender,
      player.ethnicity,
      new Date(),
      player.createdBy,
      player.auditObservations,
    ],
  });

  return Player(result.rows[0]);
}

async function createGuestPlayer(player) {
  const result = await query({
    text: `INSERT INTO players (id, "nickName", name, "dateOfBirth", height, weight, gender, ethnicity, "createdAt", "createdBy", "auditObservations", is_guest)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
           RETURNING *`,
    values: [
      uuidv4(),
      player.nickName,
      player.name,
      player.dateOfBirth || new Date("1990-01-01"),
      player.height || null,
      player.weight || null,
      player.gender || null,
      player.ethnicity || null,
      new Date(),
      player.createdBy || "guest-system",
      player.auditObservations || "Jogador convidado",
    ],
  });

  return Player(result.rows[0]);
}

async function searchPlayers(searchTerm) {
  const result = await query({
    text: `SELECT * FROM players
           WHERE LOWER("nickName") LIKE LOWER($1)
              OR LOWER(name) LIKE LOWER($1)
           ORDER BY "nickName"
           LIMIT 20`,
    values: [`%${searchTerm}%`],
  });

  return result.rows.map(Player);
}

async function findPlayerById(id) {
  const result = await query({
    text: `SELECT * FROM players WHERE id = $1`,
    values: [id],
  });

  if (result.rows.length === 0) return null;
  return Player(result.rows[0]);
}

async function getPlayersRanking() {
  const result = await query({
    text: `
      SELECT
        p.id,
        p."nickName",
        p.name,
        COUNT(CASE WHEN m.winner_id = p.id THEN 1 END)::int AS wins,
        COUNT(CASE WHEN m.status = 'FINISHED' AND m.winner_id IS NOT NULL AND m.winner_id != p.id THEN 1 END)::int AS losses
      FROM players p
      LEFT JOIN single_tennis_matches m
        ON (m.player1_id = p.id OR m.player2_id = p.id)
      GROUP BY p.id, p."nickName", p.name
      ORDER BY wins DESC, losses ASC, p."nickName"
    `,
  });

  return result.rows.map((row) => ({
    id: row.id,
    nickName: row.nickName,
    name: row.name,
    wins: row.wins,
    losses: row.losses,
  }));
}

export { createPlayer, createGuestPlayer, searchPlayers, findPlayerById, getPlayersRanking };
