import { useState } from "react";

export default function KinematicMethodologyAccordion() {
  const [isOpen, setIsOpen] = useState(false);

  const cardStyle = {
    backgroundColor: "#F8FAFC",
    border: "1px solid #E2E8F0",
    borderRadius: "8px",
    padding: "11px 13px",
  };

  const plainTextStyle = {
    margin: "4px 0 0 0",
    fontSize: "13.5px",
    color: "#334155",
    lineHeight: "1.55",
  };

  return (
    <div
      style={{
        marginTop: "12px",
        borderTop: "1px solid #E2E8F0",
        paddingTop: "10px",
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          backgroundColor: isOpen ? "#F1F5F9" : "#FFFFFF",
          border: "1px solid #CBD5E1",
          borderRadius: "8px",
          padding: "10px 13px",
          cursor: "pointer",
          fontSize: "13.5px",
          fontWeight: "700",
          color: "#1E293B",
          textAlign: "left",
          transition: "background-color 0.15s ease",
        }}
      >
        <span>💡 ¿Cómo medimos tu equilibrio?</span>
        <span
          aria-hidden="true"
          style={{
            fontSize: "13px",
            color: "#64748B",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.15s ease",
          }}
        >
          ▾
        </span>
      </button>

      {isOpen && (
        <div
          style={{
            marginTop: "8px",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "10px",
            padding: "13px 14px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div style={cardStyle}>
            <div
              style={{ fontSize: "13.5px", fontWeight: "800", color: "#0F172A" }}
            >
              1. ¿Qué mide el cinturón?
            </div>
            <p style={plainTextStyle}>
              El cinturón en tu cintura siente dos cosas simples mientras
              caminas o descansas: <strong>cuánto inclinas el cuerpo</strong>{" "}
              (hacia adelante o hacia los lados) y{" "}
              <strong>qué tan suave o brusco es tu movimiento</strong>.
            </p>
          </div>

          <div style={cardStyle}>
            <div
              style={{
                fontSize: "13.5px",
                fontWeight: "800",
                color: "#0F172A",
                marginBottom: "8px",
              }}
            >
              2. ¿Qué significa cada color?
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "7px" }}
            >
              <div
                style={{
                  backgroundColor: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  borderLeft: "4px solid #059669",
                  borderRadius: "6px",
                  padding: "8px 11px",
                  fontSize: "13px",
                  color: "#065F46",
                  lineHeight: "1.45",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Verde · Estable (80% a 100%)
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  Tu cuerpo va derecho y tus pasos son firmes y controlados.
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#FFFBEB",
                  border: "1px solid #FDE68A",
                  borderLeft: "4px solid #D97706",
                  borderRadius: "6px",
                  padding: "8px 11px",
                  fontSize: "13px",
                  color: "#92400E",
                  lineHeight: "1.45",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Naranja · Precaución (60%) — Solo observación
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  Notamos un pequeño balanceo o inclinación mayor al caminar. Es
                  solo un aviso suave para caminar con calma;{" "}
                  <strong>no cuenta como alerta</strong>.
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#FEF2F2",
                  border: "1px solid #FECACA",
                  borderLeft: "4px solid #EF4444",
                  borderRadius: "6px",
                  padding: "8px 11px",
                  fontSize: "13px",
                  color: "#991B1B",
                  lineHeight: "1.45",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Rojo · Alerta Preventiva (20%)
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  Hubo una inclinación muy marcada o un movimiento brusco que
                  podría hacerte perder el equilibrio momentáneamente. Conviene
                  revisar si había un obstáculo o poca luz.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
