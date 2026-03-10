import database from "infra/database";
const { query } = database;
import { User } from "src/models/User";
import { v4 as uuidv4 } from "uuid";

async function createUser(user, audit) {
  const result = await query({
    text: `INSERT INTO users (id, email, password, nickname, id_players, "createdAt", "createdBy", "auditObservations")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
    values: [
      uuidv4(),
      user.email,
      user.password,
      user.nickname,
      user.id_players,
      new Date(),
      user.createdBy,
      user.auditObservations,
    ],
  });

  return User(result.rows[0]);
}

async function findUserByEmail(email) {
  const result = await query({
    text: `SELECT * FROM users WHERE email = $1`,
    values: [email],
  });

  if (result.rows.length === 0) {
    return null;
  }

  return User(result.rows[0]);
}

export { createUser, findUserByEmail };
