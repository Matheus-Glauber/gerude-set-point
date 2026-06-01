/**
 * Testa o fluxo completo de pontuação do vôlei:
 * - Incremento de pontos
 * - Mudança de saque
 * - Rotação ao ganhar saque
 * - Finalização de set
 * - Finalização de partida
 */

const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createVolleyballMatch,
  getVolleyballMatch,
  scoreVolleyballPoint,
  scoreVolleyballPoints,
} = require("../../../../../helpers/volleyball");

const BASE_URL = "http://localhost:3000";

describe("Volleyball – Pontuação básica (1v1, Best of 1, 5 pts)", () => {
  const suffix = `${Date.now()}s`;
  let cookie;
  let p1, p2;

  beforeAll(async () => {
    cookie = await registerAndLogin(`vbs${suffix}`);
    p1 = await createGuestPlayer(`vbs1${suffix}`);
    p2 = await createGuestPlayer(`vbs2${suffix}`);
  }, 20000);

  test("ponto do time 1 incrementa team1_points", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
    });
    const match = await res.json();
    const state = await scoreVolleyballPoint(match.id, 1);

    expect(state.currentSet.team1_points).toBe(1);
    expect(state.currentSet.team2_points).toBe(0);
    expect(state.status).toBe("IN_PROGRESS");
  });

  test("Time 1 sacando → marca ponto → não muda saque", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 10,
      deciding_set_points: 10,
      serving_team_start: 1,
    });
    const match = await res.json();
    expect(match.currentSet.serving_team).toBe(1);

    const state = await scoreVolleyballPoint(match.id, 1);
    expect(state.currentSet.serving_team).toBe(1); // mantém o saque
  });

  test("Time 1 sacando → Time 2 marca → Time 2 ganha saque e rotaciona", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 10,
      deciding_set_points: 10,
      serving_team_start: 1,
    });
    const match = await res.json();
    const initialT2Rotation = match.currentSet.team2_rotation;

    const state = await scoreVolleyballPoint(match.id, 2);

    // Saque vai para time 2
    expect(state.currentSet.serving_team).toBe(2);
    expect(state.currentSet.team2_points).toBe(1);

    // Com apenas 1 jogador, rotação não muda
    expect(state.currentSet.team2_rotation).toEqual(initialT2Rotation);
  });

  test("Time 1 vence set de 5 pontos (best of 1)", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
      serving_team_start: 1,
    });
    const match = await res.json();
    const finalState = await scoreVolleyballPoints(match.id, 1, 5);

    expect(finalState.status).toBe("FINISHED");
    expect(finalState.winner_team).toBe(1);
  });

  test("Time 2 vence partida (best of 1)", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
    });
    const match = await res.json();
    const finalState = await scoreVolleyballPoints(match.id, 2, 5);

    expect(finalState.status).toBe("FINISHED");
    expect(finalState.winner_team).toBe(2);
  });

  test("Deve exigir vantagem de 2 pontos (empate em 4-4)", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
    });
    const match = await res.json();
    // 4 pontos cada
    for (let i = 0; i < 4; i++) await scoreVolleyballPoint(match.id, 1);
    for (let i = 0; i < 4; i++) await scoreVolleyballPoint(match.id, 2);

    let state = await getVolleyballMatch(match.id);
    expect(state.status).toBe("IN_PROGRESS");

    // Time 1 marca → 5-4 (não basta, precisa +2)
    state = await scoreVolleyballPoint(match.id, 1);
    expect(state.status).toBe("IN_PROGRESS");

    // Time 2 empata → 5-5
    state = await scoreVolleyballPoint(match.id, 2);
    expect(state.status).toBe("IN_PROGRESS");

    // Time 1 marca dois → 6-5 → 7-5 → vence
    state = await scoreVolleyballPoint(match.id, 1); // 6-5
    expect(state.status).toBe("IN_PROGRESS");
    state = await scoreVolleyballPoint(match.id, 1); // 7-5
    expect(state.status).toBe("FINISHED");
    expect(state.winner_team).toBe(1);
  });

  test("deve retornar 409 ao pontuar em partida finalizada", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
    });
    const match = await res.json();
    await scoreVolleyballPoints(match.id, 1, 5);

    const res2 = await fetch(`${BASE_URL}/api/v1/volleyball/matches/${match.id}/point`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scoring_team: 1 }),
    });
    expect(res2.status).toBe(409);
  });
}, 60000);

describe("Volleyball – Best of 3 com rotação (2v2)", () => {
  const suffix = `${Date.now()}r`;
  let cookie;
  let p1, p2, p3, p4;

  beforeAll(async () => {
    cookie = await registerAndLogin(`vrot${suffix}`);
    p1 = await createGuestPlayer(`vr1${suffix}`);
    p2 = await createGuestPlayer(`vr2${suffix}`);
    p3 = await createGuestPlayer(`vr3${suffix}`);
    p4 = await createGuestPlayer(`vr4${suffix}`);
  }, 20000);

  test("rotação ocorre para time com 2 jogadores ao ganhar saque", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id, p2.id],
      team2_player_ids: [p3.id, p4.id],
      sets_to_win: 2,
      points_per_set: 10,
      deciding_set_points: 5,
      serving_team_start: 1,
    });
    const match = await res.json();
    const initialT2Rotation = [...match.currentSet.team2_rotation]; // [p3, p4]

    // Time 2 ganha o ponto (recebedor → vira sacador e rotaciona)
    const state = await scoreVolleyballPoint(match.id, 2);

    expect(state.currentSet.serving_team).toBe(2);
    // Rotação deve ter ocorrido: [p3, p4] → [p4, p3]
    expect(state.currentSet.team2_rotation[0]).toBe(initialT2Rotation[1]);
    expect(state.currentSet.team2_rotation[1]).toBe(initialT2Rotation[0]);
  });

  test("best of 3: completa partida com 2 sets vencidos", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id, p2.id],
      team2_player_ids: [p3.id, p4.id],
      sets_to_win: 2,
      points_per_set: 5,
      deciding_set_points: 5,
      serving_team_start: 1,
    });
    const match = await res.json();

    // Time 1 vence set 1
    await scoreVolleyballPoints(match.id, 1, 5);
    let state = await getVolleyballMatch(match.id);
    expect(state.setsWon.team1).toBe(1);
    expect(state.sets[0].winner_team).toBe(1);
    expect(state.status).toBe("IN_PROGRESS");

    // Time 1 vence set 2 → partida termina
    const finalState = await scoreVolleyballPoints(match.id, 1, 5);
    expect(finalState.status).toBe("FINISHED");
    expect(finalState.winner_team).toBe(1);
    expect(finalState.setsWon.team1).toBe(2);
  });

  test("registra eventos com tipo e jogador", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id, p2.id],
      team2_player_ids: [p3.id, p4.id],
      sets_to_win: 1,
      points_per_set: 5,
      deciding_set_points: 5,
    });
    const match = await res.json();

    // Registrar ponto com jogador e tipo
    const state = await (async () => {
      const r = await fetch(`${BASE_URL}/api/v1/volleyball/matches/${match.id}/point`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scoring_team: 1,
          player_id: p1.id,
          event_type: "ATTACK",
        }),
      });
      return r.json();
    })();

    expect(state.currentSet.team1_points).toBe(1);
    expect(state.status).toBe("IN_PROGRESS");
  });
}, 60000);


