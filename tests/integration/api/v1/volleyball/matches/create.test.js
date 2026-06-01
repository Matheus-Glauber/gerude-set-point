const { registerAndLoginWithUser } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createVolleyballMatch,
  getVolleyballMatch,
  listVolleyballMatches,
} = require("../../../../../helpers/volleyball");

const BASE_URL = "http://localhost:3000";

describe("POST /api/v1/volleyball/matches – criar partida", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let myPlayer; // player linked to the authenticated user
  let p1, p2, p3, p4;

  beforeAll(async () => {
    const { cookie: c, user } = await registerAndLoginWithUser(`vcreate${suffix}`);
    cookie = c;
    myPlayer = { id: user.id_players };
    p1 = await createGuestPlayer(`vc1${suffix}`);
    p2 = await createGuestPlayer(`vc2${suffix}`);
    p3 = await createGuestPlayer(`vc3${suffix}`);
    p4 = await createGuestPlayer(`vc4${suffix}`);
  }, 20000);

  test("deve retornar 401 sem autenticação", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/volleyball/matches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        team1_player_ids: [p1.id],
        team2_player_ids: [p2.id],
      }),
    });
    expect(res.status).toBe(401);
  });

  test("deve retornar 400 se times tiverem tamanhos diferentes", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id, p2.id],
      team2_player_ids: [p3.id],
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 se um jogador está nos dois times", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p1.id],
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve criar partida 1v1 com estrutura completa", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
      sets_to_win: 2,
      points_per_set: 25,
      deciding_set_points: 15,
      serving_team_start: 1,
    });
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data).toHaveProperty("id");
    expect(data).toHaveProperty("status", "IN_PROGRESS");
    expect(data).toHaveProperty("sets_to_win", 2);
    expect(data).toHaveProperty("points_per_set", 25);
    expect(data).toHaveProperty("deciding_set_points", 15);
    expect(data).toHaveProperty("winner_team", null);

    expect(data.currentSet).toBeDefined();
    expect(data.currentSet.set_number).toBe(1);
    expect(data.currentSet.team1_points).toBe(0);
    expect(data.currentSet.team2_points).toBe(0);
    expect(data.currentSet.serving_team).toBe(1);

    expect(Array.isArray(data.currentSet.team1_rotation)).toBe(true);
    expect(data.currentSet.team1_rotation).toContain(p1.id);
    expect(data.currentSet.team2_rotation).toContain(p2.id);

    expect(Array.isArray(data.team1Players)).toBe(true);
    expect(data.team1Players[0].id).toBe(p1.id);
    expect(Array.isArray(data.team2Players)).toBe(true);
    expect(data.team2Players[0].id).toBe(p2.id);
  });

  test("deve criar partida 2v2", async () => {
    const res = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id, p2.id],
      team2_player_ids: [p3.id, p4.id],
      sets_to_win: 2,
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.team1Players.length).toBe(2);
    expect(data.team2Players.length).toBe(2);
    expect(data.currentSet.team1_rotation.length).toBe(2);
    expect(data.currentSet.team2_rotation.length).toBe(2);
  });

  test("deve listar partidas do usuário autenticado", async () => {
    await createVolleyballMatch({ cookie, team1_player_ids: [myPlayer.id], team2_player_ids: [p1.id] });
    const listRes = await listVolleyballMatches(cookie);
    expect(listRes.status).toBe(200);
    const matches = await listRes.json();
    expect(Array.isArray(matches)).toBe(true);
    expect(matches.length).toBeGreaterThan(0);
  });

  test("GET por ID retorna 404 para ID inexistente", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/volleyball/matches/00000000-0000-0000-0000-000000000000`,
    );
    expect(res.status).toBe(404);
  });

  test("GET por ID retorna estado completo da partida", async () => {
    const createRes = await createVolleyballMatch({
      cookie,
      team1_player_ids: [p1.id],
      team2_player_ids: [p2.id],
    });
    const created = await createRes.json();
    const data = await getVolleyballMatch(created.id);

    expect(data.id).toBe(created.id);
    expect(data.status).toBe("IN_PROGRESS");
    expect(data.setsWon).toEqual({ team1: 0, team2: 0 });
    expect(Array.isArray(data.sets)).toBe(true);
  });
}, 40000);


