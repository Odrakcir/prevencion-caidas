import { useIsDesktop } from "../../hooks/useDesktop";
import KinematicMethodologyAccordion from "./KinematicMethodologyAccordion";

function describeTilt(tilt) {
  const t = Number(tilt) || 0;
  if (t <= 25) return "Postura erguida (lordosis natural)";
  if (t <= 30) return "Inclinación normal al caminar";
  if (t <= 42) return "Inclinación notoria";
  return "Inclinación muy marcada";
}

function describeMovement(rms) {
  const r = Number(rms) || 0;
  if (r < 0.6) return "En reposo / muy suave";
  if (r <= 2.4) return "Paso firme y controlado";
  if (r <= 3.8) return "Movimiento algo agitado";
  return "Movimiento brusco";
}

function describeTurn(gyro) {
  const g = Number(gyro) || 0;
  if (g < 0.4) return "Giro suave";
  if (g < 1.1) return "Giro moderado";
  return "Giro rápido";
}

function describeActivity(pct) {
  const p = Number(pct) || 0;
  if (p < 20) return "En descanso";
  if (p < 65) return "Movimiento moderado";
  return "Caminata activa";
}

function describeStateFriendly(point) {
  const s = Number(point?.stability);
  if (s >= 95) return "Muy estable (en reposo)";
  if (s >= 80) return "Caminata estable y segura";
  if (s >= 50) return "Leve balanceo al caminar";
  return "Pérdida momentánea de equilibrio";
}

export default function StabilityTooltip({
  point,
  isHistoryMode,
  isTechnicalView = false,
}) {
  const isDesktop = useIsDesktop();

  if (!point) {
    return (
      <div
        style={{
          padding: "12px 16px",
          backgroundColor: "#F8FAFC",
          borderRadius: "10px",
          border: "1px dashed #CBD5E1",
          fontSize: "14.5px",
          color: "#475569",
          textAlign: "center",
        }}
      >
        {isHistoryMode
          ? "Toca cualquier barra del gráfico para ver el resumen de ese día."
          : "Toca cualquier punto del gráfico para ver el detalle de ese momento."}
      </div>
    );
  }

  const isCriticalAlert = isHistoryMode
    ? (point.alertsCount || 0) > 0
    : point.isAlert === true || point.stability < 50;
  const isCaution =
    !isCriticalAlert &&
    (isHistoryMode
      ? point.stability < 80
      : point.isCaution === true ||
        (point.stability >= 50 && point.stability < 80));

  const accentColor = isCriticalAlert
    ? "#EF4444"
    : isCaution
      ? "#D97706"
      : "#059669";
  const surfaceBg = isCriticalAlert
    ? "#FEF2F2"
    : isCaution
      ? "#FFFBEB"
      : "#F0FDF4";
  const displayTime = point.fullTime || point.time;

  const metricBoxStyle = {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E2E8F0",
    borderRadius: "8px",
    padding: "10px 12px",
  };

  const metricLabelStyle = {
    fontSize: "11.5px",
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    marginBottom: "3px",
  };

  const metricValueStyle = {
    fontSize: "16px",
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: "1.25",
  };

  const metricHintStyle = {
    fontSize: "12px",
    color: "#475569",
    marginTop: "3px",
    lineHeight: "1.35",
  };

  return (
    <div
      style={{
        padding: isDesktop ? "16px 20px" : "14px 16px",
        backgroundColor: surfaceBg,
        borderRadius: "12px",
        border: `1px solid ${accentColor}33`,
        borderLeft: `5px solid ${accentColor}`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "10px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "12px",
              fontWeight: "700",
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: "0.03em",
              display: "block",
            }}
          >
            {isHistoryMode
              ? "Resumen del Día"
              : isTechnicalView
                ? "Lectura del Sensor Lumbar"
                : "Detalle de tu Equilibrio"}
          </span>
          <strong style={{ fontSize: "17px", color: "#0F172A" }}>
            {displayTime}
          </strong>
        </div>

        <span
          style={{
            backgroundColor: accentColor,
            color: "#FFFFFF",
            padding: "5px 13px",
            borderRadius: "999px",
            fontSize: "14px",
            fontWeight: "700",
          }}
        >
          {isTechnicalView ? "Estabilidad" : "Equilibrio"}: {point.stability}%
        </span>
      </div>

      {isCriticalAlert && (
        <p
          style={{
            margin: "0 0 12px 0",
            color: "#991B1B",
            fontSize: "14.5px",
            fontWeight: "700",
          }}
        >
          {isHistoryMode
            ? `Alerta Preventiva: ${point.event || "Inestabilidad Severa de Tronco"}`
            : `Alerta Preventiva: ${point.event || "Inestabilidad Severa de Tronco"}`}
        </p>
      )}

      {!isHistoryMode && isCaution && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            margin: "0 0 12px 0",
            padding: "6px 12px",
            borderRadius: "8px",
            backgroundColor: "#FEF3C7",
            border: "1px solid #F59E0B",
            color: "#92400E",
            fontSize: "13.5px",
            fontWeight: "700",
          }}
        >
          ⚠️ Observación: Balanceo de Tronco (Precaución)
        </div>
      )}

      {isHistoryMode ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isDesktop
              ? "repeat(3, 1fr)"
              : "repeat(2, 1fr)",
            gap: "10px",
          }}
        >
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Equilibrio Mínimo del Día</div>
            <div style={metricValueStyle}>
              {point.minStability !== undefined ? `${point.minStability}%` : "—"}
            </div>
            <div style={metricHintStyle}>Punto más bajo registrado</div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>
              {isTechnicalView ? "Eventos de Alerta" : "Alertas Preventivas"}
            </div>
            <div
              style={{
                ...metricValueStyle,
                color: (point.alertsCount || 0) > 0 ? "#DC2626" : "#059669",
              }}
            >
              {point.alertsCount ?? 0}
            </div>
            <div style={metricHintStyle}>
              {(point.alertsCount || 0) === 0
                ? "Día sin alertas"
                : "Momentos a revisar"}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>
              {isTechnicalView
                ? "Inclinación Prom. (θ)"
                : "Inclinación del Cuerpo"}
            </div>
            <div style={metricValueStyle}>
              {point.tilt !== "-" && point.tilt !== undefined
                ? `${point.tilt}°`
                : "—"}
            </div>
            <div style={metricHintStyle}>{describeTilt(point.tilt)}</div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>
              {isTechnicalView
                ? "RMS Dinámico Prom."
                : "Intensidad del Movimiento"}
            </div>
            <div style={metricValueStyle}>
              {isTechnicalView
                ? point.rmsDynamic !== undefined
                  ? `${Number(point.rmsDynamic).toFixed(2)} m/s²`
                  : "—"
                : describeMovement(point.rmsDynamic)}
            </div>
            <div style={metricHintStyle}>
              {isTechnicalView
                ? describeMovement(point.rmsDynamic)
                : "Ritmo promedio del día"}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Actividad al Caminar</div>
            <div style={metricValueStyle}>
              {point.activityPct !== undefined ? `${point.activityPct}%` : "—"}
            </div>
            <div style={metricHintStyle}>
              {describeActivity(point.activityPct)}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Sesiones / Mediciones</div>
            <div style={metricValueStyle}>
              {point.sessionsCount || 1} / {point.sampleCount || 1}
            </div>
            <div style={metricHintStyle}>Registros guardados ese día</div>
          </div>
        </div>
      ) : isTechnicalView ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isDesktop
              ? "repeat(3, 1fr)"
              : "repeat(2, 1fr)",
            gap: "10px",
          }}
        >
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Inclinación del Cuerpo (θ)</div>
            <div style={metricValueStyle}>{point.tilt ?? 0}°</div>
            <div style={metricHintStyle}>{describeTilt(point.tilt)}</div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Intensidad de Movimiento (RMS)</div>
            <div style={metricValueStyle}>
              {Number(point.rmsDynamic ?? 0).toFixed(2)} m/s²
            </div>
            <div style={metricHintStyle}>
              {describeMovement(point.rmsDynamic)}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Actividad de Marcha</div>
            <div style={metricValueStyle}>{point.activityPct ?? 0}%</div>
            <div style={metricHintStyle}>
              {describeActivity(point.activityPct)}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Giro de Cintura</div>
            <div style={metricValueStyle}>
              {Number(point.trunkGyro ?? 0).toFixed(2)} rad/s
            </div>
            <div style={metricHintStyle}>{describeTurn(point.trunkGyro)}</div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Aceleración Pico</div>
            <div style={metricValueStyle}>
              {Number(point.accelMax ?? 0).toFixed(2)} m/s²
            </div>
            <div style={metricHintStyle}>Impulso máximo del tramo</div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Estado del Equilibrio</div>
            <div style={{ ...metricValueStyle, fontSize: "14px" }}>
              {point.stateLabel || describeStateFriendly(point)}
            </div>
          </div>
        </div>
      ) : (
        /* Vista simplificada para personas mayores de 65+ años */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isDesktop
              ? "repeat(2, 1fr)"
              : "repeat(1, 1fr)",
            gap: "10px",
          }}
        >
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>¿Cómo estuvo tu equilibrio?</div>
            <div style={{ ...metricValueStyle, fontSize: "16px" }}>
              {describeStateFriendly(point)}
            </div>
            <div style={metricHintStyle}>
              Resultado general de este momento
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Postura e Inclinación</div>
            <div style={metricValueStyle}>{describeTilt(point.tilt)}</div>
            <div style={metricHintStyle}>
              Inclinación medida: {point.tilt ?? 0}°
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Suavidad del Paso</div>
            <div style={metricValueStyle}>
              {describeMovement(point.rmsDynamic)}
            </div>
            <div style={metricHintStyle}>
              Giro del cuerpo: {describeTurn(point.trunkGyro).toLowerCase()}
            </div>
          </div>
          <div style={metricBoxStyle}>
            <div style={metricLabelStyle}>Nivel de Actividad</div>
            <div style={metricValueStyle}>
              {describeActivity(point.activityPct)} ({point.activityPct ?? 0}%)
            </div>
            <div style={metricHintStyle}>Movimiento detectado en tu cintura</div>
          </div>
        </div>
      )}

      {!isHistoryMode && <KinematicMethodologyAccordion />}
    </div>
  );
}
