const { registerAndLoginWithUser } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  listMatches,
  scorePoints,
} = require("../../../../../helpers/tennis");

const BASE_URL = "http://localhost:3000";

describe("GET /api/v1/tennis/matches - listar partidas do usuário", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let myPlayer; // player linked to the authenticated user
  let opponent1;
  let opponent2;
  let matchId1; // finished match – user wins (myPlayer is player1)
  let matchId2; // in-progress match (myPlayer is player2)
  let matchId3; // finished match with opponent2 – user loses (myPlayer is player1)

  beforeAll(async () => {
    // Register & login – user has an associated player (id_players)
    const { cookie: c, user } = await registerAndLoginWithUser(`mlist${suffix}`);
    cookie = c;
    myPlayer = { id: user.id_players };

    opponent1 = await createGuestPlayer(`opp1${suffix}`);
    opponent2 = await createGuestPlayer(`opp2${suffix}`);

    // Match 1: myPlayer vs opponent1 (Super Tie-Break) – finish so myPlayer wins
    const res1 = await createMatch({
      cookie,
      player1_id: myPlayer.id,
      player2_id: opponent1.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const data1 = await res1.json();
    matchId1 = data1.id;
    // Score 10 points to myPlayer to finish the match
    await scorePoints(matchId1, myPlayer.id, 10);

    // Match 2: opponent1 vs myPlayer (Rápida) – leave in progress
    const res2 = await createMatch({
      cookie,
      player1_id: opponent1.id,
      player2_id: myPlayer.id,
      match_type: "RAPIDA",
    });
    const data2 = await res2.json();
    matchId2 = data2.id;

    // Match 3: myPlayer vs opponent2 (Super Tie-Break) – opponent2 wins
    const res3 = await createMatch({
      cookie,
      player1_id: myPlayer.id,
      player2_id: opponent2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    const data3 = await res3.json();
    matchId3 = data3.id;
    // Score 10 points to opponent2
    await scorePoints(matchId3, opponent2.id, 10);
  }, 30000);

  // ── Authentication ──────────────────────────────────────────────────────

  test("deve retornar 401 sem autenticação", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/tennis/matches`);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  // ── Base listing ────────────────────────────────────────────────────────

  test("deve retornar 200 com a lista de partidas do usuário", async () => {
    const res = await listMatches(cookie);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("deve incluir apenas partidas em que o usuário participou", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();

    const ids = data.map((m) => m.id);
    expect(ids).toContain(matchId1);
    expect(ids).toContain(matchId2);
    expect(ids).toContain(matchId3);
  });

  test("deve ordenar por data mais recente primeiro", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();

    for (let i = 1; i < data.length; i++) {
      expect(new Date(data[i - 1].match_date).getTime()).toBeGreaterThanOrEqual(
        new Date(data[i].match_date).getTime(),
      );
    }
  });

  test("deve retornar os dados completos de cada partida", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();
    const match = data.find((m) => m.id === matchId1);

    expect(match).toBeDefined();
    expect(match).toHaveProperty("id");
    expect(match).toHaveProperty("match_type");
    expect(match).toHaveProperty("status");
    expect(match).toHaveProperty("match_date");
    expect(match).toHaveProperty("player1_id");
    expect(match).toHaveProperty("player2_id");
    expect(match).toHaveProperty("winner_id");
    expect(match).toHaveProperty("player1");
    expect(match).toHaveProperty("player2");
    expect(match).toHaveProperty("sets");
    expect(Array.isArray(match.sets)).toBe(true);
  });

  test("deve incluir o resultado correto (vitória) para a partida finalizada", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();
    const match = data.find((m) => m.id === matchId1);

    expect(match.status).toBe("FINISHED");
    expect(match.winner_id).toBe(myPlayer.id);
  });

  test("deve incluir o resultado correto (derrota) para a partida perdida", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();
    const match = data.find((m) => m.id === matchId3);

    expect(match.status).toBe("FINISHED");
    expect(match.winner_id).toBe(opponent2.id);
  });

  test("deve incluir a partida em andamento", async () => {
    const res = await listMatches(cookie);
    const data = await res.json();
    const match = data.find((m) => m.id === matchId2);

    expect(match).toBeDefined();
    expect(match.status).toBe("IN_PROGRESS");
  });

  // ── Filter: result ──────────────────────────────────────────────────────

  test("deve filtrar apenas vitórias com result=won", async () => {
    const res = await listMatches(cookie, { result: "won" });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.length).toBeGreaterThan(0);
    data.forEach((m) => {
      expect(m.status).toBe("FINISHED");
      expect(m.winner_id).toBe(myPlayer.id);
    });
  });

  test("deve filtrar apenas derrotas com result=lost", async () => {
    const res = await listMatches(cookie, { result: "lost" });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.length).toBeGreaterThan(0);
    data.forEach((m) => {
      expect(m.status).toBe("FINISHED");
      expect(m.winner_id).not.toBe(myPlayer.id);
    });
  });

  // ── Filter: opponent_id ─────────────────────────────────────────────────

  test("deve filtrar por adversário (opponent_id)", async () => {
    const res = await listMatches(cookie, { opponent_id: opponent1.id });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.length).toBeGreaterThan(0);
    data.forEach((m) => {
      const hasOpponent =
        m.player1_id === opponent1.id || m.player2_id === opponent1.id;
      expect(hasOpponent).toBe(true);
    });

    // matchId3 (with opponent2) should not appear
    const ids = data.map((m) => m.id);
    expect(ids).not.toContain(matchId3);
  });

  // ── Filter: date ────────────────────────────────────────────────────────

  test("deve filtrar por date_from retornando apenas partidas a partir da data", async () => {
    const today = new Date().toISOString().split("T")[0];
    const res = await listMatches(cookie, { date_from: today });
    expect(res.status).toBe(200);
    const data = await res.json();

    data.forEach((m) => {
      expect(new Date(m.match_date).getTime()).toBeGreaterThanOrEqual(
        new Date(today).getTime(),
      );
    });
  });

  test("deve retornar lista vazia para date_from no futuro", async () => {
    const future = "2099-01-01";
    const res = await listMatches(cookie, { date_from: future });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(0);
  });
});

