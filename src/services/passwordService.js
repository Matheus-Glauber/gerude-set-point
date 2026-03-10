import bycrypt from "bcryptjs";

const SALT_ROUNDS = 10;

async function hashPassword(password) {
  return await bycrypt.hash(password, SALT_ROUNDS);
}

async function comparePassword(password, hashedPassword) {
  return await bycrypt.compare(password, hashedPassword);
}

export default { hashPassword, comparePassword };
