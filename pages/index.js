function Home() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        fontFamily: "Arial, sans-serif",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <img
        src="/volei-de-praia.png"
        alt="Vôlei de Praia"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          zIndex: -1,
          opacity: 0.3, // Reduzi a opacidade para tornar o fundo mais sutil
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <img
            src="/em-construcao.png"
            alt="Em Construção"
            style={{ height: "3em" }}
          />
          <h1>Em Construção</h1>
        </div>
        <p style={{ marginTop: "20px" }}>
          Estamos Construindo Uma Experiência Incrível Para Você.
        </p>
      </div>
    </div>
  );
}
export default Home;
