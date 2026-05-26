import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { getIronSession } from "iron-session";
import { sessionOptions } from "src/lib/session";

export async function getServerSideProps({ req, res }) {
  const session = await getIronSession(req, res, sessionOptions);
  if (!session.user) {
    return { redirect: { destination: "/authentication", permanent: false } };
  }
  return { props: { user: session.user } };
}

const MATCH_TYPE_LABELS = {
  SUPER_TIE_BREAK: { label: "Super Tie-Break", icon: "⚡" },
  RAPIDA: { label: "Rápida", icon: "🏃" },
  NORMAL_RAPIDA: { label: "Normal Rápida", icon: "🎾" },
  NORMAL: { label: "Normal", icon: "🏆" },
};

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
              href="/tennis"
              className="text-emerald-400 font-medium border-b border-emerald-400 pb-0.5"
            >
              Partidas
            </Link>
            <Link
              href="/ranking"
              className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
            >
              Ranking
            </Link>
          </nav>
          <div className="flex items-center space-x-3">
            {user && (
              <>
                <span className="text-emerald-400 text-sm font-medium hidden sm:block">
                  {user.nickname}
                </span>
                <button
                  onClick={onLogout}
                  className="px-4 py-2 text-sm font-medium text-red-400 border border-red-400/50 rounded-lg hover:bg-red-400/10 transition-all"
                >
                  Sair
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function ResultBadge({ match, myPlayerId }) {
  if (match.status === "IN_PROGRESS") {
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded-full border border-blue-400/40 bg-blue-400/10 text-blue-400">
        Em andamento
      </span>
    );
  }
  if (!match.winner_id) {
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded-full border border-gray-500/40 bg-gray-500/10 text-gray-400">
        Finalizada
      </span>
    );
  }
  if (match.winner_id === myPlayerId) {
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-400">
        Vitória 🏆
      </span>
    );
  }
  return (
    <span className="text-xs font-semibold px-2 py-1 rounded-full border border-red-400/40 bg-red-400/10 text-red-400">
      Derrota
    </span>
  );
}

function ScoreSummary({ match, myPlayerId }) {
  const finishedSets = (match.sets || []).filter((s) => s.status === "FINISHED");
  if (finishedSets.length === 0) return <span className="text-gray-500 text-sm">—</span>;

  const iAmPlayer1 = match.player1_id === myPlayerId;
  return (
    <div className="flex gap-1.5 items-center">
      {finishedSets.map((s) => {
        const myGames = iAmPlayer1 ? s.player1_games : s.player2_games;
        const oppGames = iAmPlayer1 ? s.player2_games : s.player1_games;
        const iWon = s.winner_id === myPlayerId;
        return (
          <span
            key={s.id}
            className={`text-sm font-bold tabular-nums ${
              iWon ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {myGames}–{oppGames}
          </span>
        );
      })}
    </div>
  );
}

function MatchCard({ match, myPlayerId }) {
  const opponent =
    match.player1_id === myPlayerId ? match.player2 : match.player1;
  const matchType = MATCH_TYPE_LABELS[match.match_type] || {
    label: match.match_type,
    icon: "🎾",
  };
  const dateStr = new Date(match.match_date).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
      <div className="flex items-start justify-between gap-4">
        {/* Opponent */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center font-bold text-blue-400 text-sm">
            {opponent?.nickName?.[0]?.toUpperCase() || "?"}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-white truncate">
              {opponent?.nickName ?? "—"}
            </p>
            <p className="text-xs text-gray-400 truncate">{opponent?.name}</p>
          </div>
        </div>

        {/* Score + badge */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <ResultBadge match={match} myPlayerId={myPlayerId} />
          <ScoreSummary match={match} myPlayerId={myPlayerId} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{matchType.icon}</span>
          <span className="text-xs text-gray-500">{matchType.label}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-600">{dateStr}</span>
          {match.status === "IN_PROGRESS" && (
            <Link
              href={`/tennis/${match.id}/score`}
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

function FiltersPanel({ filters, onChange, players, loadingPlayers, onOpponentSearch }) {
  return (
    <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-5 mb-6">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
        Filtros
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Date from */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">De</label>
          <input
            type="date"
            value={filters.date_from}
            onChange={(e) => onChange({ ...filters, date_from: e.target.value })}
            className="block w-full rounded-lg bg-white/5 px-3 py-2 text-white text-sm outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 transition-all [color-scheme:dark]"
          />
        </div>

        {/* Date to */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">Até</label>
          <input
            type="date"
            value={filters.date_to}
            onChange={(e) => onChange({ ...filters, date_to: e.target.value })}
            className="block w-full rounded-lg bg-white/5 px-3 py-2 text-white text-sm outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 transition-all [color-scheme:dark]"
          />
        </div>

        {/* Opponent */}
        <div className="relative">
          <label className="block text-xs text-gray-500 mb-1">Adversário</label>
          <input
            type="text"
            placeholder="Buscar adversário…"
            value={filters._opponentQuery ?? ""}
            onChange={(e) =>
              onChange({ ...filters, _opponentQuery: e.target.value })
            }
            onKeyDown={(e) => e.key === "Enter" && onOpponentSearch(filters._opponentQuery)}
            className="block w-full rounded-lg bg-white/5 px-3 py-2 text-white text-sm placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 transition-all"
          />
          {loadingPlayers && (
            <div className="absolute right-3 top-8 w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          )}
          {players.length > 0 && (
            <div className="absolute z-10 top-full mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg overflow-hidden max-h-40 overflow-y-auto">
              {players.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    onChange({
                      ...filters,
                      opponent_id: p.id,
                      _opponentQuery: p.nickName,
                      _opponentLabel: p.nickName,
                    });
                    onOpponentSearch("");
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-gray-700 transition-colors border-b border-gray-700 last:border-0"
                >
                  <span className="font-medium">{p.nickName}</span>
                  <span className="text-gray-400 text-xs ml-2">{p.name}</span>
                </button>
              ))}
            </div>
          )}
          {filters.opponent_id && (
            <button
              onClick={() =>
                onChange({
                  ...filters,
                  opponent_id: "",
                  _opponentQuery: "",
                  _opponentLabel: "",
                })
              }
              className="absolute right-3 top-7 text-gray-500 hover:text-red-400 text-xs mt-0.5"
            >
              ✕
            </button>
          )}
        </div>

        {/* Result */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">Resultado</label>
          <select
            value={filters.result}
            onChange={(e) => onChange({ ...filters, result: e.target.value })}
            className="block w-full rounded-lg bg-gray-800 px-3 py-2 text-white text-sm outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 transition-all"
          >
            <option value="">Todos</option>
            <option value="won">Vitórias</option>
            <option value="lost">Derrotas</option>
          </select>
        </div>
      </div>

      {/* Clear filters */}
      {(filters.date_from ||
        filters.date_to ||
        filters.opponent_id ||
        filters.result) && (
        <button
          onClick={() =>
            onChange({
              date_from: "",
              date_to: "",
              opponent_id: "",
              result: "",
              _opponentQuery: "",
            })
          }
          className="mt-4 text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          Limpar filtros ✕
        </button>
      )}
    </div>
  );
}

export default function TennisMatches({ user }) {
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    date_from: "",
    date_to: "",
    opponent_id: "",
    result: "",
    _opponentQuery: "",
  });
  const [opponentResults, setOpponentResults] = useState([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);

  const fetchMatches = useCallback(async (f) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (f.date_from) params.set("date_from", f.date_from);
      if (f.date_to) params.set("date_to", f.date_to);
      if (f.opponent_id) params.set("opponent_id", f.opponent_id);
      if (f.result) params.set("result", f.result);

      const res = await fetch(
        `/api/v1/tennis/matches${params.toString() ? `?${params}` : ""}`,
      );
      if (res.ok) {
        const data = await res.json();
        setMatches(data);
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
    fetchMatches(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.date_from, filters.date_to, filters.opponent_id, filters.result]);

  const handleOpponentSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setOpponentResults([]);
      return;
    }
    setLoadingPlayers(true);
    try {
      const res = await fetch(`/api/v1/players?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setOpponentResults(data);
      }
    } finally {
      setLoadingPlayers(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => handleOpponentSearch(filters._opponentQuery),
      300,
    );
    return () => clearTimeout(timer);
  }, [filters._opponentQuery, handleOpponentSearch]);

  // Hide dropdown on click outside
  useEffect(() => {
    function handleClick() {
      setOpponentResults([]);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
  }

  const myPlayerId = user.id_players;

  const winsCount = matches.filter(
    (m) => m.status === "FINISHED" && m.winner_id === myPlayerId,
  ).length;
  const lossesCount = matches.filter(
    (m) => m.status === "FINISHED" && m.winner_id && m.winner_id !== myPlayerId,
  ).length;
  const inProgressCount = matches.filter((m) => m.status === "IN_PROGRESS").length;

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <Header user={user} onLogout={handleLogout} />

      <main className="flex-1">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-900/10 via-gray-900 to-gray-900 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-10">
          {/* Page title */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-extrabold">
                Minhas <span className="text-emerald-400">Partidas</span> 🎾
              </h2>
              <p className="text-gray-400 mt-1 text-sm">
                Histórico de todas as suas partidas de tênis.
              </p>
            </div>
            <Link
              href="/tennis/new"
              className="px-5 py-2.5 bg-emerald-500 text-gray-900 font-bold rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 text-sm shrink-0"
            >
              + Nova Partida
            </Link>
          </div>

          {/* Stats */}
          {!loading && matches.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-white">
                  {matches.length}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Total</p>
              </div>
              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-emerald-400">
                  {winsCount}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Vitórias</p>
              </div>
              <div className="bg-red-500/5 border border-red-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-2xl font-extrabold text-red-400">
                  {lossesCount}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Derrotas</p>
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

          {/* Filters */}
          <div onClick={(e) => e.stopPropagation()}>
            <FiltersPanel
              filters={filters}
              onChange={setFilters}
              players={opponentResults}
              loadingPlayers={loadingPlayers}
              onOpponentSearch={handleOpponentSearch}
            />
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
          {!loading && !error && matches.length === 0 && (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🎾</div>
              <h3 className="text-xl font-bold text-gray-300 mb-2">
                Nenhuma partida encontrada
              </h3>
              <p className="text-gray-500 mb-6 text-sm">
                {filters.date_from ||
                filters.date_to ||
                filters.opponent_id ||
                filters.result
                  ? "Tente ajustar os filtros para ver mais resultados."
                  : "Você ainda não jogou nenhuma partida. Que tal começar agora?"}
              </p>
              {!filters.date_from &&
                !filters.date_to &&
                !filters.opponent_id &&
                !filters.result && (
                  <Link
                    href="/tennis/new"
                    className="inline-block px-6 py-3 bg-emerald-500 text-gray-900 font-bold rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
                  >
                    🎾 Criar Primeira Partida
                  </Link>
                )}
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

      <footer className="bg-gray-950 border-t border-emerald-500/30 py-6 text-center text-gray-600 text-sm">
        &copy; 2026 Gerude SetPoint
      </footer>
    </div>
  );
}

