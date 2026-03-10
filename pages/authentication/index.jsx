import { useRouter } from "next/router";
import Link from "next/link";
import { useState } from "react";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";

export async function getServerSideProps({ req, res }) {
  const session = await getIronSession(req, res, sessionOptions);
  if (session.user) {
    return {
      redirect: {
        destination: "/profile",
        permanent: false,
      },
    };
  }
  return { props: {} };
}

export default function LoginPage() {
  const router = useRouter();
  const [generalError, setGeneralError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setGeneralError("");

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    const response = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (response.ok) {
      router.push("/profile");
    } else {
      const data = await response.json().catch(() => ({}));
      setGeneralError(data.error || "Email ou senha inválidos.");
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-950 border-b border-emerald-500/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="shrink-0">
              <h1 className="text-2xl font-extrabold tracking-tight">
                <span className="text-emerald-400">Gerude</span>{" "}
                <span className="text-white">SetPoint</span>
              </h1>
            </div>

            {/* Navegação Central */}
            <nav className="hidden md:flex space-x-8">
              <Link
                href="/"
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Início
              </Link>
            </nav>

            {/* Botões de Autenticação */}
            <div className="flex items-center space-x-3">
              <Link
                href="/create_account"
                className="px-4 py-2 text-sm font-bold bg-emerald-500 text-gray-900 rounded-lg hover:bg-emerald-400 transition-all"
              >
                Criar Conta
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-emerald-900/20 via-gray-900 to-gray-900"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
            <h2 className="text-5xl sm:text-6xl font-extrabold mb-6">
              Acesse sua <span className="text-emerald-400">conta</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-xl mx-auto mb-10">
              Entre com suas credenciais para acessar a plataforma.
            </p>

            <form
              className="mx-auto max-w-lg text-left"
              onSubmit={handleSubmit}
            >
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-8">
                {/* Erro geral */}
                {generalError && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm">
                    {generalError}
                  </div>
                )}

                {/* Email */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    placeholder="seu@email.com"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  />
                </div>

                {/* Senha */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Senha
                  </label>
                  <input
                    type="password"
                    name="password"
                    placeholder="Senha"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  />
                </div>

                {/* Botão */}
                <div>
                  <button
                    type="submit"
                    className="w-full px-8 py-3 bg-emerald-500 text-gray-900 font-bold rounded-lg text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25"
                  >
                    Entrar
                  </button>
                </div>

                {/* Link para criar conta */}
                <p className="text-center text-gray-400 text-sm">
                  Não tem uma conta?{" "}
                  <Link
                    href="/create_account"
                    className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
                  >
                    Criar conta
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
