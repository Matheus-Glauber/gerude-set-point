import { useState, useEffect } from "react";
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

function Header({ user, onLogout }) {
  return (
    <header className="bg-gray-950 border-b border-emerald-500/30 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="shrink-0">
            <h1 className="text-2xl font-extrabold tracking-tight">
              <span className="text-emerald-400">Gerude</span>{" "}
              <span className="text-white">SetPoint</span>
            </h1>
          </Link>
          <nav className="hidden md:flex space-x-8">
            <Link
              href="/"
              className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
            >
              Início
            </Link>
            <Link
              href={user ? "/tennis" : "/authentication"}
              className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
            >
              Partidas
            </Link>
            <Link
              href="/ranking"
              className="text-emerald-400 font-medium border-b border-emerald-400 pb-0.5"
            >
              Ranking
            </Link>
          </nav>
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
                  onClick={onLogout}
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
  );
}

function RankingRow({ position, player }) {
  const medalColors = {
    1: "text-yellow-400",
    2: "text-gray-300",
    3: "text-amber-600",
  };
  const medalIcons = { 1: "🥇", 2: "🥈", 3: "🥉" };
  const total = player.wins + player.losses;
  const winRate = total > 0 ? Math.round((player.wins / total) * 100) : 0;

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl px-5 py-4 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/5 transition-all flex items-center gap-4">
      {/* Position */}
      <div className="w-10 shrink-0 text-center">
        {position <= 3 ? (
          <span className="text-2xl">{medalIcons[position]}</span>
        ) : (
          <span className={`text-lg font-bold ${medalColors[position] ?? "text-gray-500"}`}>
            {position}
          </span>
        )}
      </div>

      {/* Avatar */}
      <div className="w-10 h-10 shrink-0 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center font-bold text-emerald-400 text-sm">
        {player.nickName?.[0]?.toUpperCase() ?? "?"}
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white truncate">{player.nickName}</p>
        <p className="text-xs text-gray-400 truncate">{player.name}</p>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 shrink-0 text-center">
        <div>
          <p className="text-lg font-extrabold text-emerald-400">{player.wins}</p>
          <p className="text-xs text-gray-500">Vitórias</p>
        </div>
        <div>
          <p className="text-lg font-extrabold text-red-400">{player.losses}</p>
          <p className="text-xs text-gray-500">Derrotas</p>
        </div>
        <div className="hidden sm:block">
          <p className="text-lg font-extrabold text-gray-300">{winRate}%</p>
          <p className="text-xs text-gray-500">Aproveit.</p>
        </div>
      </div>
    </div>
  );
}

export default function Ranking({ user }) {
  const router = useRouter();
  const [ranking, setRanking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
  }

  useEffect(() => {
    async function fetchRanking() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/v1/players/ranking");
        if (res.ok) {
          const data = await res.json();
          setRanking(data);
        } else {
          setError("Erro ao carregar ranking.");
        }
      } catch {
        setError("Erro ao carregar ranking.");
      } finally {
        setLoading(false);
      }
    }
    fetchRanking();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <Header user={user} onLogout={handleLogout} />

      <main className="flex-1">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-900/10 via-gray-900 to-gray-900 pointer-events-none" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-10">
          {/* Page title */}
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold">
              Ranking de <span className="text-emerald-400">Jogadores</span> 🏆
            </h2>
            <p className="text-gray-400 mt-1 text-sm">
              Classificação geral com vitórias e derrotas de todos os jogadores.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm mb-4">
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex justify-center items-center py-20">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && ranking.length === 0 && (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🏆</div>
              <h3 className="text-xl font-bold text-gray-300 mb-2">
                Nenhum jogador encontrado
              </h3>
              <p className="text-gray-500 text-sm">
                Ainda não há jogadores cadastrados no sistema.
              </p>
            </div>
          )}

          {/* Table header */}
          {!loading && ranking.length > 0 && (
            <>
              <div className="grid grid-cols-[2.5rem_2.5rem_1fr_auto] items-center gap-4 px-5 mb-2">
                <span className="text-xs text-gray-500 uppercase tracking-wider text-center">#</span>
                <span />
                <span className="text-xs text-gray-500 uppercase tracking-wider">Jogador</span>
                <div className="flex items-center gap-6 text-xs text-gray-500 uppercase tracking-wider pr-0 shrink-0">
                  <span className="w-14 text-center">Vitórias</span>
                  <span className="w-14 text-center">Derrotas</span>
                  <span className="w-14 text-center hidden sm:block">Aproveit.</span>
                </div>
              </div>

              <div className="space-y-3">
                {ranking.map((player, index) => (
                  <RankingRow
                    key={player.id}
                    position={index + 1}
                    player={player}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="bg-gray-950 border-t border-emerald-500/30 py-6 text-center text-gray-600 text-sm">
        &copy; 2026 Gerude SetPoint
      </footer>
    </div>
  );
}

