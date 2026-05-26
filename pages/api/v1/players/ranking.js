import { getPlayersRanking } from "src/repository/playerRepository";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const ranking = await getPlayersRanking();
    return res.status(200).json(ranking);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro ao buscar ranking." });
  }
}

