import { useState, useMemo } from "react";
import { useIsDesktop } from "../../hooks/useDesktop";

function formatSessionDate(isoDate) {
  if (!isoDate) return { date: "—", time: "" };
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };

  const date = d.toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { date, time };
}

function formatDuration(startIso, endIso, isActive) {
  if (isActive) return "En curso";
  if (!startIso || !endIso) return "—";
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return "—";
  }

  const totalSec = Math.round((endMs - startMs) / 1000);
  if (totalSec < 60) return `${totalSec} s`;

  const totalMin = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  if (totalMin < 60) {
    return remSec > 0 ? `${totalMin} min ${remSec} s` : `${totalMin} min`;
  }

  const hours = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  return remMin > 0 ? `${hours} h ${remMin} min` : `${hours} h`;
}

function getFullName(session) {
  const nombres = session?.usuarios?.nombres || "";
  const apellidos = session?.usuarios?.apellidos || "";
  const full = `${nombres} ${apellidos}`.trim();
  return full || "Participante desconocido";
}

function getInitials(fullName) {
  const parts = fullName.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function AdminSessionHistory({
  sessions = [],
  patients = [],
  activeGraphSessionId = null,
  onInspectSession,
}) {
  const isDesktop = useIsDesktop();
  const [participantFilter, setParticipantFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "activa" | "finalizada"

  // Lista de participantes disponibles para filtrar (unión de pacientes y sesiones cargadas)
  const participantOptions = useMemo(() => {
    const map = new Map();
    patients.forEach((p) => {
      const name = `${p.nombres || ""} ${p.apellidos || ""}`.trim();
      if (p.id_usuario && name) map.set(p.id_usuario, name);
    });
    sessions.forEach((s) => {
      if (s.id_usuario && !map.has(s.id_usuario)) {
        map.set(s.id_usuario, getFullName(s));
      }
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [patients, sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (participantFilter !== "all" && s.id_usuario !== participantFilter) {
        return false;
      }
      if (statusFilter !== "all" && s.estado !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [sessions, participantFilter, statusFilter]);

  const activeCount = useMemo(
    () => sessions.filter((s) => s.estado === "activa").length,
    [sessions],
  );

  const hasFilters = participantFilter !== "all" || statusFilter !== "all";

  return (
    <div
      style={{
        backgroundColor: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: "14px",
        padding: isDesktop ? "22px" : "16px",
        marginBottom: "20px",
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.05)",
      }}
    >
      {/* Cabecera */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: isDesktop ? "center" : "flex-start",
          flexDirection: isDesktop ? "row" : "column",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div>
          <h3
            style={{
              fontSize: "17.5px",
              fontWeight: "800",
              color: "#0F172A",
              margin: "0 0 3px 0",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              letterSpacing: "-0.01em",
            }}
          >
            <span
              style={{
                display: "inline-block",
                width: "9px",
                height: "9px",
                borderRadius: "50%",
                backgroundColor: "#0F766E",
                flexShrink: 0,
              }}
            />
            Historial de Pruebas
          </h3>
          <p
            style={{
              fontSize: "13.5px",
              color: "#64748B",
              margin: 0,
              lineHeight: "1.4",
            }}
          >
            Sesiones registradas ordenadas de la más reciente a la más antigua.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          {activeCount > 0 && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#B91C1C",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                padding: "4px 10px",
                borderRadius: "999px",
                whiteSpace: "nowrap",
              }}
            >
              <span
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  backgroundColor: "#DC2626",
                }}
              />
              {activeCount} en curso
            </span>
          )}
          <span
            style={{
              fontSize: "12.5px",
              fontWeight: "700",
              color: "#0F766E",
              backgroundColor: "#F0FDFA",
              border: "1px solid #99F6E4",
              padding: "4px 11px",
              borderRadius: "999px",
              whiteSpace: "nowrap",
            }}
          >
            {hasFilters
              ? `${filteredSessions.length} de ${sessions.length} pruebas`
              : `${sessions.length} ${sessions.length === 1 ? "prueba" : "pruebas"}`}
          </span>
        </div>
      </div>

      {/* Barra de filtros */}
      <div
        style={{
          display: "flex",
          flexDirection: isDesktop ? "row" : "column",
          justifyContent: "space-between",
          alignItems: isDesktop ? "center" : "stretch",
          gap: "10px",
          backgroundColor: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: "10px",
          padding: "10px 12px",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flex: 1,
            minWidth: 0,
          }}
        >
          <label
            htmlFor="history-participant-filter"
            style={{
              fontSize: "12.5px",
              fontWeight: "700",
              color: "#475569",
              whiteSpace: "nowrap",
            }}
          >
            Participante:
          </label>
          <select
            id="history-participant-filter"
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            style={{
              flex: 1,
              maxWidth: isDesktop ? "280px" : "100%",
              minHeight: "36px",
              padding: "6px 10px",
              fontSize: "13px",
              fontWeight: "600",
              color: "#0F172A",
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
            }}
          >
            <option value="all">Todos los participantes</option>
            {participantOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
        </div>

        <div
          style={{
            display: "inline-flex",
            backgroundColor: "#E2E8F0",
            padding: "3px",
            borderRadius: "8px",
            gap: "3px",
          }}
        >
          {[
            { id: "all", label: "Todas" },
            { id: "activa", label: "Activas" },
            { id: "finalizada", label: "Finalizadas" },
          ].map((tab) => {
            const selected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  flex: isDesktop ? "none" : 1,
                  padding: "5px 11px",
                  fontSize: "12.5px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  backgroundColor: selected ? "#FFFFFF" : "transparent",
                  color: selected ? "#0F766E" : "#475569",
                  boxShadow: selected
                    ? "0 1px 2px rgba(15, 23, 42, 0.08)"
                    : "none",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenedor con scroll vertical acotado */}
      {filteredSessions.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "28px 16px",
            backgroundColor: "#F8FAFC",
            border: "1px dashed #CBD5E1",
            borderRadius: "10px",
            color: "#64748B",
            fontSize: "14px",
          }}
        >
          <p style={{ margin: "0 0 10px 0", fontWeight: "600" }}>
            {hasFilters
              ? "No hay pruebas que coincidan con los filtros seleccionados."
              : "Aún no existen sesiones de prueba registradas."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setParticipantFilter("all");
                setStatusFilter("all");
              }}
              style={{
                padding: "6px 12px",
                fontSize: "12.5px",
                fontWeight: "700",
                borderRadius: "7px",
                border: "1px solid #0F766E",
                backgroundColor: "#FFFFFF",
                color: "#0F766E",
                cursor: "pointer",
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div
          className="vertical-scroll-container"
          style={{
            maxHeight: isDesktop ? "320px" : "360px",
            overflowY: "auto",
            overflowX: "auto",
            border: "1px solid #E2E8F0",
            borderRadius: "10px",
            backgroundColor: "#FFFFFF",
          }}
        >
          {isDesktop ? (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "13.5px",
              }}
            >
              <thead
                style={{
                  backgroundColor: "#F8FAFC",
                  textAlign: "left",
                  position: "sticky",
                  top: 0,
                  zIndex: 1,
                }}
              >
                <tr>
                  <th
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #E2E8F0",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      color: "#64748B",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Participante
                  </th>
                  <th
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #E2E8F0",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      color: "#64748B",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Estado
                  </th>
                  <th
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #E2E8F0",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      color: "#64748B",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Fecha y Hora
                  </th>
                  <th
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #E2E8F0",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      color: "#64748B",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Duración
                  </th>
                  {onInspectSession && (
                    <th
                      style={{
                        padding: "10px 14px",
                        borderBottom: "1px solid #E2E8F0",
                        fontSize: "11.5px",
                        fontWeight: "700",
                        color: "#64748B",
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
                        textAlign: "right",
                      }}
                    >
                      Acción
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((s) => {
                  const fullName = getFullName(s);
                  const isActive = s.estado === "activa";
                  const isViewing = activeGraphSessionId === s.id_sesion;
                  const { date, time } = formatSessionDate(s.fecha_inicio);
                  const duration = formatDuration(
                    s.fecha_inicio,
                    s.fecha_fin,
                    isActive,
                  );

                  return (
                    <tr
                      key={s.id_sesion}
                      style={{
                        borderBottom: "1px solid #F1F5F9",
                        backgroundColor: isViewing ? "#F0FDFA" : "#FFFFFF",
                      }}
                    >
                      <td style={{ padding: "10px 14px" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: "30px",
                              height: "30px",
                              borderRadius: "50%",
                              backgroundColor: isActive ? "#FEE2E2" : "#F0FDFA",
                              color: isActive ? "#B91C1C" : "#0F766E",
                              border: `1px solid ${isActive ? "#FECACA" : "#CCFBF1"}`,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "11.5px",
                              fontWeight: "800",
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(fullName)}
                          </span>
                          <span
                            style={{
                              fontWeight: "600",
                              color: "#0F172A",
                            }}
                          >
                            {fullName}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            backgroundColor: isActive ? "#FEF2F2" : "#ECFDF5",
                            color: isActive ? "#B91C1C" : "#047857",
                            border: `1px solid ${isActive ? "#FECACA" : "#A7F3D0"}`,
                            padding: "3px 9px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: "700",
                            letterSpacing: "0.02em",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              backgroundColor: isActive ? "#DC2626" : "#059669",
                            }}
                          />
                          {isActive ? "EN CURSO" : "FINALIZADA"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                        <span style={{ fontWeight: "600", color: "#334155" }}>
                          {date}
                        </span>
                        {time && (
                          <span
                            style={{
                              color: "#64748B",
                              marginLeft: "6px",
                              fontSize: "12.5px",
                            }}
                          >
                            {time}
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "10px 14px",
                          color: isActive ? "#B91C1C" : "#475569",
                          fontWeight: isActive ? "700" : "500",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {duration}
                      </td>
                      {onInspectSession && (
                        <td
                          style={{
                            padding: "10px 14px",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onInspectSession(s)}
                            style={{
                              padding: "5px 11px",
                              fontSize: "12px",
                              fontWeight: "700",
                              borderRadius: "7px",
                              border: isViewing
                                ? "1px solid #0F766E"
                                : "1px solid #CBD5E1",
                              backgroundColor: isViewing
                                ? "#0F766E"
                                : "#F8FAFC",
                              color: isViewing ? "#FFFFFF" : "#334155",
                              cursor: "pointer",
                            }}
                          >
                            {isViewing ? "Visualizando" : "Ver gráfico"}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {filteredSessions.map((s, idx) => {
                const fullName = getFullName(s);
                const isActive = s.estado === "activa";
                const isViewing = activeGraphSessionId === s.id_sesion;
                const { date, time } = formatSessionDate(s.fecha_inicio);
                const duration = formatDuration(
                  s.fecha_inicio,
                  s.fecha_fin,
                  isActive,
                );

                return (
                  <div
                    key={s.id_sesion}
                    style={{
                      padding: "12px 14px",
                      borderBottom:
                        idx < filteredSessions.length - 1
                          ? "1px solid #F1F5F9"
                          : "none",
                      backgroundColor: isViewing ? "#F0FDFA" : "#FFFFFF",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: "700",
                          fontSize: "14px",
                          color: "#0F172A",
                        }}
                      >
                        {fullName}
                      </span>
                      <span
                        style={{
                          backgroundColor: isActive ? "#FEF2F2" : "#ECFDF5",
                          color: isActive ? "#B91C1C" : "#047857",
                          border: `1px solid ${isActive ? "#FECACA" : "#A7F3D0"}`,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          fontSize: "10.5px",
                          fontWeight: "700",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {isActive ? "EN CURSO" : "FINALIZADA"}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "12.5px",
                        color: "#475569",
                      }}
                    >
                      <span>
                        {date} {time ? `· ${time}` : ""} ({duration})
                      </span>
                      {onInspectSession && (
                        <button
                          type="button"
                          onClick={() => onInspectSession(s)}
                          style={{
                            padding: "5px 10px",
                            fontSize: "12px",
                            fontWeight: "700",
                            borderRadius: "7px",
                            border: isViewing
                              ? "1px solid #0F766E"
                              : "1px solid #CBD5E1",
                            backgroundColor: isViewing ? "#0F766E" : "#F8FAFC",
                            color: isViewing ? "#FFFFFF" : "#334155",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {isViewing ? "Visualizando" : "Ver gráfico"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
