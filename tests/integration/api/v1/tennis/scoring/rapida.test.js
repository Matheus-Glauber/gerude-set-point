/**
 * Testa o fluxo completo de uma partida Rápida.
 *
 * Regras:
 * - Melhor de 3 sets.
 * - Cada set é vencido com 1 game (quem vence o game, vence o set).
 * - Game usa pontuação normal: Love, 15, 30, 40, Game (com deuce).
 */

const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  scorePoints,
  getMatch,
} = require("../../../../../helpers/tennis");

describe("Scoring - Rápida (3 sets, 1 game por set)", () => {
  const suffix = `${Date.now()}`;
  let cookie;

  beforeAll(async () => {
    cookie = await registerAndLogin(`rpd${suffix}`);
  }, 15000);

  test("Rápida: game normal não é tie-break", async () => {
    const p1 = await createGuestPlayer(`rpd1a${suffix}`);
    const p2 = await createGuestPlayer(`rpd1b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "RAPIDA",
    });
    const match = await res.json();
    expect(match.currentGame.is_tiebreak).toBe(false);
  });

  test("Rápida: vencer 1 game vence o set", async () => {
    const p1 = await createGuestPlayer(`rpd2a${suffix}`);
    const p2 = await createGuestPlayer(`rpd2b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 marca 4 pontos → vence game → vence set 1
    const state = await scorePoints(mid, p1.id, 4);

    expect(state.currentSet.set_number).toBe(2); // avançou para set 2
    const finishedSet = state.sets.find((s) => s.set_number === 1);
    expect(finishedSet.status).toBe("FINISHED");
    expect(finishedSet.winner_id).toBe(p1.id);
    expect(finishedSet.player1_games).toBe(1);
    expect(finishedSet.player2_games).toBe(0);
  });

  test("Rápida: P1 vence 2 sets → match finalizado", async () => {
    const p1 = await createGuestPlayer(`rpd3a${suffix}`);
    const p2 = await createGuestPlayer(`rpd3b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Set 1: P1 vence (4 pontos diretos)
    let state = await scorePoints(mid, p1.id, 4);
    expect(state.sets.filter((s) => s.winner_id === p1.id).length).toBe(1);
    expect(state.status).toBe("IN_PROGRESS");

    // Set 2: P1 vence (4 pontos diretos)
    state = await scorePoints(mid, p1.id, 4);

    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p1.id);
    const setsWonByP1 = state.sets.filter(
      (s) => s.status === "FINISHED" && s.winner_id === p1.id,
    ).length;
    expect(setsWonByP1).toBe(2);
  });

  test("Rápida: P2 pode vencer com 2 sets a 1", async () => {
    const p1 = await createGuestPlayer(`rpd4a${suffix}`);
    const p2 = await createGuestPlayer(`rpd4b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Set 1: P1 vence
    await scorePoints(mid, p1.id, 4);
    // Set 2: P2 vence
    await scorePoints(mid, p2.id, 4);
    // Set 3: P2 vence → 2-1 para P2
    const state = await scorePoints(mid, p2.id, 4);

    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p2.id);
  });

  test("Rápida: após set 1 deve indicar troca de lados", async () => {
    const p1 = await createGuestPlayer(`rpd5a${suffix}`);
    const p2 = await createGuestPlayer(`rpd5b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Jogamos o primeiro game (1 game completo = lado ímpar)
    const state = await scorePoints(mid, p1.id, 4);

    // totalGamesPlayed = 1 (ímpar) → shouldSwitchSides = true
    expect(state.totalGamesPlayed).toBe(1);
    expect(state.shouldSwitchSides).toBe(true);
  });
}, 60000);

