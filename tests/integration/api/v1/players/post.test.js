const BASE_URL = "http://localhost:3000";

describe("POST /api/v1/players - criação de jogador convidado", () => {
  const suffix = `${Date.now()}`;

  test("deve retornar 400 sem nickName", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Sem Apelido" }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve retornar 400 sem name", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickName: `noname${suffix}` }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty("error");
  });

  test("deve criar jogador convidado com dados válidos", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `Convidado Test ${suffix}`,
        nickName: `guest${suffix}`,
      }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data).toHaveProperty("id");
    expect(data.nickName).toBe(`guest${suffix}`);
    expect(data.name).toBe(`Convidado Test ${suffix}`);
    expect(data.is_guest).toBe(true);
  });

  test("deve retornar 409 ao criar convidado com apelido duplicado", async () => {
    const nick = `dupguest${suffix}`;

    // Primeiro create – deve funcionar
    const first = await fetch(`${BASE_URL}/api/v1/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Dup Player", nickName: nick }),
    });
    expect(first.status).toBe(201);

    // Segundo create com mesmo nick – deve conflitar
    const second = await fetch(`${BASE_URL}/api/v1/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Dup Player 2", nickName: nick }),
    });
    expect(second.status).toBe(409);
    const data = await second.json();
    expect(data).toHaveProperty("error");
  });
});

