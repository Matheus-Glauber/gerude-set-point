import * as repo from "src/repository/tennisMatchRepository";

// ── Match configuration ───────────────────────────────────────────────────

export const MATCH_CONFIGS = {
  SUPER_TIE_BREAK: {
    label: "Super Tie-Break",
    description: "Um único tie-break até 10 pontos, vença com 2 de vantagem.",
    setsToWin: 1,
    gamesPerSet: 1,
    isSuperTiebreak: true,
    tiebreakTarget: 10,
    totalSets: 1,
  },
  RAPIDA: {
    label: "Rápida",
    description: "Melhor de 3 sets, 1 game por set.",
    setsToWin: 2,
    gamesPerSet: 1,
    isSuperTiebreak: false,
    tiebreakTarget: null,
    totalSets: 3,
  },
  NORMAL_RAPIDA: {
    label: "Normal Rápida",
    description: "Melhor de 3 sets (6 games, tie-break a 6–6).",
    setsToWin: 2,
    gamesPerSet: 6,
    isSuperTiebreak: false,
    tiebreakAt: 6,
    tiebreakTarget: 7,
    totalSets: 3,
  },
  NORMAL: {
    label: "Normal",
    description: "Melhor de 5 sets (6 games, tie-break a 6–6).",
    setsToWin: 3,
    gamesPerSet: 6,
    isSuperTiebreak: false,
    tiebreakAt: 6,
    tiebreakTarget: 7,
    totalSets: 5,
  },
};

// ── Scoring helpers ───────────────────────────────────────────────────────

/**
 * Returns 'player1' | 'player2' | null
 * p1/p2Points are raw integers: 0=love, 1=15, 2=30, 3=40, 4+=deuce/adv
 */
function checkGameWinner(p1Points, p2Points, isTiebreak, tiebreakTarget = 7) {
  if (isTiebreak) {
    if (p1Points >= tiebreakTarget && p1Points - p2Points >= 2) return "player1";
    if (p2Points >= tiebreakTarget && p2Points - p1Points >= 2) return "player2";
    return null;
  }
  // Regular game: need 4+ points and 2 ahead
  if (p1Points >= 4 && p1Points - p2Points >= 2) return "player1";
  if (p2Points >= 4 && p2Points - p1Points >= 2) return "player2";
  return null;
}

/**
 * Returns 'player1' | 'player2' | null
 * isTiebreakGame = the game that just finished was a tie-break game
 */
function checkSetWinner(p1Games, p2Games, config, isTiebreakGame = false) {
  if (config.isSuperTiebreak) {
    // Entire match is one tie-break > set winner = game winner
    return isTiebreakGame ? (p1Games > p2Games ? "player1" : "player2") : null;
  }

  if (config.gamesPerSet === 1) {
    // RAPIDA: first to win 1 game wins the set
    if (p1Games >= 1) return "player1";
    if (p2Games >= 1) return "player2";
    return null;
  }

  // Standard 6-game sets
  if (isTiebreakGame) {
    // We just finished the tie-break game; whoever has more games wins
    return p1Games > p2Games ? "player1" : "player2";
  }
  if (p1Games >= 6 && p1Games - p2Games >= 2) return "player1";
  if (p2Games >= 6 && p2Games - p1Games >= 2) return "player2";
  return null;
}

/** Convert raw integer points to tennis display string */
export function displayPoints(rawPoints, opponentRawPoints, isTiebreak = false) {
  if (isTiebreak) return String(rawPoints);
  if (rawPoints >= 3 && opponentRawPoints >= 3) {
    if (rawPoints === opponentRawPoints) return "40"; // deuce displayed as 40-40
    if (rawPoints > opponentRawPoints) return "Adv";
    return ""; // opponent has advantage
  }
  return ["0", "15", "30", "40"][Math.min(rawPoints, 3)];
}

export function isDeuce(p1Points, p2Points) {
  return !p1Points && !p2Points
    ? false
    : p1Points >= 3 && p2Points >= 3 && p1Points === p2Points;
}

function getServerId(serverStartId, player1Id, player2Id, totalFinishedGames) {
  const isP1Starter = serverStartId === player1Id;
  const p1Serves = isP1Starter
    ? totalFinishedGames % 2 === 0
    : totalFinishedGames % 2 !== 0;
  return p1Serves ? player1Id : player2Id;
}

// ── Match creation ────────────────────────────────────────────────────────

export async function createMatch({
  player1_id,
  player2_id,
  match_type,
  match_format = "SINGLES",
  server_start_id,
  created_by,
}) {
  const config = MATCH_CONFIGS[match_type];
  if (!config) throw new Error(`Unknown match type: ${match_type}`);

  const match = await repo.createMatch({
    player1_id,
    player2_id,
    match_type,
    match_format,
    server_start_id,
    created_by,
  });

  // Create first set
  const firstSet = await repo.createSet({
    match_id: match.id,
    set_number: 1,
    player1_id,
    player2_id,
  });

  const isSuperTBSet = config.isSuperTiebreak;
  if (isSuperTBSet) {
    await repo.markSetAsTiebreak(firstSet.id);
  }

  // Create first game
  await repo.createGame({
    set_id: firstSet.id,
    game_number: 1,
    player1_id,
    player2_id,
    server_id: server_start_id,
    is_tiebreak: isSuperTBSet,
  });

  return repo.getFullMatchState(match.id);
}

// ── Add a point ───────────────────────────────────────────────────────────

export async function addPoint(matchId, scoringPlayerId) {
  const state = await repo.getFullMatchState(matchId);
  if (!state) throw new Error("Match not found");
  if (state.status === "FINISHED") throw new Error("Match is already finished");

  const { currentSet, currentGame } = state;
  if (!currentSet || !currentGame) throw new Error("No active game found");

  const config = MATCH_CONFIGS[state.match_type];
  const isPlayer1 = scoringPlayerId === state.player1_id;

  // Increment points
  const newP1Points = currentGame.player1_points + (isPlayer1 ? 1 : 0);
  const newP2Points = currentGame.player2_points + (!isPlayer1 ? 1 : 0);
  await repo.updateGamePoints(currentGame.id, newP1Points, newP2Points);

  // Log point event
  await repo.createEvent({
    match_id: matchId,
    set_id: currentSet.id,
    game_id: currentGame.id,
    player_id: scoringPlayerId,
    event_type: "POINT",
    description: `Ponto marcado`,
  });

  // Check game winner
  const tiebreakTarget = config.isSuperTiebreak
    ? config.tiebreakTarget
    : config.tiebreakTarget || 7;

  const gameWinnerSide = checkGameWinner(
    newP1Points,
    newP2Points,
    currentGame.is_tiebreak,
    tiebreakTarget,
  );

  if (!gameWinnerSide) {
    return repo.getFullMatchState(matchId);
  }

  // ── Game was won ───────────────────────────────────────────────────────
  const gameWinnerId =
    gameWinnerSide === "player1" ? state.player1_id : state.player2_id;

  await repo.finishGame(currentGame.id, gameWinnerId);

  const newP1Games =
    currentSet.player1_games + (gameWinnerId === state.player1_id ? 1 : 0);
  const newP2Games =
    currentSet.player2_games + (gameWinnerId === state.player2_id ? 1 : 0);
  await repo.updateSetGames(currentSet.id, newP1Games, newP2Games);

  await repo.createEvent({
    match_id: matchId,
    set_id: currentSet.id,
    game_id: currentGame.id,
    player_id: gameWinnerId,
    event_type: "GAME_WON",
    description: `Game ${currentGame.game_number} vencido`,
  });

  // Check set winner
  const setWinnerSide = checkSetWinner(
    newP1Games,
    newP2Games,
    config,
    currentGame.is_tiebreak,
  );

  if (setWinnerSide) {
    // ── Set was won ──────────────────────────────────────────────────────
    const setWinnerId =
      setWinnerSide === "player1" ? state.player1_id : state.player2_id;

    await repo.finishSet(currentSet.id, setWinnerId);

    await repo.createEvent({
      match_id: matchId,
      set_id: currentSet.id,
      game_id: currentGame.id,
      player_id: setWinnerId,
      event_type: "SET_WON",
      description: `Set ${currentSet.set_number} vencido`,
    });

    // Count finished sets
    const allSets = await repo.getAllSets(matchId);
    const p1Sets = allSets.filter(
      (s) => s.status === "FINISHED" && s.winner_id === state.player1_id,
    ).length;
    const p2Sets = allSets.filter(
      (s) => s.status === "FINISHED" && s.winner_id === state.player2_id,
    ).length;

    if (p1Sets >= config.setsToWin || p2Sets >= config.setsToWin) {
      // ── Match won ──────────────────────────────────────────────────────
      const matchWinnerId =
        p1Sets >= config.setsToWin ? state.player1_id : state.player2_id;
      await repo.finishMatch(matchId, matchWinnerId);

      await repo.createEvent({
        match_id: matchId,
        set_id: currentSet.id,
        game_id: currentGame.id,
        player_id: matchWinnerId,
        event_type: "MATCH_WON",
        description: `Partida finalizada`,
      });
    } else {
      // Create next set
      const nextSetNumber = allSets.length + 1;
      const finishedGames = await repo.countFinishedGames(matchId);
      const nextServerId = getServerId(
        state.server_start_id,
        state.player1_id,
        state.player2_id,
        finishedGames,
      );

      const newSet = await repo.createSet({
        match_id: matchId,
        set_number: nextSetNumber,
        player1_id: state.player1_id,
        player2_id: state.player2_id,
      });

      // For SUPER_TIE_BREAK the set IS a tiebreak (shouldn't happen as match is won above)
      const isTiebreakSet = config.isSuperTiebreak;
      if (isTiebreakSet) await repo.markSetAsTiebreak(newSet.id);

      await repo.createGame({
        set_id: newSet.id,
        game_number: 1,
        player1_id: state.player1_id,
        player2_id: state.player2_id,
        server_id: nextServerId,
        is_tiebreak: isTiebreakSet,
      });
    }
  } else {
    // ── Set continues – create next game ────────────────────────────────
    const needsTiebreak =
      config.tiebreakAt &&
      newP1Games === config.tiebreakAt &&
      newP2Games === config.tiebreakAt;

    if (needsTiebreak) {
      await repo.markSetAsTiebreak(currentSet.id);
    }

    const finishedGames = await repo.countFinishedGames(matchId);
    const nextServerId = getServerId(
      state.server_start_id,
      state.player1_id,
      state.player2_id,
      finishedGames,
    );

    const gamesInSet = await repo.getGamesInSet(currentSet.id);

    await repo.createGame({
      set_id: currentSet.id,
      game_number: gamesInSet.length + 1,
      player1_id: state.player1_id,
      player2_id: state.player2_id,
      server_id: nextServerId,
      is_tiebreak: Boolean(needsTiebreak),
    });
  }

  return repo.getFullMatchState(matchId);
}

// ── Get match state ───────────────────────────────────────────────────────

export async function getMatchState(matchId) {
  return repo.getFullMatchState(matchId);
}

// ── List matches by player ────────────────────────────────────────────────

export async function listMatches(playerId, filters = {}) {
  return repo.getMatchesByPlayer(playerId, filters);
}

