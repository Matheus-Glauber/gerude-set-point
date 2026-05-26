import * as repo from "src/repository/volleyballRepository";

// ── Event types ───────────────────────────────────────────────────────────

export const EVENT_TYPES = ["ATTACK", "BLOCK", "ACE", "OPPONENT_ERROR", "OTHER"];

export const EVENT_TYPE_LABELS = {
  ATTACK: { label: "Ataque", icon: "💥" },
  BLOCK: { label: "Bloqueio", icon: "🛡️" },
  ACE: { label: "Saque Ace", icon: "🎯" },
  OPPONENT_ERROR: { label: "Erro do Adversário", icon: "❌" },
  OTHER: { label: "Outro", icon: "⚪" },
};

// ── Rotation helpers ───────────────────────────────────────────────────────

/**
 * Rotate a team's lineup when they gain serve from the opponent.
 * Standard volleyball: player at index 1 becomes new server (index 0).
 * Array shifts left: [p1, p2, p3, ...pN] -> [p2, p3, ..., pN, p1]
 *
 * Only rotate if team size > 1
 */
function rotateLineup(rotation) {
  if (!rotation || rotation.length <= 1) return rotation;
  return [...rotation.slice(1), rotation[0]];
}

// ── Set win check ─────────────────────────────────────────────────────────

/**
 * Returns 1 or 2 if a team won the set, null otherwise.
 * `pointsToWin` is the minimum points to win (25 for regular, 15 for deciding set).
 * Must win by 2 points.
 */
function checkSetWinner(team1Points, team2Points, pointsToWin) {
  if (team1Points >= pointsToWin && team1Points - team2Points >= 2) return 1;
  if (team2Points >= pointsToWin && team2Points - team1Points >= 2) return 2;
  return null;
}

// ── Match creation ────────────────────────────────────────────────────────

/**
 * Creates a volleyball match with the given configuration.
 *
 * @param {object} params
 * @param {string[]} params.team1_player_ids - ordered player IDs for team 1 (index 0 = initial server)
 * @param {string[]} params.team2_player_ids - ordered player IDs for team 2
 * @param {number}  params.sets_to_win       - 1 | 2 | 3
 * @param {number}  params.points_per_set    - default 25
 * @param {number}  params.deciding_set_points - default 15
 * @param {number}  params.serving_team_start - 1 | 2
 * @param {string}  params.created_by
 */
export async function createMatch({
  team1_player_ids,
  team2_player_ids,
  sets_to_win = 2,
  points_per_set = 25,
  deciding_set_points = 15,
  serving_team_start = 1,
  created_by,
}) {
  if (!team1_player_ids?.length || !team2_player_ids?.length) {
    throw new Error("Each team must have at least one player");
  }

  const match = await repo.createMatch({
    sets_to_win,
    points_per_set,
    deciding_set_points,
    serving_team_start,
    created_by,
  });

  // Add players
  for (let i = 0; i < team1_player_ids.length; i++) {
    await repo.addMatchPlayer({
      match_id: match.id,
      player_id: team1_player_ids[i],
      team_number: 1,
      position_order: i + 1,
    });
  }
  for (let i = 0; i < team2_player_ids.length; i++) {
    await repo.addMatchPlayer({
      match_id: match.id,
      player_id: team2_player_ids[i],
      team_number: 2,
      position_order: i + 1,
    });
  }

  // Create first set
  await repo.createSet({
    match_id: match.id,
    set_number: 1,
    serving_team: serving_team_start,
    team1_rotation: [...team1_player_ids],
    team2_rotation: [...team2_player_ids],
  });

  return repo.getFullMatchState(match.id);
}

// ── Add a point ───────────────────────────────────────────────────────────

/**
 * Registers a point for `scoringTeam` (1 or 2).
 *
 * @param {string} matchId
 * @param {number} scoringTeam - 1 or 2
 * @param {string|null} playerIdWhoScored - optional player who scored
 * @param {string} eventType - ATTACK | BLOCK | ACE | OPPONENT_ERROR | OTHER
 */
export async function addPoint(matchId, scoringTeam, playerIdWhoScored = null, eventType = "OTHER") {
  const state = await repo.getFullMatchState(matchId);
  if (!state) throw new Error("Match not found");
  if (state.status === "FINISHED") throw new Error("Match is already finished");

  const currentSet = state.currentSet;
  if (!currentSet) throw new Error("No active set found");

  // Increment points
  const newTeam1Points = currentSet.team1_points + (scoringTeam === 1 ? 1 : 0);
  const newTeam2Points = currentSet.team2_points + (scoringTeam === 2 ? 1 : 0);
  await repo.updateSetPoints(currentSet.id, newTeam1Points, newTeam2Points);

  // Handle serve change + rotation
  let newServingTeam = currentSet.serving_team;
  let newTeam1Rotation = [...currentSet.team1_rotation];
  let newTeam2Rotation = [...currentSet.team2_rotation];

  if (scoringTeam !== currentSet.serving_team) {
    // Receiving team won the rally → they gain serve and rotate
    newServingTeam = scoringTeam;
    if (scoringTeam === 1) {
      newTeam1Rotation = rotateLineup(newTeam1Rotation);
    } else {
      newTeam2Rotation = rotateLineup(newTeam2Rotation);
    }
    await repo.updateSetRotation(currentSet.id, {
      serving_team: newServingTeam,
      team1_rotation: newTeam1Rotation,
      team2_rotation: newTeam2Rotation,
    });
  }

  // Log event
  await repo.createEvent({
    match_id: matchId,
    set_id: currentSet.id,
    scoring_team: scoringTeam,
    player_id: playerIdWhoScored,
    event_type: eventType,
    description: null,
  });

  // Determine points needed to win this set
  const allSets = await repo.getAllSets(matchId);
  const finishedSets = allSets.filter((s) => s.status === "FINISHED");
  const totalSetCount = finishedSets.length + 1; // this is the current set number
  const decidingSetNumber = state.sets_to_win * 2 - 1; // e.g., set 5 for best-of-5
  const isDecidingSet = totalSetCount === decidingSetNumber;
  const pointsToWin = isDecidingSet ? state.deciding_set_points : state.points_per_set;

  const setWinner = checkSetWinner(newTeam1Points, newTeam2Points, pointsToWin);

  if (setWinner) {
    // Finish the current set
    await repo.finishSet(currentSet.id, setWinner);

    await repo.createEvent({
      match_id: matchId,
      set_id: currentSet.id,
      scoring_team: setWinner,
      player_id: playerIdWhoScored,
      event_type: "OTHER",
      description: `Set ${currentSet.set_number} vencido pelo Time ${setWinner}`,
    });

    // Count sets won per team
    const updatedSets = await repo.getAllSets(matchId);
    const team1Sets = updatedSets.filter((s) => s.status === "FINISHED" && s.winner_team === 1).length;
    const team2Sets = updatedSets.filter((s) => s.status === "FINISHED" && s.winner_team === 2).length;

    if (team1Sets >= state.sets_to_win || team2Sets >= state.sets_to_win) {
      // Match is over
      const matchWinner = team1Sets >= state.sets_to_win ? 1 : 2;
      await repo.finishMatch(matchId, matchWinner);

      await repo.createEvent({
        match_id: matchId,
        set_id: currentSet.id,
        scoring_team: matchWinner,
        player_id: null,
        event_type: "OTHER",
        description: `Partida finalizada - Time ${matchWinner} venceu`,
      });
    } else {
      // Create next set – serving team = set winner (scored last point = set winner)
      const nextSetNumber = updatedSets.length + 1;
      await repo.createSet({
        match_id: matchId,
        set_number: nextSetNumber,
        serving_team: setWinner,
        team1_rotation: newTeam1Rotation,
        team2_rotation: newTeam2Rotation,
      });
    }
  }

  return repo.getFullMatchState(matchId);
}

// ── Get state ─────────────────────────────────────────────────────────────

export async function getMatchState(matchId) {
  return repo.getFullMatchState(matchId);
}

// ── List matches by player ────────────────────────────────────────────────

export async function listMatches(playerId) {
  return repo.getMatchesByPlayer(playerId);
}

