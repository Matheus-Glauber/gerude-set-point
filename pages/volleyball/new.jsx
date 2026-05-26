import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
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

const MATCH_FORMATS = [
  {
    key: "BEST_OF_1",
    setsToWin: 1,
    label: "Melhor de 1",
    icon: "⚡",
    description: "Um único set decide a partida.",
    badge: "Mais rápida",
    badgeColor: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30",
  },
  {
    key: "BEST_OF_3",
    setsToWin: 2,
    label: "Melhor de 3",
    icon: "🏐",
    description: "Vence quem ganhar 2 sets primeiro.",
    badge: "Popular",
    badgeColor: "text-blue-400 bg-blue-400/10 border-blue-400/30",
  },
  {
    key: "BEST_OF_5",
    setsToWin: 3,
    label: "Melhor de 5",
    icon: "🏆",
    description: "Vence quem ganhar 3 sets primeiro.",
    badge: "Completa",
    badgeColor: "text-purple-400 bg-purple-400/10 border-purple-400/30",
  },
];

function StepIndicator({ currentStep }) {
  const steps = ["Formato", "Pontuação", "Time 1", "Time 2", "Confirmação"];
  return (
    <div className="flex items-center justify-center mb-10 gap-1">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const isActive = stepNum === currentStep;
        const isDone = stepNum < currentStep;
        return (
          <div key={stepNum} className="flex items-center gap-1">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                  isActive
                    ? "bg-blue-500 border-blue-500 text-gray-900"
                    : isDone
                      ? "bg-blue-500/20 border-blue-500 text-blue-400"
                      : "bg-gray-800 border-gray-600 text-gray-500"
                }`}
              >
                {isDone ? "✓" : stepNum}
              </div>
              <span
                className={`text-xs mt-1 hidden sm:block ${isActive ? "text-blue-400" : isDone ? "text-blue-600" : "text-gray-600"}`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={`w-6 h-0.5 mb-4 ${isDone ? "bg-blue-500" : "bg-gray-700"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlayerSearch({ label, selected, onSelect, excludeIds = [] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showGuest, setShowGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestNick, setGuestNick] = useState("");
  const [guestError, setGuestError] = useState("");
  const [savingGuest, setSavingGuest] = useState(false);

  const doSearch = useCallback(
    async (q) => {
      if (q.trim().length < 2) { setResults([]); return; }
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/players?q=${encodeURIComponent(q.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.filter((p) => !excludeIds.includes(p.id)));
        }
      } finally {
        setLoading(false);
      }
    },
    [excludeIds.join(",")],
  );

  useEffect(() => {
    const t = setTimeout(() => doSearch(query), 300);
    return () => clearTimeout(t);
  }, [query, doSearch]);

  async function handleAddGuest() {
    setGuestError("");
    if (!guestName.trim() || !guestNick.trim()) {
      setGuestError("Nome e apelido são obrigatórios.");
      return;
    }
    setSavingGuest(true);
    try {
      const res = await fetch("/api/v1/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: guestName.trim(), nickName: guestNick.trim() }),
      });
      if (res.ok) {
        onSelect(await res.json());
        setShowGuest(false);
        setGuestName("");
        setGuestNick("");
      } else {
        const d = await res.json();
        setGuestError(d.error || "Erro ao criar convidado.");
      }
    } finally {
      setSavingGuest(false);
    }
  }

  if (selected) {
    return (
      <div className="bg-gray-800 border border-blue-500/50 rounded-xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-500/20 border border-blue-500/50 flex items-center justify-center font-bold text-blue-400 text-sm">
            {selected.nickName?.[0]?.toUpperCase() || "?"}
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{selected.nickName}</p>
            <p className="text-xs text-gray-400">{selected.name}</p>
          </div>
        </div>
        <button onClick={() => onSelect(null)} className="text-gray-500 hover:text-red-400 transition-colors text-xs">
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-gray-400 mb-2 text-xs font-medium uppercase tracking-wider">{label}</p>
      {!showGuest ? (
        <>
          <div className="relative mb-2">
            <input
              type="text"
              placeholder="Pesquisar jogador…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="block w-full rounded-lg bg-white/5 px-3 py-2 text-white text-sm placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-blue-500 transition-all"
            />
            {loading && (
              <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
          {results.length > 0 && (
            <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden mb-2 max-h-40 overflow-y-auto">
              {results.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { onSelect(p); setQuery(""); setResults([]); }}
                  className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-700 transition-colors text-left border-b border-gray-700 last:border-0"
                >
                  <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-400">
                    {p.nickName?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{p.nickName}</p>
                    <p className="text-gray-400 text-xs">{p.name}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => setShowGuest(true)}
            className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
          >
            + Adicionar como convidado
          </button>
        </>
      ) : (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-3">
          <p className="text-xs font-medium text-blue-400 mb-3">Novo Convidado</p>
          {guestError && (
            <p className="text-red-400 text-xs mb-2 bg-red-500/10 border border-red-500/30 rounded px-2 py-1">{guestError}</p>
          )}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <input type="text" placeholder="Nome completo" value={guestName} onChange={(e) => setGuestName(e.target.value)}
              className="rounded-lg bg-white/5 px-3 py-2 text-white text-sm placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-blue-500" />
            <input type="text" placeholder="Apelido" value={guestNick} onChange={(e) => setGuestNick(e.target.value)}
              className="rounded-lg bg-white/5 px-3 py-2 text-white text-sm placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-blue-500" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAddGuest} disabled={savingGuest}
              className="flex-1 bg-blue-500 text-gray-900 font-bold rounded-lg py-1.5 text-sm hover:bg-blue-400 transition-all disabled:opacity-50">
              {savingGuest ? "Adicionando…" : "Adicionar"}
            </button>
            <button onClick={() => { setShowGuest(false); setGuestError(""); }}
              className="flex-1 border border-gray-600 text-gray-400 rounded-lg py-1.5 text-sm hover:border-gray-500 transition-all">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TeamBuilder({ teamNumber, players, onAdd, onRemove, excludeIds }) {
  const color = teamNumber === 1 ? "emerald" : "blue";
  return (
    <div className={`bg-gray-900/50 border border-gray-700/50 rounded-2xl p-5`}>
      <h4 className={`text-sm font-bold text-${color}-400 uppercase tracking-widest mb-4`}>
        Time {teamNumber} · {players.length} jogador{players.length !== 1 ? "es" : ""}
      </h4>
      {/* Current players */}
      {players.length > 0 && (
        <div className="space-y-2 mb-4">
          {players.map((p, i) => (
            <div key={p.id} className={`flex items-center gap-3 bg-gray-800 border border-${color}-500/20 rounded-lg px-3 py-2`}>
              <span className={`text-xs font-bold text-${color}-400 w-5`}>{i + 1}</span>
              <div className={`w-8 h-8 rounded-full bg-${color}-500/20 border border-${color}-500/40 flex items-center justify-center font-bold text-${color}-400 text-sm`}>
                {p.nickName?.[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{p.nickName}</p>
                <p className="text-gray-400 text-xs truncate">{p.name}</p>
              </div>
              {i === 0 && (
                <span className="text-xs text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded px-1 shrink-0">
                  Saque
                </span>
              )}
              <button onClick={() => onRemove(p.id)} className="text-gray-600 hover:text-red-400 transition-colors text-xs shrink-0">✕</button>
            </div>
          ))}
        </div>
      )}
      {/* Add player (up to 6) */}
      {players.length < 6 && (
        <PlayerSearch
          label={`Adicionar jogador ao Time ${teamNumber}`}
          selected={null}
          onSelect={(p) => p && onAdd(p)}
          excludeIds={excludeIds}
        />
      )}
      {players.length === 0 && (
        <p className="text-xs text-gray-600 mt-2">Adicione ao menos 1 jogador.</p>
      )}
    </div>
  );
}

export default function NewVolleyballMatch({ user }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [format, setFormat] = useState(null); // BEST_OF_1 | BEST_OF_3 | BEST_OF_5
  const [pointsPerSet, setPointsPerSet] = useState(25);
  const [decidingSetPoints, setDecidingSetPoints] = useState(15);
  const [team1Players, setTeam1Players] = useState([]);
  const [team2Players, setTeam2Players] = useState([]);
  const [servingTeamStart, setServingTeamStart] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
  }

  const selectedFormat = MATCH_FORMATS.find((f) => f.key === format);
  const allExcludedIds = [...team1Players.map((p) => p.id), ...team2Players.map((p) => p.id)];

  function addToTeam(team, player) {
    if (team === 1) setTeam1Players((prev) => [...prev, player]);
    else setTeam2Players((prev) => [...prev, player]);
  }

  function removeFromTeam(team, playerId) {
    if (team === 1) setTeam1Players((prev) => prev.filter((p) => p.id !== playerId));
    else setTeam2Players((prev) => prev.filter((p) => p.id !== playerId));
  }

  async function handleStart() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/volleyball/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          team1_player_ids: team1Players.map((p) => p.id),
          team2_player_ids: team2Players.map((p) => p.id),
          sets_to_win: selectedFormat.setsToWin,
          points_per_set: pointsPerSet,
          deciding_set_points: decidingSetPoints,
          serving_team_start: servingTeamStart,
        }),
      });
      if (res.ok) {
        const state = await res.json();
        router.push(`/volleyball/${state.id}/score`);
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao criar partida.");
      }
    } finally {
      setLoading(false);
    }
  }

  const canProceedToTeams =
    team1Players.length > 0 &&
    team2Players.length > 0 &&
    team1Players.length === team2Players.length;

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="flex-1">
        <div className="absolute inset-0 bg-linear-to-br from-blue-900/10 via-gray-900 to-gray-900 pointer-events-none" />
        <div className="relative max-w-2xl mx-auto px-4 sm:px-6 py-12">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-extrabold mb-2">
              Nova <span className="text-blue-400">Partida</span> 🏐
            </h2>
            <p className="text-gray-400">Configure e inicie sua partida de vôlei.</p>
          </div>

          <StepIndicator currentStep={step} />

          {/* ── Step 1: Formato ─────────────────────────────────────────── */}
          {step === 1 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">Escolha o formato da partida</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                {MATCH_FORMATS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFormat(f.key)}
                    className={`rounded-xl p-5 text-left border-2 transition-all hover:border-blue-500/70 ${
                      format === f.key ? "border-blue-500 bg-blue-500/10" : "border-gray-700 bg-gray-800"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{f.icon}</span>
                      <span className={`text-xs font-semibold border rounded px-2 py-0.5 ${f.badgeColor}`}>{f.badge}</span>
                    </div>
                    <p className="font-bold text-white mb-1">{f.label}</p>
                    <p className="text-gray-400 text-xs leading-relaxed">{f.description}</p>
                    {format === f.key && (
                      <div className="mt-3 flex items-center gap-1 text-blue-400 text-xs font-semibold">
                        <span>✓</span> Selecionado
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <button
                disabled={!format}
                onClick={() => setStep(2)}
                className="w-full bg-blue-500 text-gray-900 font-bold rounded-xl py-3.5 text-lg hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Próximo →
              </button>
            </div>
          )}

          {/* ── Step 2: Pontuação ────────────────────────────────────────── */}
          {step === 2 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">Configure a pontuação</h3>
              <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6 mb-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Pontos por set (exceto decisivo)
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {[15, 21, 25].map((v) => (
                      <button
                        key={v}
                        onClick={() => setPointsPerSet(v)}
                        className={`px-4 py-2 rounded-lg border-2 text-sm font-bold transition-all ${
                          pointsPerSet === v
                            ? "border-blue-500 bg-blue-500/10 text-blue-400"
                            : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                        }`}
                      >
                        {v} pts
                      </button>
                    ))}
                    <input
                      type="number"
                      min={5}
                      max={50}
                      value={pointsPerSet}
                      onChange={(e) => setPointsPerSet(Math.max(5, parseInt(e.target.value) || 25))}
                      className="w-20 rounded-lg bg-white/5 px-3 py-2 text-white text-sm outline-1 outline-white/10 focus:outline-2 focus:outline-blue-500"
                    />
                  </div>
                </div>

                {selectedFormat?.setsToWin > 1 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Pontos no set decisivo ({selectedFormat.setsToWin * 2 - 1}º set)
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {[15, 21, 25].map((v) => (
                        <button
                          key={v}
                          onClick={() => setDecidingSetPoints(v)}
                          className={`px-4 py-2 rounded-lg border-2 text-sm font-bold transition-all ${
                            decidingSetPoints === v
                              ? "border-blue-500 bg-blue-500/10 text-blue-400"
                              : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                          }`}
                        >
                          {v} pts
                        </button>
                      ))}
                      <input
                        type="number"
                        min={5}
                        max={50}
                        value={decidingSetPoints}
                        onChange={(e) => setDecidingSetPoints(Math.max(5, parseInt(e.target.value) || 15))}
                        className="w-20 rounded-lg bg-white/5 px-3 py-2 text-white text-sm outline-1 outline-white/10 focus:outline-2 focus:outline-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all">
                  ← Voltar
                </button>
                <button onClick={() => setStep(3)} className="flex-1 bg-blue-500 text-gray-900 font-bold rounded-xl py-3 hover:bg-blue-400 transition-all">
                  Próximo →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Times ────────────────────────────────────────────── */}
          {step === 3 && (
            <div>
              <h3 className="text-xl font-bold mb-2 text-center text-gray-200">Monte os times</h3>
              <p className="text-center text-gray-500 text-sm mb-6">Os times devem ter o mesmo número de jogadores (1–6).</p>
              <div className="space-y-4 mb-6">
                <TeamBuilder
                  teamNumber={1}
                  players={team1Players}
                  onAdd={(p) => addToTeam(1, p)}
                  onRemove={(id) => removeFromTeam(1, id)}
                  excludeIds={allExcludedIds}
                />
                <TeamBuilder
                  teamNumber={2}
                  players={team2Players}
                  onAdd={(p) => addToTeam(2, p)}
                  onRemove={(id) => removeFromTeam(2, id)}
                  excludeIds={allExcludedIds}
                />
              </div>
              {team1Players.length > 0 && team2Players.length > 0 && team1Players.length !== team2Players.length && (
                <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/30 px-4 py-3 text-yellow-400 text-sm mb-4">
                  ⚠️ Os times precisam ter o mesmo número de jogadores.
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all">
                  ← Voltar
                </button>
                <button
                  disabled={!canProceedToTeams}
                  onClick={() => setStep(4)}
                  className="flex-1 bg-blue-500 text-gray-900 font-bold rounded-xl py-3 hover:bg-blue-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 4: Confirmação ──────────────────────────────────────── */}
          {step === 4 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">Confirme e inicie</h3>
              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm mb-4">{error}</div>
              )}
              <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6 mb-6 space-y-4">
                {/* Format summary */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-sm uppercase tracking-widest">Formato</span>
                  <span className="font-bold text-blue-400">
                    {selectedFormat?.icon} {selectedFormat?.label} · {pointsPerSet} pts/set
                    {selectedFormat?.setsToWin > 1 && ` (decisivo: ${decidingSetPoints} pts)`}
                  </span>
                </div>
                <div className="border-t border-gray-700/50" />
                {/* Teams */}
                <div className="grid grid-cols-2 gap-4">
                  {[{ num: 1, players: team1Players, color: "emerald" }, { num: 2, players: team2Players, color: "blue" }].map(({ num, players, color }) => (
                    <div key={num} className="text-center">
                      <p className={`text-${color}-400 font-bold mb-2`}>Time {num}</p>
                      <div className="space-y-1">
                        {players.map((p, i) => (
                          <div key={p.id} className="flex items-center gap-2 justify-center">
                            <span className="text-xs text-gray-500">{i + 1}.</span>
                            <span className="text-sm text-white">{p.nickName}</span>
                            {i === 0 && <span className="text-xs text-yellow-400">🏐</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-700/50" />
                {/* Who serves first */}
                <div>
                  <p className="text-gray-500 text-sm uppercase tracking-widest mb-3">Quem saca primeiro?</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2].map((t) => (
                      <button
                        key={t}
                        onClick={() => setServingTeamStart(t)}
                        className={`rounded-lg px-3 py-2.5 text-sm font-medium border-2 transition-all ${
                          servingTeamStart === t
                            ? "border-blue-500 bg-blue-500/10 text-blue-400"
                            : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                        }`}
                      >
                        🏐 Time {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(3)} className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all">
                  ← Voltar
                </button>
                <button
                  onClick={handleStart}
                  disabled={loading}
                  className="flex-1 bg-blue-500 text-gray-900 font-bold rounded-xl py-3 text-lg hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {loading ? "Iniciando…" : "🏐 Iniciar Partida"}
                </button>
              </div>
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


