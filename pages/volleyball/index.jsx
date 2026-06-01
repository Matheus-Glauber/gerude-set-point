import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";
import Navbar from "src/components/Navbar";

export async function getServerSideProps({ req, res }) {
  const session = await getIronSession(req, res, sessionOptions);
  if (!session.user) {
    return { redirect: { destination: "/authentication", permanent: false } };
  }
  return { props: { user: session.user } };
}

function SetScoreBadge({ sets }) {
  const finished = (sets || []).filter((s) => s.status === "FINISHED");
  if (!finished.length) return <span className="text-gray-500 text-sm">—</span>;
  const t1 = finished.filter((s) => s.winner_team === 1).length;
  const t2 = finished.filter((s) => s.winner_team === 2).length;
  return (
    <span className="text-sm font-bold tabular-nums text-white">
      {t1}–{t2}
    </span>
  );
}

function MatchCard({ match, myPlayerId }) {
  const myTeam = (match.players || []).find((p) => p.player_id === myPlayerId)?.team_number;
  const isFinished = match.status === "FINISHED";
  const won = isFinished && match.winner_team === myTeam;
  const lost = isFinished && match.winner_team && match.winner_team !== myTeam;

  const team1Players = (match.players || []).filter((p) => p.team_number === 1);
  const team2Players = (match.players || []).filter((p) => p.team_number === 2);

  const dateStr = new Date(match.match_date).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const setsToWinLabel =
    match.sets_to_win === 1 ? "Melhor de 1" : `Melhor de ${match.sets_to_win * 2 - 1}`;

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
      <div className="flex items-start justify-between gap-4">
        {/* Teams */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-gray-500 uppercase tracking-wider">Time 1</span>
            <span className="text-sm font-medium text-emerald-300 truncate">
              {team1Players.map((p) => p.nickName).join(", ") || "—"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 uppercase tracking-wider">Time 2</span>
            <span className="text-sm font-medium text-blue-300 truncate">
              {team2Players.map((p) => p.nickName).join(", ") || "—"}
            </span>
          </div>
        </div>

        {/* Score + status */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          {isFinished ? (
            won ? (
              <span className="text-xs font-semibold px-2 py-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-400">
                Vitória 🏆
              </span>
            ) : lost ? (
              <span className="text-xs font-semibold px-2 py-1 rounded-full border border-red-400/40 bg-red-400/10 text-red-400">
                Derrota
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-1 rounded-full border border-gray-500/40 bg-gray-500/10 text-gray-400">
                Finalizada
              </span>
            )
          ) : (
            <span className="text-xs font-semibold px-2 py-1 rounded-full border border-blue-400/40 bg-blue-400/10 text-blue-400">
              Em andamento
            </span>
          )}
          <SetScoreBadge sets={match.sets} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">🏐</span>
          <span className="text-xs text-gray-500">{setsToWinLabel} · {match.points_per_set} pts</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-600">{dateStr}</span>
          {match.status === "IN_PROGRESS" && (
            <Link
              href={`/volleyball/${match.id}/score`}
              className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
            >
              Continuar →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VolleyballMatches({ user }) {
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/volleyball/matches");
      if (res.ok) {
        setMatches(await res.json());
      } else {
        setError("Erro ao carregar partidas.");
      }
    } catch {
      setError("Erro ao carregar partidas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
  }

  const myPlayerId = user.id_players;
  const winsCount = matches.filter(
    (m) =>
      m.status === "FINISHED" &&
      m.winner_team ===
        (m.players || []).find((p) => p.player_id === myPlayerId)?.team_number,
  ).length;
  const inProgressCount = matches.filter((m) => m.status === "IN_PROGRESS").length;

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="flex-1">
        <div className="absolute inset-0 bg-linear-to-br from-blue-900/10 via-gray-900 to-gray-900 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-10">
          {/* Page title */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-extrabold">
                Minhas <span className="text-blue-400">Partidas</span> 🏐
              </h2>
              <p className="text-gray-400 mt-1 text-sm">
                Histórico de todas as suas partidas de vôlei.
              </p>
            </div>
            <Link
              href="/volleyball/new"
              className="px-5 py-2.5 bg-blue-500 text-gray-900 font-bold rounded-xl hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20 text-sm shrink-0"
            >
              + Nova Partida
            </Link>
          </div>

          {/* Stats */}
          {!loading && matches.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-white">{matches.length}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total</p>
              </div>
              <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-blue-400">{winsCount}</p>
                <p className="text-xs text-gray-500 mt-0.5">Vitórias</p>
              </div>
              <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-blue-400">{inProgressCount}</p>
                <p className="text-xs text-gray-500 mt-0.5">Em andamento</p>
              </div>
            </div>
          )}

          {/* In-progress alert */}
          {!loading && inProgressCount > 0 && (
            <div className="mb-4 flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded-xl px-4 py-3 text-blue-400 text-sm">
              <span className="text-lg">⏱️</span>
              <span>
                Você tem{" "}
                <strong>
                  {inProgressCount} partida{inProgressCount > 1 ? "s" : ""}
                </strong>{" "}
                em andamento.
              </span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm mb-4">
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex justify-center items-center py-20">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && matches.length === 0 && (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🏐</div>
              <h3 className="text-xl font-bold text-gray-300 mb-2">
                Nenhuma partida encontrada
              </h3>
              <p className="text-gray-500 mb-6 text-sm">
                Você ainda não jogou nenhuma partida de vôlei. Que tal começar agora?
              </p>
              <Link
                href="/volleyball/new"
                className="inline-block px-6 py-3 bg-blue-500 text-gray-900 font-bold rounded-xl hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
              >
                🏐 Criar Primeira Partida
              </Link>
            </div>
          )}

          {/* Matches list */}
          {!loading && matches.length > 0 && (
            <div className="space-y-3">
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} myPlayerId={myPlayerId} />
              ))}
            </div>
          )}
        </div>
      </main>

      <footer className="bg-gray-950 border-t border-blue-500/30 py-6 text-center text-gray-600 text-sm">
        &copy; 2026 Gerude SetPoint
      </footer>
    </div>
  );
}

