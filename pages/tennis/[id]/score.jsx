import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

// ── Tennis display helpers ──────────────────────────────────────────────────

const MATCH_TYPE_LABELS = {
  SUPER_TIE_BREAK: "Super Tie-Break",
  RAPIDA: "Rápida",
  NORMAL_RAPIDA: "Normal Rápida",
  NORMAL: "Normal",
};

function displayPoints(raw, opponentRaw, isTiebreak = false) {
  if (isTiebreak) return String(raw);
  if (raw >= 3 && opponentRaw >= 3) {
    if (raw === opponentRaw) return "40"; // deuce
    if (raw > opponentRaw) return "Adv";
    return ""; // opponent has advantage
  }
  return ["0", "15", "30", "40"][Math.min(raw, 3)] ?? String(raw);
}

function getStatusLabel(raw, opponentRaw, isTiebreak) {
  if (isTiebreak) return null;
  if (raw >= 3 && opponentRaw >= 3) {
    if (raw === opponentRaw) return "Deuce";
    return null;
  }
  return null;
}

// ── Sub-components ──────────────────────────────────────────────────────────

function SetHistory({ sets, player1, player2 }) {
  if (!sets || sets.length === 0) return null;
  const finished = sets.filter((s) => s.status === "FINISHED");
  if (finished.length === 0) return null;

  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
      <h4 className="text-xs uppercase tracking-widest text-gray-500 mb-3">
        Histórico de Sets
      </h4>
      <div className="space-y-2">
        {finished.map((s) => {
          const p1Won = s.winner_id === player1.id;
          return (
            <div
              key={s.id}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-gray-400 w-12">Set {s.set_number}</span>
              <div className="flex items-center gap-3 flex-1 justify-center">
                <span
                  className={`font-bold text-lg w-6 text-center ${p1Won ? "text-emerald-400" : "text-gray-300"}`}
                >
                  {s.player1_games}
                </span>
                <span className="text-gray-600">–</span>
                <span
                  className={`font-bold text-lg w-6 text-center ${!p1Won ? "text-emerald-400" : "text-gray-300"}`}
                >
                  {s.player2_games}
                </span>
              </div>
              {s.tie_break && (
                <span className="text-xs text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded px-1 ml-2">
                  TB
                </span>
              )}
              <span
                className={`text-xs ml-2 px-2 py-0.5 rounded border ${
                  p1Won
                    ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/30"
                    : "text-blue-400 bg-blue-400/10 border-blue-400/30"
                }`}
              >
                {p1Won ? player1.nickName : player2.nickName}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchWinnerBanner({ winner, onNewMatch }) {
  return (
    <div className="bg-emerald-500/10 border-2 border-emerald-500/50 rounded-2xl p-8 text-center">
      <div className="text-6xl mb-4">🏆</div>
      <h2 className="text-3xl font-extrabold text-emerald-400 mb-2">
        {winner.nickName} venceu!
      </h2>
      <p className="text-gray-400 mb-6">Parabéns ao vencedor!</p>
      <div className="flex gap-3 justify-center">
        <button
          onClick={onNewMatch}
          className="px-6 py-2.5 bg-emerald-500 text-gray-900 font-bold rounded-xl hover:bg-emerald-400 transition-all"
        >
          Nova Partida
        </button>
        <Link
          href="/"
          className="px-6 py-2.5 border border-gray-600 text-gray-300 font-bold rounded-xl hover:border-gray-500 transition-all"
        >
          Início
        </Link>
      </div>
    </div>
  );
}

// ── Main page ───────────────────────────────────────────────────────────────

export default function ScorePage() {
  const router = useRouter();
  const { id } = router.query;

  const [matchState, setMatchState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(null); // 'player1' | 'player2'
  const [error, setError] = useState("");

  const fetchState = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`/api/v1/tennis/matches/${id}`);
      if (res.ok) {
        setMatchState(await res.json());
      } else {
        setError("Partida não encontrada.");
      }
    } catch {
      setError("Erro ao carregar partida.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  async function handlePoint(playerId) {
    if (scoring || matchState?.status === "FINISHED") return;
    setScoring(playerId);
    setError("");
    try {
      const res = await fetch(`/api/v1/tennis/matches/${id}/point`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId }),
      });
      if (res.ok) {
        setMatchState(await res.json());
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao registrar ponto.");
      }
    } finally {
      setScoring(null);
    }
  }

  // ── Loading state ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-900 text-white items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-400">Carregando partida…</p>
      </div>
    );
  }

  if (error && !matchState) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-900 text-white items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <Link href="/" className="text-emerald-400 hover:underline">
          Voltar ao início
        </Link>
      </div>
    );
  }

  if (!matchState) return null;

  const { player1, player2, currentSet, currentGame, sets, shouldSwitchSides } =
    matchState;

  // ── Compute sets count ─────────────────────────────────────────────────
  const p1Sets = (sets || []).filter(
    (s) => s.status === "FINISHED" && s.winner_id === player1.id,
  ).length;
  const p2Sets = (sets || []).filter(
    (s) => s.status === "FINISHED" && s.winner_id === player2.id,
  ).length;

  // ── Points display ─────────────────────────────────────────────────────
  const p1PointsDisplay = currentGame
    ? displayPoints(
        currentGame.player1_points,
        currentGame.player2_points,
        currentGame.is_tiebreak,
      )
    : "–";
  const p2PointsDisplay = currentGame
    ? displayPoints(
        currentGame.player2_points,
        currentGame.player1_points,
        currentGame.is_tiebreak,
      )
    : "–";

  const statusLabel = currentGame
    ? getStatusLabel(
        currentGame.player1_points,
        currentGame.player2_points,
        currentGame.is_tiebreak,
      )
    : null;

  const serverId = currentGame?.server_id;
  const matchFinished = matchState.status === "FINISHED";
  const matchTypeLabel = MATCH_TYPE_LABELS[matchState.match_type] || matchState.match_type;

  const currentSetNumber = currentSet?.set_number ?? (sets?.length ?? 0);

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-950 border-b border-emerald-500/30 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <Link href="/" className="shrink-0">
              <h1 className="text-xl font-extrabold tracking-tight">
                <span className="text-emerald-400">Gerude</span>{" "}
                <span className="text-white">SetPoint</span>
              </h1>
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 hidden sm:block">
                🎾 {matchTypeLabel}
              </span>
              <Link
                href="/tennis/new"
                className="text-xs text-emerald-400 border border-emerald-400/40 hover:bg-emerald-400/10 rounded-lg px-3 py-1.5 transition-all"
              >
                Nova partida
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 space-y-4">
        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Match title bar */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold">{matchTypeLabel}</span>
            {!matchFinished && currentSet && (
              <span className="text-xs text-gray-400 border border-gray-700 rounded px-2 py-0.5">
                Set {currentSetNumber}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-400">
            {matchFinished ? (
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <span>🏆</span> Finalizada
              </span>
            ) : (
              <>
                {shouldSwitchSides && (
                  <span className="text-yellow-400 flex items-center gap-1 text-xs">
                    🔄 Trocar de lado
                  </span>
                )}
                {serverId && (
                  <span className="flex items-center gap-1 text-xs">
                    🎾 Saque:{" "}
                    <strong className="text-white">
                      {serverId === player1.id
                        ? player1.nickName
                        : player2.nickName}
                    </strong>
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Main scoreboard */}
        {matchFinished && matchState.winner ? (
          <MatchWinnerBanner
            winner={matchState.winner}
            onNewMatch={() => router.push("/tennis/new")}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {/* Player 1 */}
            <div
              className={`bg-gray-800 border-2 rounded-2xl p-5 flex flex-col items-center gap-3 transition-all ${
                serverId === player1.id
                  ? "border-emerald-500/70 shadow-lg shadow-emerald-500/10"
                  : "border-gray-700"
              }`}
            >
              {/* Avatar */}
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center text-2xl font-extrabold text-emerald-400">
                {player1.nickName?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="text-center">
                <p className="font-bold text-white leading-tight">
                  {player1.nickName}
                </p>
                {player1.is_guest && (
                  <span className="text-xs text-yellow-400">Convidado</span>
                )}
              </div>

              {/* Score row */}
              <div className="flex items-center gap-4 w-full justify-center">
                {/* Sets */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Sets
                  </p>
                  <p className="text-3xl font-extrabold text-white">{p1Sets}</p>
                </div>
                {/* Games */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Games
                  </p>
                  <p className="text-3xl font-extrabold text-white">
                    {currentSet?.player1_games ?? 0}
                  </p>
                </div>
                {/* Points */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Pontos
                  </p>
                  <p
                    className={`text-3xl font-extrabold ${
                      p1PointsDisplay === "Adv"
                        ? "text-emerald-400"
                        : "text-white"
                    }`}
                  >
                    {p1PointsDisplay}
                  </p>
                </div>
              </div>

              {/* Point button */}
              <button
                onClick={() => handlePoint(player1.id)}
                disabled={!!scoring || matchFinished}
                className={`w-full py-4 rounded-xl font-extrabold text-lg transition-all ${
                  scoring === player1.id
                    ? "bg-emerald-400 text-gray-900 cursor-wait"
                    : "bg-emerald-500 text-gray-900 hover:bg-emerald-400 active:scale-95 shadow-lg shadow-emerald-500/30"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {scoring === player1.id ? "…" : "+ Ponto"}
              </button>
            </div>

            {/* Player 2 */}
            <div
              className={`bg-gray-800 border-2 rounded-2xl p-5 flex flex-col items-center gap-3 transition-all ${
                serverId === player2.id
                  ? "border-blue-500/70 shadow-lg shadow-blue-500/10"
                  : "border-gray-700"
              }`}
            >
              {/* Avatar */}
              <div className="w-14 h-14 rounded-full bg-blue-500/20 border-2 border-blue-500/50 flex items-center justify-center text-2xl font-extrabold text-blue-400">
                {player2.nickName?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="text-center">
                <p className="font-bold text-white leading-tight">
                  {player2.nickName}
                </p>
                {player2.is_guest && (
                  <span className="text-xs text-yellow-400">Convidado</span>
                )}
              </div>

              {/* Score row */}
              <div className="flex items-center gap-4 w-full justify-center">
                {/* Sets */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Sets
                  </p>
                  <p className="text-3xl font-extrabold text-white">{p2Sets}</p>
                </div>
                {/* Games */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Games
                  </p>
                  <p className="text-3xl font-extrabold text-white">
                    {currentSet?.player2_games ?? 0}
                  </p>
                </div>
                {/* Points */}
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-widest">
                    Pontos
                  </p>
                  <p
                    className={`text-3xl font-extrabold ${
                      p2PointsDisplay === "Adv"
                        ? "text-blue-400"
                        : "text-white"
                    }`}
                  >
                    {p2PointsDisplay}
                  </p>
                </div>
              </div>

              {/* Point button */}
              <button
                onClick={() => handlePoint(player2.id)}
                disabled={!!scoring || matchFinished}
                className={`w-full py-4 rounded-xl font-extrabold text-lg transition-all ${
                  scoring === player2.id
                    ? "bg-blue-400 text-gray-900 cursor-wait"
                    : "bg-blue-500 text-gray-900 hover:bg-blue-400 active:scale-95 shadow-lg shadow-blue-500/30"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {scoring === player2.id ? "…" : "+ Ponto"}
              </button>
            </div>
          </div>
        )}

        {/* Deuce / status label */}
        {statusLabel && !matchFinished && (
          <div className="text-center">
            <span className="inline-block text-sm font-bold text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded-full px-4 py-1.5">
              ⚖ {statusLabel}
            </span>
          </div>
        )}

        {/* Current tie-break info */}
        {currentGame?.is_tiebreak && !matchFinished && (
          <div className="bg-yellow-400/5 border border-yellow-400/20 rounded-xl px-4 py-3 text-center">
            <p className="text-yellow-400 text-sm font-semibold">
              🎾 Tie-Break —{" "}
              {matchState.match_type === "SUPER_TIE_BREAK"
                ? "Primeiro a 10 pontos (vença com 2 de vantagem)"
                : "Primeiro a 7 pontos (vença com 2 de vantagem)"}
            </p>
          </div>
        )}

        {/* Set history */}
        <SetHistory sets={sets} player1={player1} player2={player2} />

        {/* Scoring guide */}
        {!matchFinished && !currentGame?.is_tiebreak && (
          <div className="bg-gray-800/30 border border-gray-700/30 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-600 text-center">
              Pontuação: 0 (Love) → 15 → 30 → 40 → Game &nbsp;|&nbsp; Empate em
              40-40 = Deuce (precisa de 2 pontos seguidos para vencer)
            </p>
          </div>
        )}
      </main>

      <footer className="bg-gray-950 border-t border-emerald-500/30 py-4 text-center text-gray-600 text-xs">
        &copy; 2026 Gerude SetPoint
      </footer>
    </div>
  );
}

