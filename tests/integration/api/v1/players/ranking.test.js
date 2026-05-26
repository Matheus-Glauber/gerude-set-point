const { registerAndLogin } = require("../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../helpers/players");
const { createMatch } = require("../../../../helpers/tennis");

const BASE_URL = "http://localhost:3000";

describe("GET /api/v1/players/ranking - ranking de jogadores", () => {
  const suffix = `${Date.now()}`;
  let player1;
  let player2;

  beforeAll(async () => {
    const cookie = await registerAndLogin(`rkusr${suffix}`);
    player1 = await createGuestPlayer(`rk1${suffix}`);
    player2 = await createGuestPlayer(`rk2${suffix}`);

    // Cria uma partida entre os jogadores para popular as estatísticas
    await createMatch({
      cookie,
      player1_id: player1.id,
      player2_id: player2.id,
      match_type: "SUPER_TIE_BREAK",
    });
  }, 20000);

  test("deve retornar 200 com array de jogadores", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players/ranking`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("deve retornar jogadores com campos nickName, name, wins e losses", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players/ranking`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.length).toBeGreaterThan(0);

    const player = data[0];
    expect(player).toHaveProperty("id");
    expect(player).toHaveProperty("nickName");
    expect(player).toHaveProperty("name");
    expect(player).toHaveProperty("wins");
    expect(player).toHaveProperty("losses");
    expect(typeof player.wins).toBe("number");
    expect(typeof player.losses).toBe("number");
  });

  test("deve retornar os jogadores criados no ranking", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players/ranking`);
    expect(res.status).toBe(200);
    const data = await res.json();

    const found1 = data.find((p) => p.id === player1.id);
    const found2 = data.find((p) => p.id === player2.id);

    expect(found1).toBeDefined();
    expect(found2).toBeDefined();
    expect(found1.nickName).toBe(player1.nickName);
    expect(found2.nickName).toBe(player2.nickName);
  });

  test("deve retornar wins e losses como números não negativos", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players/ranking`);
    const data = await res.json();

    data.forEach((player) => {
      expect(player.wins).toBeGreaterThanOrEqual(0);
      expect(player.losses).toBeGreaterThanOrEqual(0);
    });
  });

  test("deve retornar 405 para método não permitido", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players/ranking`, {
      method: "POST",
    });
    expect(res.status).toBe(405);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });
});

