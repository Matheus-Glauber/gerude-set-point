/**
 * Testa o fluxo completo de uma partida Super Tie-Break.
 * Regras: um único tie-break até 10 pontos, vença com 2 de vantagem.
 */

const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  scorePoint,
  scorePoints,
  getMatch,
} = require("../../../../../helpers/tennis");

describe("Scoring - Super Tie-Break", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let player1;
  let player2;

  beforeAll(async () => {
    cookie = await registerAndLogin(`stb${suffix}`);
    player1 = await createGuestPlayer(`stb1${suffix}`);
    player2 = await createGuestPlayer(`stb2${suffix}`);
  }, 20000);

  test("Super Tie-Break: partida criada com is_tiebreak = true", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const data = await res.json();

    expect(data.currentGame.is_tiebreak).toBe(true);
    expect(data.sets[0].tie_break).toBe(true);
  });

  test("Super Tie-Break: pontuação exibe contagem direta (não 0/15/30/40)", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const match = await res.json();
    const mid = match.id;

    const state = await scorePoint(mid, player1.id);
    expect(state.currentGame.player1_points).toBe(1);
    expect(state.currentGame.player2_points).toBe(0);
  });

  test("Super Tie-Break: player1 vence ao chegar a 10 a 0", async () => {
    const p1 = await createGuestPlayer(`stbw1${suffix}`);
    const p2 = await createGuestPlayer(`stbw2${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const match = await res.json();
    const mid = match.id;

    const finalState = await scorePoints(mid, p1.id, 10);

    expect(finalState.status).toBe("FINISHED");
    expect(finalState.winner_id).toBe(p1.id);
    expect(finalState.winner.id).toBe(p1.id);
  });

  test("Super Tie-Break: vantagem necessária – empate em 9-9 requer 2 pontos seguidos", async () => {
    const p1 = await createGuestPlayer(`stbdq1${suffix}`);
    const p2 = await createGuestPlayer(`stbdq2${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const match = await res.json();
    const mid = match.id;

    // Empate: P1=9, P2=9 – pontuando alternado
    for (let i = 0; i < 9; i++) await scorePoint(mid, p1.id);
    for (let i = 0; i < 9; i++) await scorePoint(mid, p2.id);

    // A partida NÃO deve ter terminado ainda
    let state = await getMatch(mid);
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.currentGame.player1_points).toBe(9);
    expect(state.currentGame.player2_points).toBe(9);

    // P1 marca → 10-9 (vantagem mas não suficiente)
    state = await scorePoint(mid, p1.id);
    expect(state.status).toBe("IN_PROGRESS");

    // P2 empata → 10-10
    state = await scorePoint(mid, p2.id);
    expect(state.status).toBe("IN_PROGRESS");

    // P1 marca dois seguidos → 11-10, 12-10 → vence
    state = await scorePoint(mid, p1.id); // 11-10
    expect(state.status).toBe("IN_PROGRESS");
    state = await scorePoint(mid, p1.id); // 12-10 → WIN
    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p1.id);
  });

  test("Super Tie-Break: player2 pode vencer o tie-break", async () => {
    const p1 = await createGuestPlayer(`stbp21${suffix}`);
    const p2 = await createGuestPlayer(`stbp22${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const match = await res.json();
    const mid = match.id;

    const finalState = await scorePoints(mid, p2.id, 10);
    expect(finalState.status).toBe("FINISHED");
    expect(finalState.winner_id).toBe(p2.id);
  });
}, 60000);

