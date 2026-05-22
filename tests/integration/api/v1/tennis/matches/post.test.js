const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const { createMatch } = require("../../../../../helpers/tennis");

const BASE_URL = "http://localhost:3000";

describe("POST /api/v1/tennis/matches - criação de partida", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let player1;
  let player2;

  beforeAll(async () => {
    cookie = await registerAndLogin(`mpost${suffix}`);
    player1 = await createGuestPlayer(`mp1${suffix}`);
    player2 = await createGuestPlayer(`mp2${suffix}`);
  }, 20000);

  test("deve retornar 401 sem autenticação", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/tennis/matches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        player1_id: player1.id,
        player2_id: player2.id,
        match_type: "SUPER_TIE_BREAK",
      }),
    });
    expect(res.status).toBe(401);
  });

  test("deve retornar 400 sem player1_id", async () => {
    const res = await createMatch({
      cookie,
      player1_id: undefined,
      player2_id: player2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 sem player2_id", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: undefined,
      match_type: "SUPER_TIE_BREAK",
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 com o mesmo jogador nos dois lados", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player1.id,
      match_type: "SUPER_TIE_BREAK",
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 com tipo de partida inválido", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "TIPO_INVALIDO",
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve criar partida Super Tie-Break com dados válidos", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "SUPER_TIE_BREAK",
    });
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data).toHaveProperty("id");
    expect(data.match_type).toBe("SUPER_TIE_BREAK");
    expect(data.status).toBe("IN_PROGRESS");
    expect(data.player1_id).toBe(player1.id);
    expect(data.player2_id).toBe(player2.id);
    expect(data.winner_id).toBeNull();

    // Deve ter 1 set com 1 game tie-break
    expect(data.sets).toHaveLength(1);
    expect(data.sets[0].tie_break).toBe(true);
    expect(data.currentGame).toBeDefined();
    expect(data.currentGame.is_tiebreak).toBe(true);
    expect(data.currentGame.player1_points).toBe(0);
    expect(data.currentGame.player2_points).toBe(0);
  });

  test("deve criar partida Normal Rápida com dados válidos", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "NORMAL_RAPIDA",
    });
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data.match_type).toBe("NORMAL_RAPIDA");
    expect(data.sets).toHaveLength(1);
    expect(data.currentGame.is_tiebreak).toBe(false);
    expect(data.currentGame.player1_points).toBe(0);
  });

  test("deve registrar o sacador inicial corretamente", async () => {
    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "RAPIDA",
      server_start_id: player2.id,
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.server_start_id).toBe(player2.id);
    expect(data.currentGame.server_id).toBe(player2.id);
  });
});

