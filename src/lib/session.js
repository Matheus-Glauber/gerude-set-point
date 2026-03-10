export const sessionOptions = {
  password: process.env.SESSION_SECRET,
  cookieName: "gerude-setpoint-session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  },
};

