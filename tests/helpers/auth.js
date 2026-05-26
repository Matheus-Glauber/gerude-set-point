const BASE_URL = "http://localhost:3000";

async function registerTestUser(suffix) {
  const res = await fetch(`${BASE_URL}/api/v1/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nickname: `tuser${suffix}`,
      nome_completo: `Test User ${suffix}`,
      email: `test${suffix}@testmail.com`,
      senha: "TestPass123!",
      data_nascimento: "1990-01-01",
      altura: "1.80",
      peso: "75",
      genero: "Masculino",
      etnia: "Branco",
    }),
  });
  return res;
}

async function loginTestUser(suffix) {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `test${suffix}@testmail.com`,
      password: "TestPass123!",
    }),
  });
  return res.headers.get("set-cookie");
}

async function registerAndLogin(suffix) {
  await registerTestUser(suffix);
  return loginTestUser(suffix);
}

/**
 * Register a user and return both the cookie and the created user object
 * (which includes id_players).
 */
async function registerAndLoginWithUser(suffix) {
  const registerRes = await registerTestUser(suffix);
  const userData = await registerRes.json();
  const cookie = await loginTestUser(suffix);
  return { cookie, user: userData };
}

module.exports = {
  registerTestUser,
  loginTestUser,
  registerAndLogin,
  registerAndLoginWithUser,
};

