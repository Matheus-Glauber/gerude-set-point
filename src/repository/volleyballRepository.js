import database from "infra/database";
const { query } = database;
import { v4 as uuidv4 } from "uuid";

// ── Match ──────────────────────────────────────────────────────────────────

async function createMatch({
  sets_to_win,
  points_per_set = 25,
  deciding_set_points = 15,
  serving_team_start,
  created_by,
}) {
  const result = await query({
    text: `INSERT INTO volleyball_matches
             (id, sets_to_win, points_per_set, deciding_set_points,
              serving_team_start, status, created_by)
           VALUES ($1, $2, $3, $4, $5, 'IN_PROGRESS', $6)
           RETURNING *`,
    values: [
      uuidv4(),
      sets_to_win,
      points_per_set,
      deciding_set_points,
      serving_team_start,
      created_by || null,
    ],
  });
  return result.rows[0];
}

async function getMatchById(id) {
  const result = await query({
    text: `SELECT * FROM volleyball_matches WHERE id = $1`,
    values: [id],
  });
  return result.rows[0] || null;
}

async function finishMatch(matchId, winnerTeam) {
  await query({
    text: `UPDATE volleyball_matches SET status = 'FINISHED', winner_team = $2 WHERE id = $1`,
    values: [matchId, winnerTeam],
  });
}

// ── Match Players ──────────────────────────────────────────────────────────

async function addMatchPlayer({ match_id, player_id, team_number, position_order }) {
  const result = await query({
    text: `INSERT INTO volleyball_match_players (id, match_id, player_id, team_number, position_order)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
    values: [uuidv4(), match_id, player_id, team_number, position_order],
  });
  return result.rows[0];
}

async function getMatchPlayers(matchId) {
  const result = await query({
    text: `SELECT vmp.*, p."nickName", p.name, p.is_guest
           FROM volleyball_match_players vmp
           JOIN players p ON vmp.player_id = p.id
           WHERE vmp.match_id = $1
           ORDER BY vmp.team_number, vmp.position_order`,
    values: [matchId],
  });
  return result.rows;
}

// ── Sets ───────────────────────────────────────────────────────────────────

async function createSet({
  match_id,
  set_number,
  serving_team,
  team1_rotation,
  team2_rotation,
}) {
  const result = await query({
    text: `INSERT INTO volleyball_sets
             (id, match_id, set_number, team1_points, team2_points,
              status, serving_team, team1_rotation, team2_rotation)
           VALUES ($1, $2, $3, 0, 0, 'IN_PROGRESS', $4, $5, $6)
           RETURNING *`,
    values: [
      uuidv4(),
      match_id,
      set_number,
      serving_team,
      JSON.stringify(team1_rotation),
      JSON.stringify(team2_rotation),
    ],
  });
  return result.rows[0];
}

async function getCurrentSet(matchId) {
  const result = await query({
    text: `SELECT * FROM volleyball_sets
           WHERE match_id = $1 AND status = 'IN_PROGRESS'
           ORDER BY set_number LIMIT 1`,
    values: [matchId],
  });
  return result.rows[0] || null;
}

async function getAllSets(matchId) {
  const result = await query({
    text: `SELECT * FROM volleyball_sets WHERE match_id = $1 ORDER BY set_number`,
    values: [matchId],
  });
  return result.rows;
}

async function updateSetPoints(setId, team1_points, team2_points) {
  await query({
    text: `UPDATE volleyball_sets SET team1_points = $2, team2_points = $3 WHERE id = $1`,
    values: [setId, team1_points, team2_points],
  });
}

async function updateSetRotation(setId, { serving_team, team1_rotation, team2_rotation }) {
  await query({
    text: `UPDATE volleyball_sets
           SET serving_team = $2, team1_rotation = $3, team2_rotation = $4
           WHERE id = $1`,
    values: [
      setId,
      serving_team,
      JSON.stringify(team1_rotation),
      JSON.stringify(team2_rotation),
    ],
  });
}

async function finishSet(setId, winnerTeam) {
  await query({
    text: `UPDATE volleyball_sets SET status = 'FINISHED', winner_team = $2 WHERE id = $1`,
    values: [setId, winnerTeam],
  });
}

// ── Events ─────────────────────────────────────────────────────────────────

async function createEvent({
  match_id,
  set_id,
  scoring_team,
  player_id,
  event_type = "OTHER",
  description,
}) {
  await query({
    text: `INSERT INTO volleyball_match_events
             (id, match_id, set_id, scoring_team, player_id, event_type, description)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    values: [
      uuidv4(),
      match_id,
      set_id || null,
      scoring_team,
      player_id || null,
      event_type,
      description || null,
    ],
  });
}

// ── Full State ─────────────────────────────────────────────────────────────

async function getFullMatchState(matchId) {
  const match = await getMatchById(matchId);
  if (!match) return null;

  const sets = await getAllSets(matchId);
  const allPlayers = await getMatchPlayers(matchId);

  const currentSet = sets.find((s) => s.status === "IN_PROGRESS") || null;

  // Attach player info to rotations from currentSet
  const playerMap = {};
  allPlayers.forEach((p) => {
    playerMap[p.player_id] = {
      id: p.player_id,
      nickName: p.nickName,
      name: p.name,
      is_guest: p.is_guest,
      team_number: p.team_number,
      position_order: p.position_order,
    };
  });

  let team1Rotation = [];
  let team2Rotation = [];
  if (currentSet) {
    const r1 = Array.isArray(currentSet.team1_rotation)
      ? currentSet.team1_rotation
      : JSON.parse(currentSet.team1_rotation || "[]");
    const r2 = Array.isArray(currentSet.team2_rotation)
      ? currentSet.team2_rotation
      : JSON.parse(currentSet.team2_rotation || "[]");
    team1Rotation = r1.map((pid, idx) => ({
      ...(playerMap[pid] || { id: pid }),
      currentPosition: idx + 1,
      isServer: idx === 0 && currentSet.serving_team === 1,
    }));
    team2Rotation = r2.map((pid, idx) => ({
      ...(playerMap[pid] || { id: pid }),
      currentPosition: idx + 1,
      isServer: idx === 0 && currentSet.serving_team === 2,
    }));
  }

  const team1Players = allPlayers
    .filter((p) => p.team_number === 1)
    .map((p) => ({ ...playerMap[p.player_id] }));
  const team2Players = allPlayers
    .filter((p) => p.team_number === 2)
    .map((p) => ({ ...playerMap[p.player_id] }));

  const finishedSets = sets.filter((s) => s.status === "FINISHED");
  const team1Sets = finishedSets.filter((s) => s.winner_team === 1).length;
  const team2Sets = finishedSets.filter((s) => s.winner_team === 2).length;

  // Parse rotation JSON in sets
  const parsedSets = sets.map((s) => ({
    ...s,
    team1_rotation: Array.isArray(s.team1_rotation)
      ? s.team1_rotation
      : JSON.parse(s.team1_rotation || "[]"),
    team2_rotation: Array.isArray(s.team2_rotation)
      ? s.team2_rotation
      : JSON.parse(s.team2_rotation || "[]"),
  }));

  return {
    id: match.id,
    sets_to_win: match.sets_to_win,
    points_per_set: match.points_per_set,
    deciding_set_points: match.deciding_set_points,
    status: match.status,
    winner_team: match.winner_team,
    serving_team_start: match.serving_team_start,
    match_date: match.match_date,
    created_at: match.created_at,
    sets: parsedSets,
    currentSet: currentSet
      ? {
          ...currentSet,
          team1_rotation: Array.isArray(currentSet.team1_rotation)
            ? currentSet.team1_rotation
            : JSON.parse(currentSet.team1_rotation || "[]"),
          team2_rotation: Array.isArray(currentSet.team2_rotation)
            ? currentSet.team2_rotation
            : JSON.parse(currentSet.team2_rotation || "[]"),
        }
      : null,
    team1Players,
    team2Players,
    team1Rotation,
    team2Rotation,
    setsWon: { team1: team1Sets, team2: team2Sets },
  };
}

async function getMatchesByPlayer(playerId) {
  const result = await query({
    text: `
      SELECT
        vm.id,
        vm.sets_to_win,
        vm.points_per_set,
        vm.deciding_set_points,
        vm.status,
        vm.winner_team,
        vm.serving_team_start,
        vm.match_date,
        vm.created_at,
        vm.created_by,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', vs.id,
              'set_number', vs.set_number,
              'team1_points', vs.team1_points,
              'team2_points', vs.team2_points,
              'status', vs.status,
              'winner_team', vs.winner_team
            ) ORDER BY vs.set_number
          ) FILTER (WHERE vs.id IS NOT NULL),
          '[]'::json
        ) AS sets,
        (
          SELECT JSON_AGG(
            JSON_BUILD_OBJECT(
              'player_id', vmp.player_id,
              'team_number', vmp.team_number,
              'nickName', p."nickName",
              'name', p.name
            ) ORDER BY vmp.team_number, vmp.position_order
          )
          FROM volleyball_match_players vmp
          JOIN players p ON vmp.player_id = p.id
          WHERE vmp.match_id = vm.id
        ) AS players
      FROM volleyball_matches vm
      JOIN volleyball_match_players vmp2
        ON vmp2.match_id = vm.id AND vmp2.player_id = $1
      LEFT JOIN volleyball_sets vs ON vs.match_id = vm.id
      GROUP BY
        vm.id, vm.sets_to_win, vm.points_per_set, vm.deciding_set_points,
        vm.status, vm.winner_team, vm.serving_team_start,
        vm.match_date, vm.created_at, vm.created_by
      ORDER BY vm.match_date DESC
      LIMIT 100
    `,
    values: [playerId],
  });
  return result.rows;
}

export {
  createMatch,
  getMatchById,
  finishMatch,
  addMatchPlayer,
  getMatchPlayers,
  createSet,
  getCurrentSet,
  getAllSets,
  updateSetPoints,
  updateSetRotation,
  finishSet,
  createEvent,
  getFullMatchState,
  getMatchesByPlayer,
};


