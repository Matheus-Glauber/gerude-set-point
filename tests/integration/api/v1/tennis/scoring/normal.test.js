/**
 * Testa sets com pontuação normal (6 games) e a ocorrência de Tie-Break em 6-6.
 * Cobre os modos NORMAL_RAPIDA (melhor de 3) e NORMAL (melhor de 5).
 */

const { registerAndLogin } = require("../../../../../helpers/auth");
const { createGuestPlayer } = require("../../../../../helpers/players");
const {
  createMatch,
  scorePoint,
  scorePoints,
  getMatch,
} = require("../../../../../helpers/tennis");

/** Utilitário: P1 vence um game completo (4 pontos diretos) */
async function p1WinsGame(matchId, p1Id) {
  return scorePoints(matchId, p1Id, 4);
}

/** Utilitário: P2 vence um game completo (4 pontos diretos) */
async function p2WinsGame(matchId, p2Id) {
  return scorePoints(matchId, p2Id, 4);
}

describe("Scoring - Normal Rápida (melhor de 3 sets / 6 games por set)", () => {
  const suffix = `${Date.now()}`;
  let cookie;

  beforeAll(async () => {
    cookie = await registerAndLogin(`nr${suffix}`);
  }, 15000);

  test("Normal Rápida: vencer 6 games a 0 encerra o set", async () => {
    const p1 = await createGuestPlayer(`nr1a${suffix}`);
    const p2 = await createGuestPlayer(`nr1b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 vence 6 games direto (4 pontos por game)
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id);

    const state = await getMatch(mid);
    const set1 = state.sets.find((s) => s.set_number === 1);
    expect(set1.status).toBe("FINISHED");
    expect(set1.winner_id).toBe(p1.id);
    expect(set1.player1_games).toBe(6);
    expect(set1.player2_games).toBe(0);
  });

  test("Normal Rápida: precisa de 2 de vantagem para fechar (6-5 não fecha)", async () => {
    const p1 = await createGuestPlayer(`nr2a${suffix}`);
    const p2 = await createGuestPlayer(`nr2b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 wins 5, P2 wins 5 → 5-5
    for (let g = 0; g < 5; g++) await p1WinsGame(mid, p1.id);
    for (let g = 0; g < 5; g++) await p2WinsGame(mid, p2.id);

    // P1 wins 1 more → 6-5 (ainda não fechou)
    await p1WinsGame(mid, p1.id);
    let state = await getMatch(mid);
    let set1 = state.sets.find((s) => s.set_number === 1);
    expect(set1.status).toBe("IN_PROGRESS");
    expect(set1.player1_games).toBe(6);
    expect(set1.player2_games).toBe(5);

    // P1 wins 1 more → 7-5 → fecha (diff >= 2)
    await p1WinsGame(mid, p1.id);
    state = await getMatch(mid);
    set1 = state.sets.find((s) => s.set_number === 1);
    expect(set1.status).toBe("FINISHED");
    expect(set1.player1_games).toBe(7);
    expect(set1.player2_games).toBe(5);
    expect(set1.winner_id).toBe(p1.id);
  });

  test("Normal Rápida: tie-break ativado a 6-6 com is_tiebreak no game", async () => {
    const p1 = await createGuestPlayer(`nr3a${suffix}`);
    const p2 = await createGuestPlayer(`nr3b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Alternar vitórias para chegar a 6-6 NO MESMO set.
    // Se P1 vencer 6 seguidos, o set fecha 6-0 antes de P2 jogar.
    // Alternando: P1=1-0, P2=1-1, P1=2-1, P2=2-2, ..., P1=6-5, P2=6-6
    for (let g = 0; g < 6; g++) {
      await p1WinsGame(mid, p1.id);
      await p2WinsGame(mid, p2.id);
    }

    const state = await getMatch(mid);
    expect(state.currentGame.is_tiebreak).toBe(true);
    expect(state.currentSet.tie_break).toBe(true);
    expect(state.currentSet.player1_games).toBe(6);
    expect(state.currentSet.player2_games).toBe(6);
  });

  test("Normal Rápida: tie-break no set encerra com 7 pontos e 2 de vantagem", async () => {
    const p1 = await createGuestPlayer(`nr4a${suffix}`);
    const p2 = await createGuestPlayer(`nr4b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // Alternar para chegar a 6-6 no mesmo set
    for (let g = 0; g < 6; g++) {
      await p1WinsGame(mid, p1.id);
      await p2WinsGame(mid, p2.id);
    }

    // Empate: 6-6 points each in tiebreak (não pode fechar com 6x6 pois precisa de 2 adv)
    for (let i = 0; i < 6; i++) await scorePoint(mid, p1.id);
    for (let i = 0; i < 6; i++) await scorePoint(mid, p2.id);

    // 7º ponto P1 → 7-6 (não suficiente, empate em >= 7 e diff < 2)
    await scorePoint(mid, p1.id); // 7-6
    let state = await getMatch(mid);
    // Tie-break não terminou (7-6 não tem 2 adv)
    expect(state.currentSet.status).toBe("IN_PROGRESS");

    // P2 empata → 7-7
    await scorePoint(mid, p2.id);
    // P1 dois seguidos → 8-7, 9-7 → win
    await scorePoint(mid, p1.id); // 8-7
    state = await scorePoint(mid, p1.id); // 9-7 → win

    const set1 = state.sets.find((s) => s.set_number === 1);
    expect(set1.status).toBe("FINISHED");
    expect(set1.winner_id).toBe(p1.id);
  });

  test("Normal Rápida: P1 vence 2 sets → match finalizado", async () => {
    const p1 = await createGuestPlayer(`nr5a${suffix}`);
    const p2 = await createGuestPlayer(`nr5b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL_RAPIDA",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 ganha sets 1 e 2 (6 games cada)
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id);
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id);

    const state = await getMatch(mid);
    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p1.id);
    const p1Sets = state.sets.filter(
      (s) => s.status === "FINISHED" && s.winner_id === p1.id,
    ).length;
    expect(p1Sets).toBe(2);
  });
}, 120000);

describe("Scoring - Normal (melhor de 5 sets / 6 games por set)", () => {
  const suffix = `nm${Date.now()}`;
  let cookie;

  beforeAll(async () => {
    cookie = await registerAndLogin(`nm0${suffix}`);
  }, 15000);

  test("Normal: exige 3 sets para vencer (não termina em 2)", async () => {
    const p1 = await createGuestPlayer(`nm1a${suffix}`);
    const p2 = await createGuestPlayer(`nm1b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL",
    });
    const match = await res.json();
    const mid = match.id;

    // P1 wins set 1 e set 2 (6 games cada)
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id); // set 1
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id); // set 2

    // Após 2 sets NORMAL ainda não deve estar finalizado
    let state = await getMatch(mid);
    expect(state.status).toBe("IN_PROGRESS");

    // P1 wins set 3 → match finalizado
    for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id);
    state = await getMatch(mid);
    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p1.id);
  });

  test("Normal: P2 vence em 3-2 (5 sets disputados)", async () => {
    const p1 = await createGuestPlayer(`nm2a${suffix}`);
    const p2 = await createGuestPlayer(`nm2b${suffix}`);
    const res = await createMatch({
      cookie,
      player1_id: p1.id,
      player2_id: p2.id,
      match_type: "NORMAL",
    });
    const match = await res.json();
    const mid = match.id;

    await (async () => {
      for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id); // P1 wins set 1
      for (let g = 0; g < 6; g++) await p2WinsGame(mid, p2.id); // P2 wins set 2
      for (let g = 0; g < 6; g++) await p1WinsGame(mid, p1.id); // P1 wins set 3
      for (let g = 0; g < 6; g++) await p2WinsGame(mid, p2.id); // P2 wins set 4
      for (let g = 0; g < 6; g++) await p2WinsGame(mid, p2.id); // P2 wins set 5
    })();

    const state = await getMatch(mid);
    expect(state.status).toBe("FINISHED");
    expect(state.winner_id).toBe(p2.id);
    expect(state.sets).toHaveLength(5);
  });
}, 180000);

