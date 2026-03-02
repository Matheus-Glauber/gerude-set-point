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

export { createPlayer };

