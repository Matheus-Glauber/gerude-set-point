import { createMatch, listMatches } from "src/services/VolleyballMatchService";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";

export default async function handler(req, res) {
  const session = await getIronSession(req, res, sessionOptions);
  if (!session.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  // ── GET: listar partidas do usuário ──────────────────────────────────────
  if (req.method === "GET") {
    try {
      const matches = await listMatches(session.user.id_players);
      return res.status(200).json(matches);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao buscar partidas." });
    }
  }

  // ── POST: criar nova partida ─────────────────────────────────────────────
  if (req.method === "POST") {
    const {
      team1_player_ids,
      team2_player_ids,
      sets_to_win,
      points_per_set,
      deciding_set_points,
      serving_team_start,
    } = req.body;

    if (!Array.isArray(team1_player_ids) || team1_player_ids.length === 0) {
      return res.status(400).json({ error: "Time 1 precisa de ao menos um jogador." });
    }
    if (!Array.isArray(team2_player_ids) || team2_player_ids.length === 0) {
      return res.status(400).json({ error: "Time 2 precisa de ao menos um jogador." });
    }
    if (team1_player_ids.length !== team2_player_ids.length) {
      return res.status(400).json({ error: "Os times devem ter o mesmo número de jogadores." });
    }

    const allIds = [...team1_player_ids, ...team2_player_ids];
    if (new Set(allIds).size !== allIds.length) {
      return res.status(400).json({ error: "Um jogador não pode estar nos dois times." });
    }

    const parsedSetsToWin = parseInt(sets_to_win, 10) || 2;
    if (![1, 2, 3].includes(parsedSetsToWin)) {
      return res.status(400).json({ error: "sets_to_win deve ser 1, 2 ou 3." });
    }

    try {
      const state = await createMatch({
        team1_player_ids,
        team2_player_ids,
        sets_to_win: parsedSetsToWin,
        points_per_set: parseInt(points_per_set, 10) || 25,
        deciding_set_points: parseInt(deciding_set_points, 10) || 15,
        serving_team_start: parseInt(serving_team_start, 10) || 1,
        created_by: session.user.nickname,
      });
      return res.status(201).json(state);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao criar partida." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

