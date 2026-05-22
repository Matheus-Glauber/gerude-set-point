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

const MATCH_TYPES = [
  {
    key: "SUPER_TIE_BREAK",
    label: "Super Tie-Break",
    icon: "⚡",
    description: "Um único tie-break até 10 pontos. Vença com 2 de vantagem.",
    badge: "Mais rápida",
    badgeColor: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30",
  },
  {
    key: "RAPIDA",
    label: "Rápida",
    icon: "🏃",
    description: "Melhor de 3 sets. Cada set é decidido por 1 game.",
    badge: "Rápida",
    badgeColor: "text-blue-400 bg-blue-400/10 border-blue-400/30",
  },
  {
    key: "NORMAL_RAPIDA",
    label: "Normal Rápida",
    icon: "🎾",
    description:
      "Melhor de 3 sets. Sets com 6 games, tie-break a 6–6 (até 7 pontos).",
    badge: "Popular",
    badgeColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  },
  {
    key: "NORMAL",
    label: "Normal",
    icon: "🏆",
    description:
      "Melhor de 5 sets. Sets com 6 games, tie-break a 6–6 (até 7 pontos).",
    badge: "Completa",
    badgeColor: "text-purple-400 bg-purple-400/10 border-purple-400/30",
  },
];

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

function StepIndicator({ currentStep }) {
  const steps = ["Modalidade", "Jogador 1", "Jogador 2", "Confirmação"];
  return (
    <div className="flex items-center justify-center mb-10 gap-2">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const isActive = stepNum === currentStep;
        const isDone = stepNum < currentStep;
        return (
          <div key={stepNum} className="flex items-center gap-2">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                  isActive
                    ? "bg-emerald-500 border-emerald-500 text-gray-900"
                    : isDone
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                      : "bg-gray-800 border-gray-600 text-gray-500"
                }`}
              >
                {isDone ? "✓" : stepNum}
              </div>
              <span
                className={`text-xs mt-1 hidden sm:block ${isActive ? "text-emerald-400" : isDone ? "text-emerald-600" : "text-gray-600"}`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`w-8 h-0.5 mb-4 ${isDone ? "bg-emerald-500" : "bg-gray-700"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlayerSearch({ label, selected, onSelect, excludeId }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showGuest, setShowGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestNick, setGuestNick] = useState("");
  const [guestError, setGuestError] = useState("");
  const [savingGuest, setSavingGuest] = useState(false);

  const doSearch = useCallback(async (q) => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/v1/players?q=${encodeURIComponent(q.trim())}`,
      );
      if (res.ok) {
        const data = await res.json();
        setResults(data.filter((p) => p.id !== excludeId));
      }
    } finally {
      setLoading(false);
    }
  }, [excludeId]);

  useEffect(() => {
    const timer = setTimeout(() => doSearch(query), 300);
    return () => clearTimeout(timer);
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
        const player = await res.json();
        onSelect(player);
        setShowGuest(false);
        setGuestName("");
        setGuestNick("");
      } else {
        const data = await res.json();
        setGuestError(data.error || "Erro ao criar convidado.");
      }
    } finally {
      setSavingGuest(false);
    }
  }

  if (selected) {
    return (
      <div className="bg-gray-800 border border-emerald-500/50 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center font-bold text-emerald-400">
            {selected.nickName?.[0]?.toUpperCase() || "?"}
          </div>
          <div>
            <p className="font-semibold text-white">{selected.nickName}</p>
            <p className="text-sm text-gray-400">
              {selected.name}{" "}
              {selected.is_guest && (
                <span className="text-xs text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded px-1 ml-1">
                  Convidado
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          onClick={() => onSelect(null)}
          className="text-gray-500 hover:text-red-400 transition-colors text-sm"
        >
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-gray-400 mb-3 text-sm font-medium uppercase tracking-wider">
        {label}
      </p>

      {!showGuest ? (
        <>
          <div className="relative mb-3">
            <input
              type="text"
              placeholder="Pesquisar por nome ou apelido…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="block w-full rounded-lg bg-white/5 px-4 py-3 text-white placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 transition-all"
            />
            {loading && (
              <div className="absolute right-3 top-3.5 w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>

          {results.length > 0 && (
            <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden mb-3 max-h-52 overflow-y-auto">
              {results.map((player) => (
                <button
                  key={player.id}
                  onClick={() => {
                    onSelect(player);
                    setQuery("");
                    setResults([]);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-700 transition-colors text-left border-b border-gray-700 last:border-0"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-sm font-bold text-emerald-400">
                    {player.nickName?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">
                      {player.nickName}
                    </p>
                    <p className="text-gray-400 text-xs">{player.name}</p>
                  </div>
                  {player.is_guest && (
                    <span className="ml-auto text-xs text-yellow-400 border border-yellow-400/30 bg-yellow-400/10 rounded px-1">
                      Convidado
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {query.trim().length >= 2 && results.length === 0 && !loading && (
            <p className="text-gray-500 text-sm mb-3">
              Nenhum jogador encontrado.
            </p>
          )}

          <button
            onClick={() => setShowGuest(true)}
            className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
          >
            <span>+</span> Adicionar como convidado
          </button>
        </>
      ) : (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-sm font-medium text-emerald-400 mb-4">
            Novo Jogador Convidado
          </p>
          {guestError && (
            <p className="text-red-400 text-sm mb-3 bg-red-500/10 border border-red-500/30 rounded px-3 py-2">
              {guestError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <input
              type="text"
              placeholder="Nome completo"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="rounded-lg bg-white/5 px-3 py-2 text-white placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 text-sm"
            />
            <input
              type="text"
              placeholder="Apelido (único)"
              value={guestNick}
              onChange={(e) => setGuestNick(e.target.value)}
              className="rounded-lg bg-white/5 px-3 py-2 text-white placeholder:text-gray-500 outline-1 outline-white/10 focus:outline-2 focus:outline-emerald-500 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddGuest}
              disabled={savingGuest}
              className="flex-1 bg-emerald-500 text-gray-900 font-bold rounded-lg py-2 text-sm hover:bg-emerald-400 transition-all disabled:opacity-50"
            >
              {savingGuest ? "Adicionando…" : "Adicionar"}
            </button>
            <button
              onClick={() => {
                setShowGuest(false);
                setGuestError("");
              }}
              className="flex-1 border border-gray-600 text-gray-400 rounded-lg py-2 text-sm hover:border-gray-500 hover:text-gray-300 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewTennisMatch({ user }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [matchType, setMatchType] = useState(null);
  const [matchFormat] = useState("SINGLES");
  const [player1, setPlayer1] = useState(null);
  const [player2, setPlayer2] = useState(null);
  const [serverStartId, setServerStartId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/authentication");
  }

  async function handleStart() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/tennis/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player1_id: player1.id,
          player2_id: player2.id,
          match_type: matchType,
          match_format: matchFormat,
          server_start_id: serverStartId || player1.id,
        }),
      });
      if (res.ok) {
        const state = await res.json();
        router.push(`/tennis/${state.id}/score`);
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao criar partida.");
      }
    } finally {
      setLoading(false);
    }
  }

  const selectedMatchType = MATCH_TYPES.find((t) => t.key === matchType);

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <Header user={user} onLogout={handleLogout} />

      <main className="flex-1">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-900/10 via-gray-900 to-gray-900 pointer-events-none" />
        <div className="relative max-w-2xl mx-auto px-4 sm:px-6 py-12">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-extrabold mb-2">
              Nova <span className="text-emerald-400">Partida</span> 🎾
            </h2>
            <p className="text-gray-400">Configure e inicie sua partida de tênis.</p>
          </div>

          <StepIndicator currentStep={step} />

          {/* ── Step 1: Match Type ─────────────────────────────────────── */}
          {step === 1 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">
                Escolha o modelo da partida
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {MATCH_TYPES.map((type) => (
                  <button
                    key={type.key}
                    onClick={() => setMatchType(type.key)}
                    className={`rounded-xl p-5 text-left border-2 transition-all hover:border-emerald-500/70 hover:shadow-lg hover:shadow-emerald-500/10 ${
                      matchType === type.key
                        ? "border-emerald-500 bg-emerald-500/10"
                        : "border-gray-700 bg-gray-800"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{type.icon}</span>
                      <span
                        className={`text-xs font-semibold border rounded px-2 py-0.5 ${type.badgeColor}`}
                      >
                        {type.badge}
                      </span>
                    </div>
                    <p className="font-bold text-white mb-1">{type.label}</p>
                    <p className="text-gray-400 text-xs leading-relaxed">
                      {type.description}
                    </p>
                    {matchType === type.key && (
                      <div className="mt-3 flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                        <span>✓</span> Selecionado
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <button
                disabled={!matchType}
                onClick={() => setStep(2)}
                className="w-full bg-emerald-500 text-gray-900 font-bold rounded-xl py-3.5 text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Próximo →
              </button>
            </div>
          )}

          {/* ── Step 2: Player 1 ───────────────────────────────────────── */}
          {step === 2 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">
                Selecione o Jogador 1
              </h3>
              <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6 mb-6">
                <PlayerSearch
                  label="Jogador 1"
                  selected={player1}
                  onSelect={setPlayer1}
                  excludeId={player2?.id}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all"
                >
                  ← Voltar
                </button>
                <button
                  disabled={!player1}
                  onClick={() => setStep(3)}
                  className="flex-1 bg-emerald-500 text-gray-900 font-bold rounded-xl py-3 hover:bg-emerald-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Player 2 ───────────────────────────────────────── */}
          {step === 3 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">
                Selecione o Jogador 2
              </h3>
              <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6 mb-6">
                <PlayerSearch
                  label="Jogador 2"
                  selected={player2}
                  onSelect={setPlayer2}
                  excludeId={player1?.id}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all"
                >
                  ← Voltar
                </button>
                <button
                  disabled={!player2}
                  onClick={() => setStep(4)}
                  className="flex-1 bg-emerald-500 text-gray-900 font-bold rounded-xl py-3 hover:bg-emerald-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Próximo →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 4: Confirm ────────────────────────────────────────── */}
          {step === 4 && (
            <div>
              <h3 className="text-xl font-bold mb-6 text-center text-gray-200">
                Confirme e inicie
              </h3>

              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm mb-4">
                  {error}
                </div>
              )}

              {/* Summary */}
              <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6 mb-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-sm uppercase tracking-widest">
                    Modelo
                  </span>
                  <span className="font-bold text-emerald-400">
                    {selectedMatchType?.icon} {selectedMatchType?.label}
                  </span>
                </div>
                <div className="border-t border-gray-700/50" />
                <div className="flex items-center justify-between">
                  <div className="text-center flex-1">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center font-bold text-emerald-400 text-lg mx-auto mb-2">
                      {player1?.nickName?.[0]?.toUpperCase()}
                    </div>
                    <p className="font-bold text-white">{player1?.nickName}</p>
                    <p className="text-xs text-gray-400">{player1?.name}</p>
                  </div>
                  <span className="text-2xl font-bold text-gray-600 mx-4">VS</span>
                  <div className="text-center flex-1">
                    <div className="w-12 h-12 rounded-full bg-blue-500/20 border border-blue-500/50 flex items-center justify-center font-bold text-blue-400 text-lg mx-auto mb-2">
                      {player2?.nickName?.[0]?.toUpperCase()}
                    </div>
                    <p className="font-bold text-white">{player2?.nickName}</p>
                    <p className="text-xs text-gray-400">{player2?.name}</p>
                  </div>
                </div>
                <div className="border-t border-gray-700/50" />

                {/* Who serves first */}
                <div>
                  <p className="text-gray-500 text-sm uppercase tracking-widest mb-3">
                    Quem saca primeiro?
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[player1, player2].map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setServerStartId(p.id)}
                        className={`rounded-lg px-3 py-2.5 text-sm font-medium border-2 transition-all ${
                          (serverStartId || player1?.id) === p.id
                            ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                            : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                        }`}
                      >
                        🎾 {p.nickName}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 border border-gray-700 text-gray-300 font-bold rounded-xl py-3 hover:border-gray-500 transition-all"
                >
                  ← Voltar
                </button>
                <button
                  onClick={handleStart}
                  disabled={loading}
                  className="flex-1 bg-emerald-500 text-gray-900 font-bold rounded-xl py-3 text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                >
                  {loading ? "Iniciando…" : "🎾 Iniciar Partida"}
                </button>
              </div>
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

