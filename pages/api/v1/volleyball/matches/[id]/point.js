import { addPoint, EVENT_TYPES } from "src/services/VolleyballMatchService";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  const { scoring_team, player_id, event_type } = req.body;

  const team = parseInt(scoring_team, 10);
  if (team !== 1 && team !== 2) {
    return res.status(400).json({ error: "scoring_team deve ser 1 ou 2." });
  }

  if (event_type && !EVENT_TYPES.includes(event_type)) {
    return res
      .status(400)
      .json({ error: `event_type inválido. Use: ${EVENT_TYPES.join(", ")}.` });
  }

  try {
    const state = await addPoint(id, team, player_id || null, event_type || "OTHER");
    return res.status(200).json(state);
  } catch (error) {
    console.error(error);
    if (error.message === "Match is already finished") {
      return res.status(409).json({ error: "A partida já foi finalizada." });
    }
    if (error.message === "Match not found") {
      return res.status(404).json({ error: "Partida não encontrada." });
    }
    return res.status(500).json({ error: "Erro ao registrar ponto." });
  }
}

