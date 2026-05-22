/**
 * Testa o fluxo de Deuce e Vantagem em um game regular de tênis.
 *
 * Regras:
 * - 0 (Love), 15, 30, 40, Game
 * - Se empatar em 40-40 = Deuce → precisa de 2 pontos seguidos (vantagem + game)
 * - Se o oponente quebrar a vantagem, volta ao Deuce
 */

const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  scorePoint,
  scorePoints,
} = require("../../../../../helpers/tennis");

describe("Scoring - Deuce e Vantagem", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let player1;
  let player2;

  beforeAll(async () => {
    cookie = await registerAndLogin(`dcu${suffix}`);
    player1 = await createGuestPlayer(`dc1${suffix}`);
    player2 = await createGuestPlayer(`dc2${suffix}`);
  }, 20000);

  test("Pontuação normal: Love → 15 → 30 → 40 → Game (4 pontos)", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Love: 0-0
    let state = await scorePoint(mid, player1.id);
    expect(state.currentGame.player1_points).toBe(1); // 15
    expect(state.currentGame.player2_points).toBe(0);

    state = await scorePoint(mid, player1.id);
    expect(state.currentGame.player1_points).toBe(2); // 30

    state = await scorePoint(mid, player1.id);
    expect(state.currentGame.player1_points).toBe(3); // 40

    // 4º ponto → game ganho, novo game começa
    state = await scorePoint(mid, player1.id);
    expect(state.currentSet.player1_games).toBe(1);
    expect(state.currentGame.game_number).toBe(2);
    expect(state.currentGame.player1_points).toBe(0);
    expect(state.currentGame.player2_points).toBe(0);
  });

  test("Deuce: P1=40, P2=40 → deuce → vantagem P1 → deuce → vantagem P1 → Game P1", async () => {
    const p1 = await createGuestPlayer(`dcg1${suffix}`);
    const p2 = await createGuestPlayer(`dcg2${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Chegar a 40-40: cada jogador marca 3 pontos
    for (let i = 0; i < 3; i++) await scorePoint(mid, p1.id);
    for (let i = 0; i < 3; i++) await scorePoint(mid, p2.id);

    // Estado deve ser 3-3 (deuce)
    let state = await scorePoint(mid, p1.id); // → 4-3 (vantagem P1)
    expect(state.currentGame.player1_points).toBe(4);
    expect(state.currentGame.player2_points).toBe(3);
    expect(state.currentGame.game_number).toBe(1); // ainda no mesmo game

    state = await scorePoint(mid, p2.id); // → 4-4 (deuce novamente)
    expect(state.currentGame.player1_points).toBe(4);
    expect(state.currentGame.player2_points).toBe(4);
    expect(state.currentGame.game_number).toBe(1);

    state = await scorePoint(mid, p1.id); // → 5-4 (vantagem P1)
    expect(state.currentGame.player1_points).toBe(5);
    expect(state.currentGame.player2_points).toBe(4);
    expect(state.currentGame.game_number).toBe(1);

    // P1 marca mais 1 → 6-4 → 6-4 >= 4 e diff >= 2 → game ganho
    state = await scorePoint(mid, p1.id); // → 6-4 → GAME P1
    expect(state.currentSet.player1_games).toBe(1);
    expect(state.currentSet.player2_games).toBe(0);
    expect(state.currentGame.game_number).toBe(2);
  });

  test("Deuce: P2 pode vencer após vantagem", async () => {
    const p1 = await createGuestPlayer(`dcp21${suffix}`);
    const p2 = await createGuestPlayer(`dcp22${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // 40-40
    for (let i = 0; i < 3; i++) await scorePoint(mid, p1.id);
    for (let i = 0; i < 3; i++) await scorePoint(mid, p2.id);

    // P1 vantagem, P2 quebra → deuce
    await scorePoint(mid, p1.id); // 4-3 (P1 adv)
    await scorePoint(mid, p2.id); // 4-4 (deuce)

    // P2 vantagem + game
    await scorePoint(mid, p2.id); // 4-5 (P2 adv)
    const state = await scorePoint(mid, p2.id); // 4-6 → P2 wins game

    expect(state.currentSet.player1_games).toBe(0);
    expect(state.currentSet.player2_games).toBe(1);
    expect(state.currentGame.game_number).toBe(2);
  });

  test("Saque deve alternar a cada game", async () => {
    const p1 = await createGuestPlayer(`dcsrv1${suffix}`);
    const p2 = await createGuestPlayer(`dcsrv2${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
      server_start_id: p1.id,
    });
    const match = await res.json();
    const mid = match.id;

    // Game 1: P1 saca
    expect(match.currentGame.server_id).toBe(p1.id);

    // P1 vence game 1 (4 pontos diretos)
    const state = await scorePoints(mid, p1.id, 4);

    // Game 2: P2 deve sacar
    expect(state.currentGame.game_number).toBe(2);
    expect(state.currentGame.server_id).toBe(p2.id);
  });
}, 60000);

