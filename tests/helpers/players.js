const BASE_URL = "http://localhost:3000";

async function createGuestPlayer(suffix) {
  const res = await fetch(`${BASE_URL}/api/v1/players`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Test Player ${suffix}`,
      nickName: `tp${suffix}`,
    }),
  });
  return res.json();
}

module.exports = { createGuestPlayer };

