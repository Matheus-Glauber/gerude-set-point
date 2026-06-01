import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

/**
 * Navbar compartilhada e responsiva.
 *
 * Props:
 *   user      – objeto de sessão (ou null)
 *   onLogout  – callback de logout (opcional)
 */
export default function Navbar({ user, onLogout }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Início" },
    { href: user ? "/tennis" : "/authentication", label: "🎾 Tênis" },
    { href: user ? "/volleyball" : "/authentication", label: "🏐 Vôlei" },
    { href: "/ranking", label: "Ranking" },
  ];

  function isActive(href) {
    if (href === "/") return router.pathname === "/";
    return router.pathname.startsWith(href);
  }

  return (
    <header className="bg-gray-950 border-b border-emerald-500/30 shadow-lg relative z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="shrink-0">
            <h1 className="text-2xl font-extrabold tracking-tight">
              <span className="text-emerald-400">Gerude</span>{" "}
              <span className="text-white">SetPoint</span>
            </h1>
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden md:flex space-x-8" aria-label="Navegação principal">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`font-medium transition-colors ${
                  isActive(href)
                    ? "text-emerald-400 border-b border-emerald-400 pb-0.5"
                    : "text-gray-300 hover:text-emerald-400"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {/* Desktop auth buttons */}
          <div className="hidden md:flex items-center space-x-3">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-400 rounded-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
                >
                  {user.nickname}
                </Link>
                {onLogout && (
                  <button
                    onClick={onLogout}
                    className="px-4 py-2 text-sm font-medium text-red-400 border border-red-400/50 rounded-lg hover:bg-red-400/10 transition-all"
                  >
                    Sair
                  </button>
                )}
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

          {/* Mobile hamburger button */}
          <button
            className="md:hidden flex flex-col justify-center items-center w-10 h-10 rounded-lg hover:bg-gray-800 transition-all focus:outline-none"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileOpen}
          >
            <span
              className={`block w-6 h-0.5 bg-gray-300 transition-all duration-300 ${mobileOpen ? "rotate-45 translate-y-1.5" : ""}`}
            />
            <span
              className={`block w-6 h-0.5 bg-gray-300 transition-all duration-300 mt-1.5 ${mobileOpen ? "opacity-0" : ""}`}
            />
            <span
              className={`block w-6 h-0.5 bg-gray-300 transition-all duration-300 mt-1.5 ${mobileOpen ? "-rotate-45 -translate-y-3" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-gray-950 border-t border-emerald-500/20 px-4 py-4 space-y-1">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2.5 rounded-lg font-medium transition-all ${
                isActive(href)
                  ? "text-emerald-400 bg-emerald-400/10"
                  : "text-gray-300 hover:text-emerald-400 hover:bg-gray-800"
              }`}
            >
              {label}
            </Link>
          ))}

          <div className="pt-3 border-t border-gray-800 space-y-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-400 border border-emerald-400/50 hover:bg-emerald-400/10 transition-all text-center"
                >
                  {user.nickname}
                </Link>
                {onLogout && (
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 border border-red-400/50 hover:bg-red-400/10 transition-all"
                  >
                    Sair
                  </button>
                )}
              </>
            ) : (
              <>
                <Link
                  href="/authentication"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-400 border border-emerald-400/50 hover:bg-emerald-400/10 transition-all text-center"
                >
                  Entrar
                </Link>
                <Link
                  href="/create_account"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-bold bg-emerald-500 text-gray-900 hover:bg-emerald-400 transition-all text-center"
                >
                  Criar Conta
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

