const BASE_URL = "http://localhost:3000";

async function createVolleyballMatch({
  cookie,
  team1_player_ids,
  team2_player_ids,
  sets_to_win = 2,
  points_per_set = 25,
  deciding_set_points = 15,
  serving_team_start = 1,
}) {
  return fetch(`${BASE_URL}/api/v1/volleyball/matches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      team1_player_ids,
      team2_player_ids,
      sets_to_win,
      points_per_set,
      deciding_set_points,
      serving_team_start,
    }),
  });
}

async function getVolleyballMatch(matchId) {
  const res = await fetch(`${BASE_URL}/api/v1/volleyball/matches/${matchId}`);
  return res.json();
}

async function listVolleyballMatches(cookie) {
  return fetch(`${BASE_URL}/api/v1/volleyball/matches`, {
    headers: { Cookie: cookie },
  });
}

async function scoreVolleyballPoint(matchId, scoringTeam, playerId = null, eventType = "OTHER") {
  const res = await fetch(`${BASE_URL}/api/v1/volleyball/matches/${matchId}/point`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scoring_team: scoringTeam,
      player_id: playerId,
      event_type: eventType,
    }),
  });
  return res.json();
}

async function scoreVolleyballPoints(matchId, scoringTeam, count) {
  let state;
  for (let i = 0; i < count; i++) {
    state = await scoreVolleyballPoint(matchId, scoringTeam);
  }
  return state;
}

module.exports = {
  createVolleyballMatch,
  getVolleyballMatch,
  listVolleyballMatches,
  scoreVolleyballPoint,
  scoreVolleyballPoints,
};

