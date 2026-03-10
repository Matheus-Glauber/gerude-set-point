import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("user");
    if (!stored) {
      router.push("/authentication");
      return;
    }
    setUser(JSON.parse(stored));
  }, [router]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-900">
        <p className="text-gray-400 text-lg animate-pulse">Carregando...</p>
      </div>
    );
  }

  const InfoCard = ({ label, value }) => (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-emerald-500/50 transition-all">
      <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-white font-semibold truncate">{value ?? "—"}</p>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-950 border-b border-emerald-500/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="shrink-0">
              <h1 className="text-2xl font-extrabold tracking-tight">
                <span className="text-emerald-400">Gerude</span>{" "}
                <span className="text-white">SetPoint</span>
              </h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <Link href="/" className="text-gray-300 hover:text-emerald-400 transition-colors font-medium">
                Início
              </Link>
            </nav>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => {
                  sessionStorage.removeItem("user");
                  router.push("/authentication");
                }}
                className="px-4 py-2 text-sm font-medium text-red-400 border border-red-400/50 rounded-lg hover:bg-red-400/10 transition-all"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-emerald-900/20 via-gray-900 to-gray-900" />
          <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20">

            {/* Avatar + nome */}
            <div className="flex flex-col items-center mb-12">
              <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center mb-4">
                <span className="text-4xl font-extrabold text-emerald-400">
                  {user.nickname?.[0]?.toUpperCase() ?? "?"}
                </span>
              </div>
              <h2 className="text-3xl font-extrabold">
                {user.nickname}
              </h2>
              <p className="text-gray-400 mt-1">{user.email}</p>
            </div>

            {/* Cards de informações */}
            <div className="bg-gray-900/50 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-emerald-400 mb-6 uppercase tracking-widest">
                Informações da Conta
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InfoCard label="Nickname" value={user.nickname} />
                <InfoCard label="E-mail" value={user.email} />
                <InfoCard
                  label="Membro desde"
                  value={
                    user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })
                      : "—"
                  }
                />
                <InfoCard label="Criado por" value={user.createdBy} />
              </div>
            </div>

          </div>
        </section>
      </main>
    </div>
  );
}

