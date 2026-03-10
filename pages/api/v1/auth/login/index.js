import {authenticationUser} from "src/services/UserService";
import {authenticationRequest} from "src/models/request/authenticationRequest";

export default async function handler(req, res) {
  try {
    const { email, password } = req.body
    const authenticationInfo = authenticationRequest({email, password})
    const user = await authenticationUser(authenticationInfo)

    res.status(200).json({ success: true, user: user })
  } catch (error) {
    if (error.type === 'credentialError') {
      res.status(401).json({ error: error.message, type: error.type })
    } else {
      res.status(500).json({ error: 'Something went wrong.' })
    }
  }
}