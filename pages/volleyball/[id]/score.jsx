import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

const EVENT_TYPE_OPTIONS = [
  { value: "ATTACK", label: "Ataque", icon: "💥" },
  { value: "BLOCK", label: "Bloqueio", icon: "🛡️" },
  { value: "ACE", label: "Saque Ace", icon: "🎯" },
  { value: "OPPONENT_ERROR", label: "Erro Adversário", icon: "❌" },
  { value: "OTHER", label: "Outro", icon: "⚪" },
];

// ── Court grid ───────────────────────────────────────────────────────────────
// Volleyball court positions (1-6) layout (viewed from above, server in pos 1 = back-right):
//  Front row: [4] [3] [2]
//  Back row:  [5] [6] [1]  ← position 1 is server
// We store the rotation array as [pos1Player, pos2Player, pos3Player, pos4Player, pos5Player, pos6Player]
// index 0 = current server (position 1)

const POSITION_GRID = {
  // [row, col] in a 2-row, 3-col grid (0-indexed)
  // row 0 = front (closest to net for this team), row 1 = back
  1: [1, 2], // Back-right (server)
  2: [0, 2], // Front-right
  3: [0, 1], // Front-middle
  4: [0, 0], // Front-left
  5: [1, 0], // Back-left
  6: [1, 1], // Back-middle
};

function CourtTeam({ label, rotation, players, isServing, teamColor, flipped = false }) {
  // rotation: array of player IDs in current order (index 0 = server)
  // players: map of player_id -> player info
  const teamSize = rotation?.length || 0;
  if (teamSize === 0) return null;

  // Build position map for up to 6 players
  // For < 6 players, fill available spots sequentially
  const positionedPlayers = rotation.map((pid, idx) => {
    const pos = idx + 1; // 1-based volleyball position
    return {
      id: pid,
      info: players[pid],
      position: pos,
      isServer: idx === 0,
      gridPos: teamSize <= 2
        ? (idx === 0 ? [0, 1] : [0, 0]) // 2-player: side by side
        : teamSize <= 3
          ? [0, idx] // 3-player: front row
          : POSITION_GRID[Math.min(pos, 6)] || [Math.floor(idx / 3), idx % 3],
    };
  });

  const rows = teamSize <= 3 ? 1 : 2;
  const cols = teamSize <= 3 ? Math.max(teamSize, 2) : 3;

  // Build grid
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  positionedPlayers.forEach((p) => {
    const [r, c] = p.gridPos;
    if (r < rows && c < cols) grid[r][c] = p;
  });

  const displayRows = flipped ? [...grid].reverse() : grid;

  return (
    <div
      className={`rounded-2xl border-2 p-3 transition-all ${
        isServing
          ? teamColor === "emerald"
            ? "border-emerald-500/70 bg-emerald-500/5 shadow-lg shadow-emerald-500/10"
            : "border-blue-500/70 bg-blue-500/5 shadow-lg shadow-blue-500/10"
          : "border-gray-700 bg-gray-800/50"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className={`text-xs font-bold uppercase tracking-widest ${teamColor === "emerald" ? "text-emerald-400" : "text-blue-400"}`}>
          {label}
        </span>
        {isServing && (
          <span className="text-xs text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded px-2 py-0.5 animate-pulse">
            🏐 Sacando
          </span>
        )}
      </div>

      {/* Court grid */}
      <div className="space-y-1">
        {displayRows.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1 justify-center">
            {Array.from({ length: cols }).map((_, cIdx) => {
              const player = row[cIdx];
              if (!player) return <div key={cIdx} className="w-16 h-14" />;
              return (
                <div
                  key={player.id}
                  className={`w-16 h-14 rounded-xl border flex flex-col items-center justify-center transition-all ${
                    player.isServer
                      ? teamColor === "emerald"
                        ? "bg-emerald-500/20 border-emerald-500/60"
                        : "bg-blue-500/20 border-blue-500/60"
                      : "bg-gray-700/40 border-gray-600/40"
                  }`}
                >
                  <span className={`text-xs font-bold ${player.isServer ? (teamColor === "emerald" ? "text-emerald-400" : "text-blue-400") : "text-gray-300"}`}>
                    {player.info?.nickName?.[0]?.toUpperCase() ?? "?"}
                  </span>
                  <span className="text-xs text-gray-400 truncate w-full text-center px-1 leading-tight">
                    {player.info?.nickName ?? "—"}
                  </span>
                  <span className="text-xs text-gray-600">{player.position}</span>
                  {player.isServer && <span className="text-xs">🏐</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Point modal ──────────────────────────────────────────────────────────────

function PointModal({ team, teamPlayers, rotation, onConfirm, onCancel, teamColor }) {
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState("OTHER");

  const serverId = rotation?.[0];

  return (
    <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className={`font-bold text-${teamColor}-400`}>Ponto – Time {team}</h3>
          <button onClick={onCancel} className="text-gray-500 hover:text-gray-300 text-xl leading-none">×</button>
        </div>

        {/* Who scored */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Quem marcou? (opcional)</p>
          <div className="grid grid-cols-2 gap-2">
            {teamPlayers.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPlayer(selectedPlayer === p.id ? null : p.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPlayer === p.id
                    ? `border-${teamColor}-500 bg-${teamColor}-500/10 text-${teamColor}-400`
                    : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                }`}
              >
                <div className={`w-7 h-7 rounded-full bg-${teamColor}-500/20 flex items-center justify-center text-xs font-bold text-${teamColor}-400 shrink-0`}>
                  {p.nickName?.[0]?.toUpperCase()}
                </div>
                <span className="text-xs truncate">{p.nickName}</span>
                {p.id === serverId && <span className="ml-auto text-xs">🏐</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Event type */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Como foi?</p>
          <div className="grid grid-cols-3 gap-2">
            {EVENT_TYPE_OPTIONS.map((ev) => (
              <button
                key={ev.value}
                onClick={() => setSelectedEvent(ev.value)}
                className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg border transition-all ${
                  selectedEvent === ev.value
                    ? `border-${teamColor}-500 bg-${teamColor}-500/10 text-${teamColor}-400`
                    : "border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600"
                }`}
              >
                <span>{ev.icon}</span>
                <span className="text-xs text-center leading-tight">{ev.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => onConfirm(selectedPlayer, selectedEvent)}
          className={`w-full py-3 rounded-xl font-bold text-gray-900 bg-${teamColor}-500 hover:bg-${teamColor}-400 transition-all`}
        >
          Confirmar Ponto
        </button>
      </div>
    </div>
  );
}

// ── Set history ───────────────────────────────────────────────────────────────

function SetHistory({ sets }) {
  const finished = (sets || []).filter((s) => s.status === "FINISHED");
  if (!finished.length) return null;
  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
      <h4 className="text-xs uppercase tracking-widest text-gray-500 mb-3">Histórico de Sets</h4>
      <div className="space-y-2">
        {finished.map((s) => (
          <div key={s.id} className="flex items-center justify-between text-sm">
            <span className="text-gray-400 w-12">Set {s.set_number}</span>
            <div className="flex items-center gap-3 flex-1 justify-center">
              <span className={`font-bold text-lg w-8 text-center ${s.winner_team === 1 ? "text-emerald-400" : "text-gray-300"}`}>
                {s.team1_points}
              </span>
              <span className="text-gray-600">–</span>
              <span className={`font-bold text-lg w-8 text-center ${s.winner_team === 2 ? "text-blue-400" : "text-gray-300"}`}>
                {s.team2_points}
              </span>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded border ${
              s.winner_team === 1
                ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/30"
                : "text-blue-400 bg-blue-400/10 border-blue-400/30"
            }`}>
              T{s.winner_team}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function VolleyballScorePage() {
  const router = useRouter();
  const { id } = router.query;

  const [matchState, setMatchState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingTeam, setPendingTeam] = useState(null); // 1 | 2 – team whose point modal is open
  const [scoring, setScoring] = useState(false);
  const [lastRotation, setLastRotation] = useState(null); // { team, rotated } for UI flash

  const fetchState = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`/api/v1/volleyball/matches/${id}`);
      if (res.ok) setMatchState(await res.json());
      else setError("Partida não encontrada.");
    } catch {
      setError("Erro ao carregar partida.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchState(); }, [fetchState]);

  async function handleConfirmPoint(playerId, eventType) {
    const team = pendingTeam;
    setPendingTeam(null);
    if (!team || scoring) return;
    setScoring(true);
    setError("");

    const prevServingTeam = matchState?.currentSet?.serving_team;

    try {
      const res = await fetch(`/api/v1/volleyball/matches/${id}/point`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scoring_team: team,
          player_id: playerId || null,
          event_type: eventType || "OTHER",
        }),
      });
      if (res.ok) {
        const newState = await res.json();
        // Detect rotation: serving team changed and scoring team was previously not serving
        const rotated = newState.currentSet && prevServingTeam !== team && newState.currentSet.serving_team === team;
        if (rotated) setLastRotation({ team, ts: Date.now() });
        setMatchState(newState);
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao registrar ponto.");
      }
    } finally {
      setScoring(false);
    }
  }

  // Clear rotation flash after 2s
  useEffect(() => {
    if (!lastRotation) return;
    const t = setTimeout(() => setLastRotation(null), 2000);
    return () => clearTimeout(t);
  }, [lastRotation]);

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-900 text-white items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-400">Carregando partida…</p>
      </div>
    );
  }

  if (error && !matchState) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-900 text-white items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <Link href="/volleyball" className="text-blue-400 hover:underline">Voltar</Link>
      </div>
    );
  }

  if (!matchState) return null;

  const { currentSet, sets, team1Players, team2Players, setsWon } = matchState;
  const matchFinished = matchState.status === "FINISHED";
  const servingTeam = currentSet?.serving_team;

  // Build player maps
  const playerMap = {};
  [...(team1Players || []), ...(team2Players || [])].forEach((p) => { playerMap[p.id] = p; });

  // Current server info
  const t1ServerId = currentSet?.team1_rotation?.[0];
  const t2ServerId = currentSet?.team2_rotation?.[0];
  const serverPlayer = servingTeam === 1 ? playerMap[t1ServerId] : playerMap[t2ServerId];

  const setsToWinLabel = `Melhor de ${matchState.sets_to_win * 2 - 1}`;
  const pointsLabel = `${matchState.points_per_set} pts`;

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-950 border-b border-blue-500/30 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <Link href="/volleyball">
              <h1 className="text-xl font-extrabold tracking-tight">
                <span className="text-blue-400">Gerude</span> <span className="text-white">SetPoint</span>
              </h1>
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 hidden sm:block">🏐 {setsToWinLabel} · {pointsLabel}</span>
              <Link href="/volleyball/new" className="text-xs text-blue-400 border border-blue-400/40 hover:bg-blue-400/10 rounded-lg px-3 py-1.5 transition-all">
                Nova partida
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-5 space-y-4">
        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm">{error}</div>
        )}

        {/* Title bar */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 font-bold">{setsToWinLabel}</span>
            {!matchFinished && currentSet && (
              <span className="text-xs text-gray-400 border border-gray-700 rounded px-2 py-0.5">
                Set {currentSet.set_number}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-400">
            {matchFinished ? (
              <span className="text-blue-400 font-semibold flex items-center gap-1">🏆 Finalizada</span>
            ) : (
              <>
                {lastRotation && (
                  <span className="text-yellow-400 text-xs animate-pulse">
                    🔄 Time {lastRotation.team} rotacionou!
                  </span>
                )}
                {serverPlayer && (
                  <span className="flex items-center gap-1 text-xs">
                    🏐 Saque: <strong className="text-white">{serverPlayer.nickName}</strong>
                    <span className="text-gray-500">(T{servingTeam})</span>
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Match winner banner */}
        {matchFinished && matchState.winner_team ? (
          <div className="bg-blue-500/10 border-2 border-blue-500/50 rounded-2xl p-8 text-center">
            <div className="text-6xl mb-4">🏆</div>
            <h2 className="text-3xl font-extrabold text-blue-400 mb-2">
              Time {matchState.winner_team} venceu!
            </h2>
            <p className="text-gray-400 mb-2">
              {(matchState.winner_team === 1 ? team1Players : team2Players)
                .map((p) => p.nickName).join(", ")}
            </p>
            <p className="text-gray-500 mb-6 text-sm">Parabéns ao time vencedor!</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => router.push("/volleyball/new")}
                className="px-6 py-2.5 bg-blue-500 text-gray-900 font-bold rounded-xl hover:bg-blue-400 transition-all"
              >
                Nova Partida
              </button>
              <Link href="/volleyball" className="px-6 py-2.5 border border-gray-600 text-gray-300 font-bold rounded-xl hover:border-gray-500 transition-all">
                Minhas Partidas
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Scoreboard */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { team: 1, points: currentSet?.team1_points ?? 0, sets: setsWon?.team1 ?? 0, color: "emerald" },
                { team: 2, points: currentSet?.team2_points ?? 0, sets: setsWon?.team2 ?? 0, color: "blue" },
              ].map(({ team, points, sets: sWon, color }) => (
                <div
                  key={team}
                  className={`bg-gray-800 border-2 rounded-2xl p-4 flex flex-col items-center gap-3 transition-all ${
                    servingTeam === team ? `border-${color}-500/70 shadow-lg shadow-${color}-500/10` : "border-gray-700"
                  }`}
                >
                  <div className={`text-xs font-bold uppercase tracking-widest text-${color}-400`}>Time {team}</div>
                  <div className="flex items-center gap-4 justify-center">
                    <div className="text-center">
                      <p className="text-xs text-gray-500 uppercase tracking-widest">Sets</p>
                      <p className="text-3xl font-extrabold text-white">{sWon}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500 uppercase tracking-widest">Pontos</p>
                      <p className="text-4xl font-extrabold text-white">{points}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => !scoring && !matchFinished && setPendingTeam(team)}
                    disabled={scoring || matchFinished}
                    className={`w-full py-3 rounded-xl font-extrabold text-lg transition-all bg-${color}-500 text-gray-900 hover:bg-${color}-400 active:scale-95 shadow-lg shadow-${color}-500/30 disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {scoring ? "…" : "+ Ponto"}
                  </button>
                </div>
              ))}
            </div>

            {/* Court visualization */}
            {currentSet && (
              <div className="space-y-2">
                <h4 className="text-xs uppercase tracking-widest text-gray-500 text-center">Posições em Quadra</h4>

                {/* Team 2 at top (opponent side) */}
                <CourtTeam
                  label="Time 2"
                  rotation={currentSet.team2_rotation}
                  players={playerMap}
                  isServing={servingTeam === 2}
                  teamColor="blue"
                  flipped
                />

                {/* Net */}
                <div className="flex items-center gap-2 px-2">
                  <div className="flex-1 h-px bg-gray-600" />
                  <span className="text-xs text-gray-500 uppercase tracking-widest px-2">Rede</span>
                  <div className="flex-1 h-px bg-gray-600" />
                </div>

                {/* Team 1 at bottom */}
                <CourtTeam
                  label="Time 1"
                  rotation={currentSet.team1_rotation}
                  players={playerMap}
                  isServing={servingTeam === 1}
                  teamColor="emerald"
                />
              </div>
            )}
          </>
        )}

        {/* Set history */}
        <SetHistory sets={sets} />

        {/* Rules reminder */}
        {!matchFinished && (
          <div className="bg-gray-800/30 border border-gray-700/30 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-600 text-center">
              Sets: {matchState.points_per_set} pts (vença com +2) · Set decisivo: {matchState.deciding_set_points} pts · Rotação ao receber o saque 🔄
            </p>
          </div>
        )}
      </main>

      {/* Point modal */}
      {pendingTeam && (
        <PointModal
          team={pendingTeam}
          teamPlayers={pendingTeam === 1 ? team1Players : team2Players}
          rotation={pendingTeam === 1 ? currentSet?.team1_rotation : currentSet?.team2_rotation}
          onConfirm={handleConfirmPoint}
          onCancel={() => setPendingTeam(null)}
          teamColor={pendingTeam === 1 ? "emerald" : "blue"}
        />
      )}

      <footer className="bg-gray-950 border-t border-blue-500/30 py-4 text-center text-gray-600 text-xs">
        &copy; 2026 Gerude SetPoint
      </footer>
    </div>
  );
}


