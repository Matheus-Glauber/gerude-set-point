const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const { createMatch, getMatch } = require("../../../../../helpers/tennis");

const BASE_URL = "http://localhost:3000";

describe("GET /api/v1/tennis/matches/[id] - estado da partida", () => {
  const suffix = `${Date.now()}`;
  let cookie;
  let player1;
  let player2;
  let matchId;

  beforeAll(async () => {
    cookie = await registerAndLogin(`mget${suffix}`);
    player1 = await createGuestPlayer(`mg1${suffix}`);
    player2 = await createGuestPlayer(`mg2${suffix}`);

    const res = await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const data = await res.json();
    matchId = data.id;
  }, 20000);

  test("deve retornar 404 para ID inexistente", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/tennis/matches/00000000-0000-0000-0000-000000000000`,
    );
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 200 com estrutura completa da partida", async () => {
    const data = await getMatch(matchId);

    expect(data).toHaveProperty("id", matchId);
    expect(data).toHaveProperty("match_type", "NORMAL_RAPIDA");
    expect(data).toHaveProperty("status", "IN_PROGRESS");
    expect(data).toHaveProperty("player1_id", player1.id);
    expect(data).toHaveProperty("player2_id", player2.id);
    expect(data).toHaveProperty("winner_id", null);
  });

  test("deve retornar informações completas dos jogadores", async () => {
    const data = await getMatch(matchId);

    expect(data.player1).toBeDefined();
    expect(data.player1.id).toBe(player1.id);
    expect(data.player1.nickName).toBe(`tp${`mg1${suffix}`}`);

    expect(data.player2).toBeDefined();
    expect(data.player2.id).toBe(player2.id);
    expect(data.player2.nickName).toBe(`tp${`mg2${suffix}`}`);
  });

  test("deve retornar sets, currentSet e currentGame", async () => {
    const data = await getMatch(matchId);

    expect(Array.isArray(data.sets)).toBe(true);
    expect(data.sets.length).toBeGreaterThanOrEqual(1);

    expect(data.currentSet).toBeDefined();
    expect(data.currentSet.set_number).toBe(1);
    expect(data.currentSet.player1_games).toBe(0);
    expect(data.currentSet.player2_games).toBe(0);
    expect(data.currentSet.status).toBe("IN_PROGRESS");

    expect(data.currentGame).toBeDefined();
    expect(data.currentGame.game_number).toBe(1);
    expect(data.currentGame.player1_points).toBe(0);
    expect(data.currentGame.player2_points).toBe(0);
    expect(data.currentGame.status).toBe("IN_PROGRESS");
  });

  test("deve retornar totalGamesPlayed e shouldSwitchSides", async () => {
    const data = await getMatch(matchId);

    expect(data).toHaveProperty("totalGamesPlayed", 0);
    expect(data).toHaveProperty("shouldSwitchSides", false);
  });
});

