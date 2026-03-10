import { getIronSession } from "iron-session";
import { authenticationUser } from "src/services/UserService";
import { authenticationRequest } from "src/models/request/authenticationRequest";
import { sessionOptions } from "src/lib/session";

export default async function handler(req, res) {
  try {
    const { email, password } = req.body;
    const authenticationInfo = authenticationRequest({ email, password });
    const user = await authenticationUser(authenticationInfo);

    const session = await getIronSession(req, res, sessionOptions);
    session.user = {
      id: user.id,
      email: user.email,
      nickname: user.nickname,
      id_players: user.id_players,
      createdAt: user.createdAt,
      createdBy: user.createdBy,
    };
    await session.save();

    res.status(200).json({ success: true });
  } catch (error) {
    if (error.type === "credentialError") {
      res.status(401).json({ error: error.message, type: error.type });
    } else {
      res.status(500).json({ error: "Something went wrong." });
    }
  }
}