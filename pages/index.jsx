import Link from "next/link";
import { useRouter } from "next/router";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";

export async function getServerSideProps({ req, res }) {
  const session = await getIronSession(req, res, sessionOptions);
  return {
    props: { user: session.user ?? null },
  };
}

function Home({ user }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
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
              <a
                href="#"
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Início
              </a>
              <Link
                href={user ? "/tennis" : "/authentication"}
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Partidas
              </Link>
              <a
                href="#"
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Jogadores
              </a>
              <a
                href="#"
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Ranking
              </a>
            </nav>

            {/* Botões de Autenticação */}
            <div className="flex items-center space-x-3">
              {user ? (
                <>
                  <Link
                    href="/profile"
                    className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-400 rounded-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
                  >
                    {user.nickname}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 text-sm font-medium text-red-400 border border-red-400/50 rounded-lg hover:bg-red-400/10 transition-all"
                  >
                    Sair
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/authentication"
                    className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-400 rounded-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
                  >
                    Entrar
                  </Link>
                  <Link
                    href="/create_account"
                    className="px-4 py-2 text-sm bg-emerald-500 text-gray-900 rounded-lg hover:bg-emerald-400 transition-all font-bold"
                  >
                    Criar Conta
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Body / Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-emerald-900/20 via-gray-900 to-gray-900"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
            <h2 className="text-5xl sm:text-6xl font-extrabold mb-6">
              Gerencie suas <span className="text-emerald-400">partidas</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-10">
              O Gerude SetPoint é o seu sistema completo para organizar e
              gerenciar partidas esportivas. Cadastre jogadores, monte times,
              registre resultados e acompanhe o ranking dos seus campeonatos.
            </p>
            {!user && (
              <Link
                href="/create_account"
                className="px-8 py-3 bg-emerald-500 text-gray-900 font-bold rounded-lg text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25"
              >
                Comece Agora
              </Link>
            )}
          </div>
        </section>

        {/* Modalidades */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <h3 className="text-3xl font-bold text-center mb-4">
            Modalidades <span className="text-emerald-400">Suportadas</span>
          </h3>
          <p className="text-gray-400 text-center mb-12 max-w-2xl mx-auto">
            Organize partidas das principais modalidades esportivas com
            facilidade e praticidade.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Tênis */}
            <Link
              href={user ? "/tennis/new" : "/authentication"}
              className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 transition-all block"
            >
              <div className="text-5xl mb-4">🎾</div>
              <h4 className="text-xl font-bold mb-2">Tênis</h4>
              <p className="text-gray-400 text-sm">
                Sets, games e tie-breaks. Controle completo das suas partidas de
                tênis.
              </p>
              <span className="inline-block mt-3 text-xs text-emerald-400 border border-emerald-400/30 rounded-full px-3 py-1">
                Nova partida →
              </span>
            </Link>

            {/* Vôlei */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 transition-all">
              <div className="text-5xl mb-4">🏐</div>
              <h4 className="text-xl font-bold mb-2">Vôlei</h4>
              <p className="text-gray-400 text-sm">
                Gerencie partidas de vôlei de quadra e de praia com placar em
                tempo real.
              </p>
            </div>

            {/* Futsal */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 transition-all">
              <div className="text-5xl mb-4">⚽</div>
              <h4 className="text-xl font-bold mb-2">Futsal</h4>
              <p className="text-gray-400 text-sm">
                Organize campeonatos de futsal com controle de gols, faltas e
                cartões.
              </p>
            </div>

            {/* Futebol Society */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 text-center hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 transition-all">
              <div className="text-5xl mb-4">🏟️</div>
              <h4 className="text-xl font-bold mb-2">Futebol Society</h4>
              <p className="text-gray-400 text-sm">
                Monte times, escale jogadores e registre os resultados dos seus
                rachas.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-950 border-t border-emerald-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="mb-4 md:mb-0">
              <h2 className="text-lg font-bold">
                <span className="text-emerald-400">Gerude</span>{" "}
                <span className="text-white">SetPoint</span>
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Seu gerenciador de partidas esportivas.
              </p>
            </div>
            <div className="text-gray-500 text-sm text-center md:text-right">
              <p>&copy; 2026 Gerude SetPoint. Todos os direitos reservados.</p>
              <p className="mt-1">
                Feito com <span className="text-emerald-400">&hearts;</span>{" "}
                para o esporte.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
