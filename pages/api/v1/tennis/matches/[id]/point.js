import { addPoint } from "src/services/TennisMatchService";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  const { player_id } = req.body;

  if (!player_id) {
    return res.status(400).json({ error: "player_id é obrigatório." });
  }

  try {
    const state = await addPoint(id, player_id);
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

