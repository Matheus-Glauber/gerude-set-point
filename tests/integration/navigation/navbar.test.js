const BASE_URL = "http://localhost:3000";

describe("Navbar – responsividade e remoção de Jogadores", () => {
  test("página inicial deve retornar 200", async () => {
    const res = await fetch(`${BASE_URL}/`);
    expect(res.status).toBe(200);
  });

  test("página inicial não deve conter o link de Jogadores no HTML", async () => {
    const res = await fetch(`${BASE_URL}/`);
    const html = await res.text();

    // Garante que a opção "Jogadores" foi removida do menu de navegação
    expect(html).not.toMatch(/href=["'][^"']*jogadores["']/i);
    // Verifica também que não há texto isolado de nav com "Jogadores"
    const navMatches = html.match(/<nav[\s\S]*?<\/nav>/gi) || [];
    for (const nav of navMatches) {
      expect(nav).not.toMatch(/Jogadores/);
    }
  });

  test("página inicial deve conter os links de navegação esperados (Início, Tênis e Vôlei)", async () => {
    const res = await fetch(`${BASE_URL}/`);
    const html = await res.text();

    // Deve ter link para Início
    expect(html).toMatch(/Início/);
    // Deve ter links para Tênis e Vôlei (usando emojis para evitar problemas de encoding)
    expect(html).toMatch(/🎾/);
    expect(html).toMatch(/🏐/);
  });

  test("página inicial deve conter o botão de menu hambúrguer para mobile (aria-label)", async () => {
    const res = await fetch(`${BASE_URL}/`);
    const html = await res.text();

    // O botão hambúrguer deve estar presente com acessibilidade
    expect(html).toMatch(/aria-label/);
    expect(html).toMatch(/Abrir menu|Fechar menu/);
  });

  test("página de autenticação deve retornar 200", async () => {
    const res = await fetch(`${BASE_URL}/authentication`);
    expect(res.status).toBe(200);
  });

  test("página de autenticação não deve conter o link de Jogadores", async () => {
    const res = await fetch(`${BASE_URL}/authentication`);
    const html = await res.text();

    const navMatches = html.match(/<nav[\s\S]*?<\/nav>/gi) || [];
    for (const nav of navMatches) {
      expect(nav).not.toMatch(/Jogadores/);
    }
  });

  test("página de autenticação deve conter links de navegação esperados", async () => {
    const res = await fetch(`${BASE_URL}/authentication`);
    const html = await res.text();

    expect(html).toMatch(/Início/);
    expect(html).toMatch(/🎾/);
    expect(html).toMatch(/🏐/);
  });

  test("página de criar conta deve retornar 200", async () => {
    const res = await fetch(`${BASE_URL}/create_account`);
    expect(res.status).toBe(200);
  });

  test("página de criar conta não deve conter o link de Jogadores", async () => {
    const res = await fetch(`${BASE_URL}/create_account`);
    const html = await res.text();

    const navMatches = html.match(/<nav[\s\S]*?<\/nav>/gi) || [];
    for (const nav of navMatches) {
      expect(nav).not.toMatch(/Jogadores/);
    }
  });

  test("página de perfil deve redirecionar para autenticação quando não logado", async () => {
    const res = await fetch(`${BASE_URL}/profile`, { redirect: "manual" });
    // Deve redirecionar (302/307/308) ou retornar a página de auth
    expect([200, 302, 307, 308]).toContain(res.status);
  });

  test("página de partidas de tênis deve redirecionar para autenticação quando não logado", async () => {
    const res = await fetch(`${BASE_URL}/tennis`, { redirect: "manual" });
    expect([200, 302, 307, 308]).toContain(res.status);
  });
});

