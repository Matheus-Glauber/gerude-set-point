import {
  searchPlayers,
  createGuestPlayer,
} from "src/repository/playerRepository";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res
        .status(400)
        .json({ error: "Informe ao menos 2 caracteres para pesquisar." });
    }
    try {
      const players = await searchPlayers(q.trim());
      return res.status(200).json(players);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao pesquisar jogadores." });
    }
  }

  if (req.method === "POST") {
    const { nickName, name, createdBy } = req.body;
    if (!nickName || !name) {
      return res
        .status(400)
        .json({ error: "Nome e apelido são obrigatórios." });
    }
    try {
      const player = await createGuestPlayer({ nickName, name, createdBy });
      return res.status(201).json(player);
    } catch (error) {
      console.error(error);
      if (error.code === "23505") {
        return res
          .status(409)
          .json({ error: "Este apelido já está em uso." });
      }
      return res.status(500).json({ error: "Erro ao criar jogador convidado." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

