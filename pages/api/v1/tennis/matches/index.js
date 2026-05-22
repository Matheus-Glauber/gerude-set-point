import { createMatch, MATCH_CONFIGS } from "src/services/TennisMatchService";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = await getIronSession(req, res, sessionOptions);
  if (!session.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  const { player1_id, player2_id, match_type, match_format, server_start_id } =
    req.body;

  if (!player1_id || !player2_id) {
    return res.status(400).json({ error: "Os dois jogadores são obrigatórios." });
  }
  if (player1_id === player2_id) {
    return res
      .status(400)
      .json({ error: "Os jogadores devem ser diferentes." });
  }
  if (!MATCH_CONFIGS[match_type]) {
    return res.status(400).json({ error: "Tipo de partida inválido." });
  }

  try {
    const state = await createMatch({
      player1_id,
      player2_id,
      match_type,
      match_format: match_format || "SINGLES",
      server_start_id: server_start_id || player1_id,
      created_by: session.user.nickname,
    });

    return res.status(201).json(state);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro ao criar partida." });
  }
}

