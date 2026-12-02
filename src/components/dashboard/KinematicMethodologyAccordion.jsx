import { useState } from "react";

function Fraction({ top, bottom }) {
  return (
    <span
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        verticalAlign: "middle",
        margin: "0 4px",
        lineHeight: 1.1,
      }}
    >
      <span
        style={{
          borderBottom: "1.5px solid #0F172A",
          padding: "0 5px 2px 5px",
        }}
      >
        {top}
      </span>
      <span style={{ padding: "2px 5px 0 5px" }}>{bottom}</span>
    </span>
  );
}

export default function KinematicMethodologyAccordion({ sample = null }) {
  const [isOpen, setIsOpen] = useState(false);

  const hasAuditValues =
    sample &&
    (sample.tilt !== undefined ||
      sample.rmsDynamic !== undefined ||
      sample.accelTotal !== undefined);

  const formulaCardStyle = {
    backgroundColor: "#F8FAFC",
    border: "1px solid #E2E8F0",
    borderRadius: "8px",
    padding: "10px 12px",
  };

  const formulaMathStyle = {
    display: "inline-flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "4px",
    marginTop: "6px",
    padding: "6px 12px",
    backgroundColor: "#FFFFFF",
    border: "1px solid #CBD5E1",
    borderRadius: "6px",
    fontFamily: 'Georgia, "Times New Roman", Cambria, serif',
    fontSize: "14.5px",
    color: "#0F172A",
    letterSpacing: "0.01em",
  };

  const explainStyle = {
    margin: "6px 0 0 0",
    fontSize: "12px",
    color: "#475569",
    lineHeight: "1.45",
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
          padding: "8px 12px",
          cursor: "pointer",
          fontSize: "13px",
          fontWeight: "700",
          color: "#334155",
          textAlign: "left",
          transition: "background-color 0.15s ease",
        }}
      >
        <span>📐 Metodología y Fórmulas Cinemáticas</span>
        <span
          aria-hidden="true"
          style={{
            fontSize: "12px",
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
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* 1. Aceleración Resultante */}
          <div style={formulaCardStyle}>
            <div
              style={{ fontSize: "12.5px", fontWeight: "800", color: "#0F172A" }}
            >
              1. Aceleración Resultante del Tronco (|A|)
            </div>
            <div style={formulaMathStyle}>
              <strong>|A|</strong>
              <span>=</span>
              <span style={{ display: "inline-flex", alignItems: "center" }}>
                <span style={{ fontSize: "17px", lineHeight: 1 }}>√</span>
                <span
                  style={{
                    borderTop: "1.5px solid #0F172A",
                    padding: "1px 4px 0 3px",
                  }}
                >
                  <em>a</em>
                  <sub>x</sub>
                  <sup>2</sup> + <em>a</em>
                  <sub>y</sub>
                  <sup>2</sup> + <em>a</em>
                  <sub>z</sub>
                  <sup>2</sup>
                </span>
              </span>
            </div>
            <p style={explainStyle}>
              Combina las tres componentes del acelerómetro en el centro de masa
              lumbar (L3–L5) para obtener la magnitud total en{" "}
              <strong>m/s²</strong>.
            </p>
          </div>

          {/* 2. Inclinación Postural */}
          <div style={formulaCardStyle}>
            <div
              style={{ fontSize: "12.5px", fontWeight: "800", color: "#0F172A" }}
            >
              2. Inclinación Postural del Tronco (θ)
            </div>
            <div style={formulaMathStyle}>
              <strong>θ</strong>
              <span>=</span>
              <span>arccos</span>
              <span style={{ fontSize: "19px", fontWeight: "300" }}>(</span>
              <Fraction
                top={
                  <span>
                    |<em>a</em>
                    <sub>y</sub>|
                  </span>
                }
                bottom={<span>|A|</span>}
              />
              <span style={{ fontSize: "19px", fontWeight: "300" }}>)</span>
              <span>×</span>
              <Fraction top={<span>180°</span>} bottom={<span>π</span>} />
            </div>
            <p style={explainStyle}>
              Calcula cuántos grados se desvía el tronco respecto al eje
              vertical de gravedad (<em>a</em>
              <sub>y</sub>). El cociente se limita al rango [-1, 1] para evitar
              errores numéricos.
            </p>
          </div>

          {/* 3. Criterio de Clasificación */}
          <div style={formulaCardStyle}>
            <div
              style={{
                fontSize: "12.5px",
                fontWeight: "800",
                color: "#0F172A",
                marginBottom: "8px",
              }}
            >
              3. Criterio de Clasificación del Índice de Estabilidad
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "6px" }}
            >
              <div
                style={{
                  backgroundColor: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  borderLeft: "4px solid #059669",
                  borderRadius: "6px",
                  padding: "7px 10px",
                  fontSize: "12px",
                  color: "#065F46",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Estable (80% – 100%) · Sin alerta
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  <strong>100% (Reposo):</strong> θ ≤ 10° y RMS &lt; 0.5 m/s²
                  {" · "}
                  <strong>90% (Marcha controlada):</strong> θ ≤ 20° y RMS ≤ 2.2
                  m/s²
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#FFFBEB",
                  border: "1px solid #FDE68A",
                  borderLeft: "4px solid #D97706",
                  borderRadius: "6px",
                  padding: "7px 10px",
                  fontSize: "12px",
                  color: "#92400E",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Precaución (50% – 79%) · Observación preventiva (no suma
                  alerta)
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  <strong>60% (Balanceo de tronco):</strong> 20° &lt; θ ≤ 35° o
                  2.2 &lt; RMS ≤ 3.5 m/s²
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#FEF2F2",
                  border: "1px solid #FECACA",
                  borderLeft: "4px solid #EF4444",
                  borderRadius: "6px",
                  padding: "7px 10px",
                  fontSize: "12px",
                  color: "#991B1B",
                }}
              >
                <div style={{ fontWeight: "800" }}>
                  Alerta Preventiva (&lt; 50%) · Registra evento de alerta
                </div>
                <div style={{ color: "#1E293B", marginTop: "2px" }}>
                  <strong>20% (Pérdida momentánea de equilibrio):</strong> θ
                  &gt; 35° o RMS &gt; 3.5 m/s²
                </div>
              </div>
            </div>
          </div>

          {hasAuditValues && (
            <div
              style={{
                padding: "8px 10px",
                backgroundColor: "#F1F5F9",
                borderRadius: "6px",
                fontSize: "12px",
                color: "#334155",
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                alignItems: "center",
              }}
            >
              <strong>Auditoría de esta lectura:</strong>
              {sample.accelTotal !== undefined && (
                <span>
                  |A| ={" "}
                  <strong>{Number(sample.accelTotal).toFixed(2)} m/s²</strong>
                </span>
              )}
              {sample.tilt !== undefined && (
                <span>
                  θ = <strong>{sample.tilt}°</strong>
                </span>
              )}
              {sample.rmsDynamic !== undefined && (
                <span>
                  RMS ={" "}
                  <strong>{Number(sample.rmsDynamic).toFixed(2)} m/s²</strong>
                </span>
              )}
              {sample.stability !== undefined && (
                <span>
                  Índice resultante = <strong>{sample.stability}%</strong>
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
