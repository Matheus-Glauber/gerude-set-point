import { createUser as createUserRepository } from "../repository/userRepository";
import { createPlayer as createPlayerRepository} from "../repository/playerRepository";
import { User } from "../models/User";
import {Player} from "../models/Player";

async function createUser(userRequest) {
  const createdBy = userRequest.created_by || "gerude-set-point";

  const player = Player({
    nickName: userRequest.nickname,
    name: userRequest.full_name,
    dateOfBirth: userRequest.birth_date,
    height: userRequest.height,
    weight: userRequest.weight,
    gender: userRequest.gender,
    ethnicity: userRequest.ethnicity,
    createdBy,
    auditObservations: userRequest.auditObservations,
  })

  const playerResult = await createPlayerRepository(player);

  const user = User({
    email: userRequest.email,
    password: userRequest.password,
    nickname: userRequest.nickname,
    createdBy,
    id_players: playerResult.id,
    auditObservations: userRequest.auditObservations,
  });

  return await createUserRepository(user);
}

export { createUser };
