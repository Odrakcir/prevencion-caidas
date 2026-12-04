import { useIsDesktop } from "../../hooks/useDesktop";
import { computeLumbarStability } from "../../hooks/useRealtimeStability";
import KinematicMethodologyAccordion from "./KinematicMethodologyAccordion";

const EVENT_BADGE_MAP = {
  estable: {
    label: "Reposo Estable",
    code: "estable",
    bg: "#ECFDF5",
    color: "#047857",
    border: "#A7F3D0",
  },
  normal: {
    label: "Marcha Normal",
    code: "normal",
    bg: "#F0FDFA",
    color: "#0F766E",
    border: "#99F6E4",
  },
  marcha_normal: {
    label: "Marcha Normal",
    code: "marcha_normal",
    bg: "#F0FDFA",
    color: "#0F766E",
    border: "#99F6E4",
  },
  marcha: {
    label: "Precaución / Balanceo de Tronco",
    code: "marcha",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FDE68A",
  },
  inestabilidad_tronco: {
    label: "Precaución / Balanceo de Tronco",
    code: "inestabilidad_tronco",
    bg: "#FFFBEB",
    color: "#B45309",
    border: "#FDE68A",
  },
  alerta: {
    label: "Alerta Preventiva: Inestabilidad Severa de Tronco",
    code: "alerta",
    bg: "#FEF2F2",
    color: "#B91C1C",
    border: "#FECACA",
  },
  riesgo_inestabilidad: {
    label: "Alerta Preventiva: Inestabilidad Severa de Tronco",
    code: "riesgo_inestabilidad",
    bg: "#FEF2F2",
    color: "#B91C1C",
    border: "#FECACA",
  },
};

function getRmsTone(rms) {
  if (rms > 3.8) return { color: "#DC2626", tag: "Alto (> 3.8)" };
  if (rms > 2.4) return { color: "#D97706", tag: "Elevado (2.4–3.8)" };
  if (rms >= 0.6) return { color: "#0F766E", tag: "Marcha normal" };
  return { color: "#059669", tag: "Reposo estable" };
}

function getStabilityColor(stability) {
  if (stability >= 80) return "#059669";
  if (stability >= 50) return "#D97706";
  return "#DC2626";
}

function normalizeReading(latestReading, rawPayload) {
  if (latestReading && typeof latestReading === "object") {
      const accelTotal = Number.isFinite(Number(latestReading.accelTotal))
        ? Number(latestReading.accelTotal)
        : undefined;
      return {
      hasData: true,
      mpuOk: latestReading.mpuOk === true,
      activityPct: Number.isFinite(Number(latestReading.activityPct))
        ? Math.round(
            Math.max(0, Math.min(100, Number(latestReading.activityPct))),
          )
        : 0,
      rmsDynamic: Number.isFinite(Number(latestReading.rmsDynamic))
        ? Number(latestReading.rmsDynamic)
        : 0,
      trunkGyro: Number.isFinite(Number(latestReading.trunkGyro))
        ? Number(latestReading.trunkGyro)
        : 0,
      accelTotal,
      accelMax: Number.isFinite(Number(latestReading.accelMax))
        ? Number(latestReading.accelMax)
        : 0,
      tilt: Number.isFinite(Number(latestReading.tilt))
        ? Number(latestReading.tilt)
        : 0,
      stability: Number.isFinite(Number(latestReading.stability))
        ? Math.round(
            Math.max(0, Math.min(100, Number(latestReading.stability))),
          )
        : 0,
      eventType: latestReading.eventType || "marcha_normal",
      timeLabel: latestReading.fullTime || latestReading.time || null,
      firmware: latestReading.firmware || null,
    };
  }

  if (rawPayload && typeof rawPayload === "object") {
    const computed = computeLumbarStability(rawPayload);
    return {
      hasData: true,
      mpuOk: computed.mpuOk,
      activityPct: computed.activityPct,
      rmsDynamic: computed.rmsDynamic,
      trunkGyro: computed.trunkGyro,
      accelTotal: computed.accelTotal,
      accelMax: computed.accelMax,
      tilt: computed.tilt,
      stability: computed.stability,
      eventType: computed.eventType,
      timeLabel: null,
      firmware: computed.firmware,
    };
  }

  return {
    hasData: false,
    mpuOk: false,
    activityPct: 0,
    rmsDynamic: 0,
    trunkGyro: 0,
    accelMax: 0,
    tilt: 0,
    stability: 0,
    eventType: "estable",
    timeLabel: null,
    firmware: null,
  };
}

export default function TelemetryPanel({
  latestReading = null,
  rawPayload = null,
  isConnected = false,
  isLoading = false,
  readingsCount = null,
}) {
  const isDesktop = useIsDesktop();
  const data = normalizeReading(latestReading, rawPayload);

  const stabilityColor = data.hasData
    ? getStabilityColor(data.stability)
    : "#94A3B8";
  const rmsTone = getRmsTone(data.rmsDynamic);
  const eventMeta =
    EVENT_BADGE_MAP[data.eventType] || EVENT_BADGE_MAP.marcha_normal;

  const deviceStatus = !data.hasData
    ? {
        label: isLoading ? "Conectando Sensor..." : "Esperando Sensor Lumbar",
        bg: "#F1F5F9",
        color: "#475569",
        border: "#CBD5E1",
        dot: "#94A3B8",
      }
    : data.mpuOk
      ? {
          label: "Sensor Lumbar Activo",
          bg: "#ECFDF5",
          color: "#047857",
          border: "#A7F3D0",
          dot: "#059669",
        }
      : {
          label: "Sensor Lumbar Inactivo",
          bg: "#FEF2F2",
          color: "#B91C1C",
          border: "#FECACA",
          dot: "#DC2626",
        };

  const cardStyle = {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E2E8F0",
    borderRadius: "10px",
    padding: isDesktop ? "13px 15px" : "12px 13px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "6px",
  };

  const labelStyle = {
    fontSize: "11.5px",
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: "0.03em",
  };

  const valueStyle = {
    fontSize: isDesktop ? "22px" : "20px",
    fontWeight: "800",
    color: data.hasData ? "#0F172A" : "#94A3B8",
    lineHeight: "1.2",
  };

  const unitStyle = {
    fontSize: "13px",
    fontWeight: "600",
    color: "#64748B",
    marginLeft: "4px",
  };

  const subStyle = {
    fontSize: "12px",
    color: "#64748B",
    lineHeight: "1.35",
  };

  return (
    <section
      aria-label="Panel de métricas en vivo del nodo lumbar"
      style={{
        backgroundColor: "#F8FAFC",
        border: "1px solid #E2E8F0",
        borderRadius: "12px",
        padding: isDesktop ? "16px 18px" : "13px 12px",
        marginBottom: "14px",
      }}
    >
      {/* Cabecera: Estado del Dispositivo (Nodo Cintura ESP32 + MPU6050) */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "14px",
          paddingBottom: "12px",
          borderBottom: "1px solid #E2E8F0",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: "800",
              color: "#0F172A",
              letterSpacing: "-0.01em",
            }}
          >
            Métricas en Vivo — Nodo de Cintura (L3–L5)
          </div>
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
            ESP32 + MPU6050
            {data.firmware ? ` · ${data.firmware}` : " · v3.1-mvp-cintura"}
            {data.timeLabel
              ? ` · Última lectura: ${data.timeLabel}`
              : " · Esperando lecturas en Supabase..."}
            {typeof readingsCount === "number" && readingsCount > 0
              ? ` · ${readingsCount} ${readingsCount === 1 ? "lectura" : "lecturas"}`
              : ""}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12.5px",
              fontWeight: "700",
              backgroundColor: deviceStatus.bg,
              color: deviceStatus.color,
              border: `1px solid ${deviceStatus.border}`,
              padding: "5px 11px",
              borderRadius: "999px",
              whiteSpace: "nowrap",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: deviceStatus.dot,
                flexShrink: 0,
              }}
            />
            {deviceStatus.label}
          </span>

          {isConnected && (
            <span
              style={{
                fontSize: "11.5px",
                fontWeight: "700",
                color: "#0F766E",
                backgroundColor: "#F0FDFA",
                border: "1px solid #99F6E4",
                padding: "4px 9px",
                borderRadius: "999px",
              }}
            >
              Tiempo real
            </span>
          )}
        </div>
      </div>

      {/* Grilla de 4 métricas cinemáticas de cintura */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isDesktop
            ? "repeat(4, minmax(0, 1fr))"
            : "repeat(2, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "12px",
        }}
      >
        {/* 1. Actividad de Marcha */}
        <div style={cardStyle}>
          <div style={labelStyle}>Actividad de Marcha</div>
          <div style={{ ...valueStyle, color: data.hasData ? "#0F766E" : "#94A3B8" }}>
            {data.hasData ? `${data.activityPct}%` : "—"}
          </div>
          <div
            aria-hidden="true"
            style={{
              width: "100%",
              height: "6px",
              backgroundColor: "#E2E8F0",
              borderRadius: "999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${data.hasData ? data.activityPct : 0}%`,
                height: "100%",
                backgroundColor: "#0F766E",
                borderRadius: "999px",
                transition: "width 0.25s ease",
              }}
            />
          </div>
          <div style={subStyle}>Porcentaje de actividad IMU</div>
        </div>

        {/* 2. RMS Dinámico */}
        <div style={cardStyle}>
          <div style={labelStyle}>RMS Dinámico</div>
          <div
            style={{
              ...valueStyle,
              color: data.hasData ? rmsTone.color : "#94A3B8",
            }}
          >
            {data.hasData ? data.rmsDynamic.toFixed(2) : "—"}
            {data.hasData && <span style={unitStyle}>m/s²</span>}
          </div>
          <div style={subStyle}>
            {data.hasData ? rmsTone.tag : "Intensidad de movimiento"}
          </div>
        </div>

        {/* 3. Velocidad de Rotación de Tronco */}
        <div style={cardStyle}>
          <div style={labelStyle}>Rotación de Tronco</div>
          <div style={valueStyle}>
            {data.hasData ? data.trunkGyro.toFixed(2) : "—"}
            {data.hasData && <span style={unitStyle}>rad/s</span>}
          </div>
          <div style={subStyle}>Velocidad angular media</div>
        </div>

        {/* 4. Aceleración Pico */}
        <div style={cardStyle}>
          <div style={labelStyle}>Aceleración Pico</div>
          <div style={valueStyle}>
            {data.hasData ? data.accelMax.toFixed(2) : "—"}
            {data.hasData && <span style={unitStyle}>m/s²</span>}
          </div>
          <div style={subStyle}>Máxima magnitud registrada</div>
        </div>
      </div>

      {/* Índice de Estabilidad Resultante con barra de progreso */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: `1px solid ${data.hasData ? `${stabilityColor}44` : "#E2E8F0"}`,
          borderLeft: `4px solid ${stabilityColor}`,
          borderRadius: "10px",
          padding: isDesktop ? "14px 16px" : "12px 13px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          <div>
            <div style={labelStyle}>Índice de Estabilidad Resultante</div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "10px",
                flexWrap: "wrap",
                marginTop: "2px",
              }}
            >
              <span
                style={{
                  fontSize: isDesktop ? "26px" : "23px",
                  fontWeight: "800",
                  color: stabilityColor,
                  lineHeight: "1.15",
                }}
              >
                {data.hasData ? `${data.stability}%` : "—"}
              </span>
              {data.hasData && (
                <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600" }}>
                  Inclinación postural (θ): <strong>{data.tilt}°</strong>
                </span>
              )}
            </div>
          </div>

          {data.hasData && (
            <span
              style={{
                fontSize: "12px",
                fontWeight: "700",
                backgroundColor: eventMeta.bg,
                color: eventMeta.color,
                border: `1px solid ${eventMeta.border}`,
                padding: "4px 10px",
                borderRadius: "999px",
              }}
            >
              {eventMeta.label}
            </span>
          )}
        </div>

        {/* Barra de progreso accesible */}
        <div
          role="progressbar"
          aria-label="Índice de estabilidad resultante"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={data.hasData ? data.stability : 0}
          style={{
            width: "100%",
            height: "10px",
            backgroundColor: "#E2E8F0",
            borderRadius: "999px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${data.hasData ? data.stability : 0}%`,
              height: "100%",
              backgroundColor: stabilityColor,
              borderRadius: "999px",
              transition: "width 0.3s ease, background-color 0.3s ease",
            }}
          />
        </div>
      </div>

      {/* Acordeón colapsable con explicación amigable sobre cómo se mide el equilibrio */}
      <KinematicMethodologyAccordion />
    </section>
  );
}
