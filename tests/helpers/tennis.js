const BASE_URL = "http://localhost:3000";

async function createMatch({
  cookie,
  player1_id,
  player2_id,
  match_type = "SUPER_TIE_BREAK",
  server_start_id,
}) {
  return fetch(`${BASE_URL}/api/v1/tennis/matches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      player1_id,
      player2_id,
      match_type,
      server_start_id: server_start_id || player1_id,
    }),
  });
}

async function getMatch(matchId) {
  const res = await fetch(`${BASE_URL}/api/v1/tennis/matches/${matchId}`);
  return res.json();
}

async function listMatches(cookie, params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v)),
  ).toString();
  const url = `${BASE_URL}/api/v1/tennis/matches${query ? `?${query}` : ""}`;
  return fetch(url, { headers: { Cookie: cookie } });
}

async function scorePoint(matchId, playerId) {
  const res = await fetch(
    `${BASE_URL}/api/v1/tennis/matches/${matchId}/point`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player_id: playerId }),
    },
  );
  return res.json();
}

/**
 * Score `count` points sequentially for the given player.
 * Returns the final match state.
 */
async function scorePoints(matchId, playerId, count) {
  let state;
  for (let i = 0; i < count; i++) {
    state = await scorePoint(matchId, playerId);
  }
  return state;
}

/**
 * Score points for player alternating: p1 scores `p1pts` times,
 * then p2 scores `p2pts` times, repeating the interleaved pattern.
 * Used for deuce / complex scenarios.
 */
async function scoreInterleaved(matchId, p1Id, p2Id, sequence) {
  // sequence is an array like ['p1','p2','p1','p1',...]
  let state;
  for (const who of sequence) {
    state = await scorePoint(matchId, who === "p1" ? p1Id : p2Id);
  }
  return state;
}

module.exports = {
  createMatch,
  getMatch,
  listMatches,
  scorePoint,
  scorePoints,
  scoreInterleaved,
};

