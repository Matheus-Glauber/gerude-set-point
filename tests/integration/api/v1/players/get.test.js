const { createGuestPlayer } = require("../../../../helpers/players");

const BASE_URL = "http://localhost:3000";

describe("GET /api/v1/players - pesquisa de jogadores", () => {
  const suffix = `${Date.now()}`;

  beforeAll(async () => {
    // Cria um jogador convidado para garantir que há dados na busca
    await createGuestPlayer(`srch${suffix}`);
  }, 15000);

  test("deve retornar 400 sem parâmetro de busca", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players`);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 com menos de 2 caracteres", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/players?q=${encodeURIComponent("x")}`,
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 200 com array ao buscar termo válido", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/players?q=${encodeURIComponent("tp")}`,
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("deve retornar jogador criado ao buscar pelo apelido exato", async () => {
    const nick = `tp${`srch${suffix}`}`;
    const res = await fetch(
      `${BASE_URL}/api/v1/players?q=${encodeURIComponent(nick)}`,
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    const found = data.find((p) => p.nickName === nick);
    expect(found).toBeDefined();
    expect(found.nickName).toBe(nick);
    expect(found.name).toBe(`Test Player srch${suffix}`);
  });

  test("deve retornar array vazio para busca sem correspondência", async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/players?q=${encodeURIComponent("xyzNaoExiste999")}`,
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(0);
  });
});

