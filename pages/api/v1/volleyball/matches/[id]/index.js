import { getMatchState } from "src/services/VolleyballMatchService";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;

  try {
    const state = await getMatchState(id);
    if (!state) {
      return res.status(404).json({ error: "Partida não encontrada." });
    }
    return res.status(200).json(state);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro ao buscar partida." });
  }
}

