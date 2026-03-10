import { createUser } from "src/services/UserService";
import { userRequest } from "src/models/request/userRequest";
import passwordService from "src/services/passwordService";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      nickname,
      nome_completo,
      email,
      senha,
      data_nascimento,
      altura,
      peso,
      genero,
      etnia,
      created_by,
    } = req.body;

    const hashedPassword = await passwordService.hashPassword(senha);

    const requestBody = userRequest({
      nickname,
      full_name: nome_completo,
      email,
      password: hashedPassword,
      birth_date: data_nascimento,
      height: altura,
      weight: peso,
      gender: genero,
      ethnicity: etnia,
      created_by,
    });
    const user = await createUser(requestBody);

    return res.status(201).json(user);
  } catch (error) {
    console.error(error);

    // PostgreSQL unique violation code
    if (error.code === "23505") {
      if (error.constraint && error.constraint.includes("email")) {
        return res
          .status(409)
          .json({ field: "email", error: "Este e-mail já está cadastrado." });
      }
      if (
        error.constraint &&
        (error.constraint.includes("nickname") ||
          error.constraint.includes("nickName"))
      ) {
        return res
          .status(409)
          .json({
            field: "nickname",
            error: "Este nome de usuário já está em uso.",
          });
      }
      return res.status(409).json({ error: "Dados duplicados." });
    }

    return res.status(500).json({ error: "Erro ao criar usuário." });
  }
}
