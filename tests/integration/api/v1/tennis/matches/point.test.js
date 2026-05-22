const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  scorePoint,
  scorePoints,
} = require("../../../../../helpers/tennis");

const BASE_URL = "http://localhost:3000";

describe("POST /api/v1/tennis/matches/[id]/point - registrar ponto", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let player1;
  let player2;
  let matchId;

  beforeAll(async () => {
    cookie = await registerAndLogin(`mpt${suffix}`);
    player1 = await createGuestPlayer(`pt1${suffix}`);
    player2 = await createGuestPlayer(`pt2${suffix}`);

    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const data = await res.json();
    matchId = data.id;
  }, 20000);

  test("deve retornar 400 sem player_id no body", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/tennis/matches/${matchId}/point`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 404 para match ID inexistente", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/tennis/matches/00000000-0000-0000-0000-000000000000/point`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: player1.id }),
      },
    );
    expect(res.status).toBe(404);
  });

  test("deve incrementar pontos do player1 ao marcar ponto", async () => {
    const state = await scorePoint(matchId, player1.id);

    expect(state.currentGame.player1_points).toBe(1);
    expect(state.currentGame.player2_points).toBe(0);
    expect(state.status).toBe("IN_PROGRESS");
  });

  test("deve incrementar pontos do player2 ao marcar ponto", async () => {
    const state = await scorePoint(matchId, player2.id);

    expect(state.currentGame.player2_points).toBe(1);
    // player1 já marcou 1 no teste anterior
    expect(state.currentGame.player1_points).toBe(1);
  });

  test("deve avançar para novo game após 4 pontos sem quebrar placar", async () => {
    // Estado atual: 1-1 no game atual
    // Para terminar o game, player1 precisa chegar a 4 pontos (vencendo por 2)
    // Estado: P1=1, P2=1 → P1 precisa de mais 3 sem empate em deuce
    // Mas P2 também tem 1 → caso cheguem a 3-3 = deuce
    // Para evitar deuce: P1 marca 3 seguidos: 1→2→3→4 (P2 fica em 1)
    // Isso requer que P2 esteja em 1 e P1 vá a 4 → P1 wins game
    // Atual: P1=1 P2=1. Marcar mais 3 para P1: chega a 4-1 → win
    const state = await scorePoints(matchId, player1.id, 3);

    // O game anterior (1-1) foi avançado: P1 chegou a 4-1 → ganhou o game
    // Agora deve estar no game 2 com pontos zerados
    expect(state.currentGame.game_number).toBe(2);
    expect(state.currentGame.player1_points).toBe(0);
    expect(state.currentGame.player2_points).toBe(0);

    // Set deve ter 1 game para P1
    expect(state.currentSet.player1_games).toBe(1);
    expect(state.currentSet.player2_games).toBe(0);
  });

  test("deve retornar 409 ao tentar pontuar em partida finalizada", async () => {
    // Cria uma partida Super Tie-Break e finaliza ela completa
    const p1 = await createGuestPlayer(`fin1${suffix}`);
    const p2 = await createGuestPlayer(`fin2${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 marca 10 pontos → match finalizado
    await scorePoints(mid, p1.id, 10);

    // Tentar marcar mais um ponto deve retornar 409
    const finalRes = await fetch(
      `${BASE_URL}/api/v1/tennis/matches/${mid}/point`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: p1.id }),
      },
    );
    expect(finalRes.status).toBe(409);
  });
}, 30000);

