import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

function CreateAccount() {
  const router = useRouter();

  const [altura, setAltura] = useState("");
  const [peso, setPeso] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [success, setSuccess] = useState(false);
  const [createdNickname, setCreatedNickname] = useState("");

  function formatAltura(value) {
    const digits = value.replace(/\D/g, "");
    if (digits.length === 0) return "";
    if (digits.length <= 1) return digits;
    return digits[0] + "." + digits.slice(1, 3);
  }

  function formatPeso(value) {
    const digits = value.replace(/\D/g, "");
    if (digits.length === 0) return "";
    if (digits.length <= 2) return digits;
    return digits.slice(0, -1) + "." + digits.slice(-1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError("");

    const formData = new FormData(event.currentTarget);
    const nickname = formData.get("nickname");
    const nome_completo = formData.get("nome_completo");
    const email = formData.get("email");
    const senha = formData.get("senha");
    const data_nascimento = formData.get("data_nascimento");
    const altura = formData.get("altura");
    const peso = formData.get("peso");
    const genero = formData.get("genero");
    const etnia = formData.get("etnia");

    const requestBody = {
      nickname,
      nome_completo,
      email,
      senha,
      data_nascimento,
      altura,
      peso,
      genero,
      etnia,
    };

    const response = await fetch("/api/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (response.status === 409) {
      const data = await response.json();
      if (data.field) {
        setFieldErrors({ [data.field]: data.error });
      } else {
        setGeneralError(data.error || "Dados duplicados.");
      }
      return;
    }

    if (!response.ok) {
      const data = await response.json();
      setGeneralError(data.error || "Erro ao criar usuário. Tente novamente.");
      return;
    }

    setCreatedNickname(nickname);
    setSuccess(true);
  }

  if (success) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-900 text-white">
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
                <Link
                  href="/"
                  className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
                >
                  Início
                </Link>
              </nav>
              <div className="flex items-center space-x-3">
                <Link
                  href="/authentication"
                  className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-400 rounded-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
                >
                  Já Tenho uma Conta
                </Link>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center">
          <div className="text-center px-4">
            <div className="flex items-center justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-4">
              Conta criada com{" "}
              <span className="text-emerald-400">sucesso!</span>
            </h2>
            <p className="text-gray-400 text-lg mb-2">
              Bem-vindo,{" "}
              <span className="text-white font-semibold">
                {createdNickname}
              </span>
              !
            </p>
            <p className="text-gray-500 mb-10">
              Sua conta foi criada. Você já pode acessar a plataforma.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/"
                className="px-8 py-3 bg-emerald-500 text-gray-900 font-bold rounded-lg text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25"
              >
                Ir para o Início
              </Link>
              <button
                className="px-8 py-3 text-emerald-400 border border-emerald-400 font-bold rounded-lg text-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
                onClick={() => {
                  setSuccess(false);
                  setAltura("");
                  setPeso("");
                }}
              >
                Criar outra conta
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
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
              <Link
                href="/"
                className="text-gray-300 hover:text-emerald-400 transition-colors font-medium"
              >
                Início
              </Link>
            </nav>

            {/* Botões de Autenticação */}
            <div className="flex items-center space-x-3">
              <Link
                href="/authentication"
                className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-400 rounded-lg hover:bg-emerald-400 hover:text-gray-900 transition-all"
              >
                Já Tenho uma Conta
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-emerald-900/20 via-gray-900 to-gray-900"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
            <h2 className="text-5xl sm:text-6xl font-extrabold mb-6">
              Crie sua <span className="text-emerald-400">conta</span>
            </h2>
            <form
              className="mx-auto max-w-lg text-left"
              onSubmit={handleSubmit}
            >
              <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8">
                {/* Erro geral */}
                {generalError && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-red-400 text-sm">
                    {generalError}
                  </div>
                )}

                {/* Nome de Usuário */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Nome de Usuário
                  </label>
                  <input
                    type="text"
                    name="nickname"
                    placeholder="Nome de Usuário"
                    className={`block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 sm:text-sm/6 ${fieldErrors.nickname ? "outline-red-500 focus:outline-red-500" : "outline-white/10 focus:outline-indigo-500"}`}
                    required
                  />
                  {fieldErrors.nickname && (
                    <p className="mt-1.5 text-sm text-red-400">
                      {fieldErrors.nickname}
                    </p>
                  )}
                </div>

                {/* Nome Completo */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    name="nome_completo"
                    placeholder="Nome Completo"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Email"
                    className={`block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 sm:text-sm/6 ${fieldErrors.email ? "outline-red-500 focus:outline-red-500" : "outline-white/10 focus:outline-indigo-500"}`}
                    required
                  />
                  {fieldErrors.email && (
                    <p className="mt-1.5 text-sm text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                {/* Senha */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Senha
                  </label>
                  <input
                    type="password"
                    name="senha"
                    placeholder="Senha"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  />
                </div>

                {/* Data de Nascimento */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Data de Nascimento
                  </label>
                  <input
                    type="date"
                    name="data_nascimento"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  />
                </div>

                {/* Altura e Peso lado a lado */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xl text-gray-400 mb-2">
                      Altura (m)
                    </label>
                    <input
                      type="text"
                      name="altura"
                      placeholder="1.80"
                      value={altura}
                      onChange={(e) => setAltura(formatAltura(e.target.value))}
                      className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xl text-gray-400 mb-2">
                      Peso (kg)
                    </label>
                    <input
                      type="text"
                      name="peso"
                      placeholder="75.5"
                      value={peso}
                      onChange={(e) => setPeso(formatPeso(e.target.value))}
                      className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                      required
                    />
                  </div>
                </div>

                {/* Gênero */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Gênero
                  </label>
                  <select
                    name="genero"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  >
                    <option value="" disabled selected className="bg-gray-900">
                      Selecione
                    </option>
                    <option value="Masculino" className="bg-gray-900">
                      Masculino
                    </option>
                    <option value="Feminino" className="bg-gray-900">
                      Feminino
                    </option>
                    <option value="Não-binário" className="bg-gray-900">
                      Não-binário
                    </option>
                    <option
                      value="Prefiro não informar"
                      className="bg-gray-900"
                    >
                      Prefiro não informar
                    </option>
                  </select>
                </div>

                {/* Etnia */}
                <div>
                  <label className="block text-xl text-gray-400 mb-2">
                    Etnia
                  </label>
                  <select
                    name="etnia"
                    className="block w-full rounded-md bg-white/5 px-3 py-1.5 text-base text-white outline-1 -outline-offset-1 outline-white/10 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-500 sm:text-sm/6"
                    required
                  >
                    <option value="" disabled selected className="bg-gray-900">
                      Selecione
                    </option>
                    <option value="Branco" className="bg-gray-900">
                      Branco
                    </option>
                    <option value="Pardo" className="bg-gray-900">
                      Pardo
                    </option>
                    <option value="Preto" className="bg-gray-900">
                      Preto
                    </option>
                    <option value="Amarelo" className="bg-gray-900">
                      Amarelo
                    </option>
                    <option value="Indígena" className="bg-gray-900">
                      Indígena
                    </option>
                    <option
                      value="Prefiro não informar"
                      className="bg-gray-900"
                    >
                      Prefiro não informar
                    </option>
                  </select>
                </div>

                {/* Botão */}
                <div>
                  <button
                    type="submit"
                    className="w-full px-8 py-3 bg-emerald-500 text-gray-900 font-bold rounded-lg text-lg hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/25"
                  >
                    Cadastrar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default CreateAccount;
