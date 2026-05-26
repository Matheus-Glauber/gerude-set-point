import database from "infra/database";
const { query } = database;
import { v4 as uuidv4 } from "uuid";

// ── Match ──────────────────────────────────────────────────────────────────

async function createMatch({
  player1_id,
  player2_id,
  match_type,
  match_format = "SINGLES",
  server_start_id,
  created_by,
}) {
  const result = await query({
    text: `INSERT INTO single_tennis_matches
             (id, player1_id, player2_id, match_type, match_format, server_start_id, created_by, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'IN_PROGRESS')
           RETURNING *`,
    values: [
      uuidv4(),
      player1_id,
      player2_id,
      match_type,
      match_format,
      server_start_id,
      created_by,
    ],
  });
  return result.rows[0];
}

async function getMatchById(id) {
  const result = await query({
    text: `SELECT m.*,
             p1.id          AS p1_id,
             p1."nickName"  AS p1_nick,
             p1.name        AS p1_name,
             p1.is_guest    AS p1_is_guest,
             p2.id          AS p2_id,
             p2."nickName"  AS p2_nick,
             p2.name        AS p2_name,
             p2.is_guest    AS p2_is_guest,
             pw."nickName"  AS winner_nick,
             pw.name        AS winner_name
           FROM single_tennis_matches m
           JOIN players p1 ON m.player1_id = p1.id
           JOIN players p2 ON m.player2_id = p2.id
           LEFT JOIN players pw ON m.winner_id = pw.id
           WHERE m.id = $1`,
    values: [id],
  });
  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  return {
    id: row.id,
    match_type: row.match_type,
    match_format: row.match_format,
    status: row.status,
    server_start_id: row.server_start_id,
    player1_id: row.player1_id,
    player2_id: row.player2_id,
    winner_id: row.winner_id,
    match_date: row.match_date,
    created_at: row.created_at,
    player1: {
      id: row.p1_id,
      nickName: row.p1_nick,
      name: row.p1_name,
      is_guest: row.p1_is_guest,
    },
    player2: {
      id: row.p2_id,
      nickName: row.p2_nick,
      name: row.p2_name,
      is_guest: row.p2_is_guest,
    },
    winner: row.winner_id
      ? { id: row.winner_id, nickName: row.winner_nick, name: row.winner_name }
      : null,
  };
}

async function finishMatch(matchId, winnerId) {
  await query({
    text: `UPDATE single_tennis_matches
           SET status = 'FINISHED', winner_id = $2
           WHERE id = $1`,
    values: [matchId, winnerId],
  });
}

// ── Sets ───────────────────────────────────────────────────────────────────

async function createSet({ match_id, set_number, player1_id, player2_id }) {
  const result = await query({
    text: `INSERT INTO single_match_sets
             (id, match_id, set_number, player1_id, player2_id, player1_games, player2_games, status)
           VALUES ($1, $2, $3, $4, $5, 0, 0, 'IN_PROGRESS')
           RETURNING *`,
    values: [uuidv4(), match_id, set_number, player1_id, player2_id],
  });
  return result.rows[0];
}

async function getAllSets(matchId) {
  const result = await query({
    text: `SELECT * FROM single_match_sets
           WHERE match_id = $1
           ORDER BY set_number`,
    values: [matchId],
  });
  return result.rows;
}

async function getCurrentSet(matchId) {
  const result = await query({
    text: `SELECT * FROM single_match_sets
           WHERE match_id = $1 AND status = 'IN_PROGRESS'
           ORDER BY set_number
           LIMIT 1`,
    values: [matchId],
  });
  return result.rows[0] || null;
}

async function updateSetGames(setId, player1_games, player2_games) {
  await query({
    text: `UPDATE single_match_sets
           SET player1_games = $2, player2_games = $3
           WHERE id = $1`,
    values: [setId, player1_games, player2_games],
  });
}

async function finishSet(setId, winnerId) {
  await query({
    text: `UPDATE single_match_sets
           SET status = 'FINISHED', winner_id = $2
           WHERE id = $1`,
    values: [setId, winnerId],
  });
}

async function markSetAsTiebreak(setId) {
  await query({
    text: `UPDATE single_match_sets SET tie_break = true WHERE id = $1`,
    values: [setId],
  });
}

// ── Games ──────────────────────────────────────────────────────────────────

async function createGame({
  set_id,
  game_number,
  player1_id,
  player2_id,
  server_id,
  is_tiebreak = false,
}) {
  const result = await query({
    text: `INSERT INTO single_match_games
             (id, set_id, game_number, player1_id, player2_id,
              player1_points, player2_points, server_id, is_tiebreak, status)
           VALUES ($1, $2, $3, $4, $5, 0, 0, $6, $7, 'IN_PROGRESS')
           RETURNING *`,
    values: [
      uuidv4(),
      set_id,
      game_number,
      player1_id,
      player2_id,
      server_id,
      is_tiebreak,
    ],
  });
  return result.rows[0];
}

async function getCurrentGame(setId) {
  const result = await query({
    text: `SELECT * FROM single_match_games
           WHERE set_id = $1 AND status = 'IN_PROGRESS'
           ORDER BY game_number
           LIMIT 1`,
    values: [setId],
  });
  return result.rows[0] || null;
}

async function getGamesInSet(setId) {
  const result = await query({
    text: `SELECT * FROM single_match_games
           WHERE set_id = $1
           ORDER BY game_number`,
    values: [setId],
  });
  return result.rows;
}

async function countFinishedGames(matchId) {
  const result = await query({
    text: `SELECT COUNT(*) AS total
           FROM single_match_games g
           JOIN single_match_sets s ON g.set_id = s.id
           WHERE s.match_id = $1 AND g.status = 'FINISHED'`,
    values: [matchId],
  });
  return parseInt(result.rows[0].total, 10);
}

async function updateGamePoints(gameId, player1_points, player2_points) {
  await query({
    text: `UPDATE single_match_games
           SET player1_points = $2, player2_points = $3
           WHERE id = $1`,
    values: [gameId, player1_points, player2_points],
  });
}

async function finishGame(gameId, winnerId) {
  await query({
    text: `UPDATE single_match_games
           SET status = 'FINISHED', winner_id = $2
           WHERE id = $1`,
    values: [gameId, winnerId],
  });
}

// ── Events ─────────────────────────────────────────────────────────────────

async function createEvent({
  match_id,
  set_id,
  game_id,
  player_id,
  event_type,
  description,
}) {
  await query({
    text: `INSERT INTO match_events
             (id, match_id, set_id, game_id, player_id, event_type, description)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    values: [
      uuidv4(),
      match_id,
      set_id || null,
      game_id || null,
      player_id || null,
      event_type,
      description || null,
    ],
  });
}

// ── Full state ─────────────────────────────────────────────────────────────

async function getFullMatchState(matchId) {
  const match = await getMatchById(matchId);
  if (!match) return null;

  const sets = await getAllSets(matchId);

  const setsWithGames = await Promise.all(
    sets.map(async (s) => {
      const games = await getGamesInSet(s.id);
      return { ...s, games };
    }),
  );

  const currentSet = setsWithGames.find((s) => s.status === "IN_PROGRESS") || null;
  const currentGame = currentSet ? await getCurrentGame(currentSet.id) : null;

  const finishedGamesCount = await countFinishedGames(matchId);

  const shouldSwitchSides = finishedGamesCount > 0 && finishedGamesCount % 2 !== 0;

  return {
    ...match,
    sets: setsWithGames,
    currentSet,
    currentGame,
    totalGamesPlayed: finishedGamesCount,
    shouldSwitchSides,
  };
}

async function getMatchesByPlayer(
  playerId,
  { date_from, date_to, opponent_id, result } = {},
) {
  const values = [playerId];
  let paramIdx = 2;
  const conditions = [`(m.player1_id = $1 OR m.player2_id = $1)`];

  if (date_from) {
    conditions.push(`m.match_date >= $${paramIdx++}`);
    values.push(date_from);
  }
  if (date_to) {
    conditions.push(`m.match_date <= $${paramIdx++}`);
    values.push(date_to);
  }
  if (opponent_id) {
    conditions.push(
      `(m.player1_id = $${paramIdx} OR m.player2_id = $${paramIdx})`,
    );
    paramIdx++;
    values.push(opponent_id);
  }
  if (result === "won") {
    conditions.push(`m.winner_id = $${paramIdx++}`);
    values.push(playerId);
  } else if (result === "lost") {
    conditions.push(
      `(m.status = 'FINISHED' AND m.winner_id != $${paramIdx++})`,
    );
    values.push(playerId);
  }

  const whereClause = conditions.join(" AND ");

  const sql = `
    SELECT
      m.id,
      m.match_type,
      m.match_format,
      m.status,
      m.match_date,
      m.created_at,
      m.player1_id,
      m.player2_id,
      m.winner_id,
      p1.id          AS p1_id,
      p1."nickName"  AS p1_nick,
      p1.name        AS p1_name,
      p1.is_guest    AS p1_is_guest,
      p2.id          AS p2_id,
      p2."nickName"  AS p2_nick,
      p2.name        AS p2_name,
      p2.is_guest    AS p2_is_guest,
      pw."nickName"  AS winner_nick,
      pw.name        AS winner_name,
      COALESCE(
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'id', s.id,
            'set_number', s.set_number,
            'player1_games', s.player1_games,
            'player2_games', s.player2_games,
            'status', s.status,
            'winner_id', s.winner_id,
            'tie_break', s.tie_break
          ) ORDER BY s.set_number
        ) FILTER (WHERE s.id IS NOT NULL),
        '[]'::json
      ) AS sets
    FROM single_tennis_matches m
    JOIN players p1 ON m.player1_id = p1.id
    JOIN players p2 ON m.player2_id = p2.id
    LEFT JOIN players pw ON m.winner_id = pw.id
    LEFT JOIN single_match_sets s ON s.match_id = m.id
    WHERE ${whereClause}
    GROUP BY m.id, p1.id, p2.id, pw."nickName", pw.name
    ORDER BY m.match_date DESC
    LIMIT 100
  `;

  const queryResult = await query({ text: sql, values });

  return queryResult.rows.map((row) => ({
    id: row.id,
    match_type: row.match_type,
    match_format: row.match_format,
    status: row.status,
    match_date: row.match_date,
    created_at: row.created_at,
    player1_id: row.player1_id,
    player2_id: row.player2_id,
    winner_id: row.winner_id,
    player1: {
      id: row.p1_id,
      nickName: row.p1_nick,
      name: row.p1_name,
      is_guest: row.p1_is_guest,
    },
    player2: {
      id: row.p2_id,
      nickName: row.p2_nick,
      name: row.p2_name,
      is_guest: row.p2_is_guest,
    },
    winner: row.winner_id
      ? { id: row.winner_id, nickName: row.winner_nick, name: row.winner_name }
      : null,
    sets: row.sets,
  }));
}

export {
  createMatch,
  getMatchById,
  getMatchesByPlayer,
  finishMatch,
  createSet,
  getAllSets,
  getCurrentSet,
  updateSetGames,
  finishSet,
  markSetAsTiebreak,
  createGame,
  getCurrentGame,
  getGamesInSet,
  countFinishedGames,
  updateGamePoints,
  finishGame,
  createEvent,
  getFullMatchState,
};

