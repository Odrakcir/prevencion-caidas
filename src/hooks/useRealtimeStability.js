import { useState, useEffect } from "react";
import { supabase } from "../services/supabaseClient";
import { fetchTelemetryBySessionIds } from "../services/sessionService";

// Recibe sessionIds (string o arreglo), opcionalmente isHistoryMode y enableRealtime
// Solo abre suscripción Realtime cuando enableRealtime es true (sesión activa en curso)
export function useRealtimeStability(
  sessionIds,
  isHistoryMode = false,
  enableRealtime = false,
) {
  const [liveData, setLiveData] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const idsKey = JSON.stringify(sessionIds ?? null);

  useEffect(() => {
    const ids = Array.isArray(sessionIds)
      ? sessionIds.filter(Boolean)
      : sessionIds
        ? [sessionIds]
        : [];

    // Si no existen sesiones registradas, mantenemos el gráfico vacío (sin datos mock)
    if (ids.length === 0) {
      setLiveData([]);
      setIsConnected(false);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setLiveData([]);

    const loadHistory = async () => {
      try {
        const data = await fetchTelemetryBySessionIds(ids);
        if (!isMounted) return;

        // Cargamos todos los registros de la sesión (el gráfico usa scroll horizontal para sesiones largas)
        setLiveData(data.map(formatSingleEvent));
      } catch (err) {
        console.error("Error cargando historial:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadHistory();

    // Solo nos suscribimos en tiempo real cuando existe una prueba activa en curso (enableRealtime)
    if (!isHistoryMode && enableRealtime && ids.length === 1) {
      const channel = supabase
        .channel(`sesion-${ids[0]}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "eventos_telemetria",
            filter: `id_sesion=eq.${ids[0]}`,
          },
          (payload) => {
            const newEvent = formatSingleEvent(payload.new);
            setLiveData((prev) => {
              if (prev.some((item) => item.id === newEvent.id)) return prev;
              return [...prev, newEvent];
            });
          },
        )
        .subscribe((status) => {
          if (isMounted) setIsConnected(status === "SUBSCRIBED");
        });

      return () => {
        isMounted = false;
        supabase.removeChannel(channel);
      };
    }

    setIsConnected(false);
    return () => {
      isMounted = false;
    };
  }, [idsKey, isHistoryMode, enableRealtime]);

  return { liveData, isConnected, isLoading };
}

// Convierte de forma segura un campo numérico del payload (sin advertencias ni NaN)
function toSafeNumber(value, fallback = 0) {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// Parsea el payload cinemático ignorando de forma segura campos plantares heredados
// (fsr_muestras, n_apoyo, estado_pie, cadencia, presion_max_intervalo, BLE)
export function parseKinematicPayload(rawPayload) {
  if (!rawPayload) return {};
  if (typeof rawPayload === "string") {
    try {
      const parsed = JSON.parse(rawPayload);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof rawPayload === "object" ? rawPayload : {};
}

// Calcula la estabilidad exclusivamente mediante cinemática del tronco (nodo cintura L3-L5, fw v3.1-mvp-cintura)
export function computeLumbarStability(rawPayload) {
  const data = parseKinematicPayload(rawPayload);

  const ax = toSafeNumber(data.ax, 0);
  const ay =
    data.ay !== undefined && data.ay !== null
      ? toSafeNumber(data.ay, 9.81)
      : 9.81;
  const az = toSafeNumber(data.az, 0);

  // 1. Magnitud de Aceleración Total |A| = sqrt(ax^2 + ay^2 + az^2)
  // Utiliza aceleracion_total provista por el payload si es válida (> 0), o la calcula con ax, ay, az
  const computedMagnitude = Math.sqrt(ax * ax + ay * ay + az * az);
  const payloadAccelTotal = toSafeNumber(data.aceleracion_total, NaN);
  const accelTotalRaw =
    Number.isFinite(payloadAccelTotal) && payloadAccelTotal > 0
      ? payloadAccelTotal
      : computedMagnitude;

  // 2. Ángulo de Inclinación Postural del Tronco (theta en grados)
  // En el montaje del cinturón, la gravedad (~9.8 m/s²) se registra en el eje vertical ay.
  // Se usa la magnitud absoluta de ay para independizar el cálculo del signo/orientación del sensor.
  const ayVert = Math.abs(ay);
  const cosAngle =
    accelTotalRaw > 0 ? Math.min(1, Math.max(-1, ayVert / accelTotalRaw)) : 1;
  const theta = Math.acos(cosAngle) * (180 / Math.PI);

  // Aceleración dinámica cuadrática media (RMS dinámico en m/s²)
  const rmsRaw = Math.max(0, toSafeNumber(data.imu_dinamica_rms_ms2, 0));

  // 3. Cálculo del Índice de Estabilidad (%) calibrado a la lordosis lumbar anatómica (L3–L5)
  // Solo el nivel 20% (franja roja 0–49%) califica como alerta crítica;
  // el nivel 60% pertenece a Precaución (50–79%) como observación preventiva (NO suma alertas).
  let stability;
  let eventType;
  let stateLabel;
  let alertLabel;
  let observationLabel;
  let isAlert;
  let isCaution;

  if (theta <= 25 && rmsRaw < 0.6) {
    // Prioridad 1 — Reposo Estable (100%): tolera la lordosis lumbar natural en reposo (15°–25°)
    stability = 100;
    eventType = "estable";
    stateLabel = "Reposo Estable";
    alertLabel = null;
    observationLabel = null;
    isAlert = false;
    isCaution = false;
  } else if (theta <= 30 && rmsRaw <= 2.4) {
    // Prioridad 2 — Marcha Normal / Dinámica Estable (90%)
    stability = 90;
    eventType = "normal";
    stateLabel = "Marcha Normal";
    alertLabel = null;
    observationLabel = null;
    isAlert = false;
    isCaution = false;
  } else if (theta > 42 || rmsRaw > 3.8) {
    // Prioridad 4 — Desbalance Severo (20%): único nivel crítico que suma alertas
    // Se evalúa antes que Precaución para que un pico severo nunca quede enmascarado por la otra variable.
    stability = 20;
    eventType = "alerta";
    stateLabel = "Inestabilidad Severa de Tronco";
    alertLabel = "Inestabilidad Severa de Tronco";
    observationLabel = null;
    isAlert = true;
    isCaution = false;
  } else {
    // Prioridad 3 — Observación Preventiva / Balanceo (60%):
    // (theta > 30 && theta <= 42) || (rmsRaw > 2.4 && rmsRaw <= 3.8) sin exceder umbrales severos
    stability = 60;
    eventType = "marcha";
    stateLabel = "Precaución / Balanceo de Tronco";
    alertLabel = null;
    observationLabel = "Observación: Balanceo de Tronco (Precaución)";
    isAlert = false;
    isCaution = true;
  }

  // Métricas adicionales del nodo lumbar (MPU6050)
  const mpuOk = data.mpu_ok === true;
  const activityPct = Math.round(
    Math.max(0, Math.min(100, toSafeNumber(data.imu_actividad_pct, 0))),
  );
  const trunkGyro = Number(
    Math.max(0, toSafeNumber(data.imu_giro_medio_rads, 0)).toFixed(2),
  );
  const payloadAccelMax = toSafeNumber(data.aceleracion_max, NaN);
  const accelMax = Number(
    (Number.isFinite(payloadAccelMax) && payloadAccelMax >= 0
      ? payloadAccelMax
      : accelTotalRaw
    ).toFixed(2),
  );

  const tilt = Number(theta.toFixed(1));
  const accelTotal = Number(accelTotalRaw.toFixed(2));
  const rmsDynamic = Number(rmsRaw.toFixed(2));
  const firmware =
    typeof data.version_fw === "string"
      ? data.version_fw
      : typeof data.fw === "string"
        ? data.fw
        : typeof data.firmware === "string"
          ? data.firmware
          : null;

  return {
    stability,
    eventType,
    stateLabel,
    alertLabel,
    observationLabel,
    alert: isAlert,
    isAlert,
    isCaution,
    tilt,
    accelTotal,
    accelMax,
    rmsDynamic,
    activityPct,
    trunkGyro,
    mpuOk,
    firmware,
  };
}

// Resume un arreglo crudo de filas de eventos_telemetria en promedios lumbares
export function summarizeLumbarTelemetry(telemetryRows = []) {
  if (!Array.isArray(telemetryRows) || telemetryRows.length === 0) {
    return null;
  }

  let sumStability = 0;
  let sumTilt = 0;
  let sumAccel = 0;
  let sumRms = 0;
  let sumActivity = 0;
  let sumGyro = 0;
  let peakAccel = 0;
  let alertsCount = 0;

  telemetryRows.forEach((event) => {
    const computed = computeLumbarStability(event?.datos_cinematicos);
    sumStability += computed.stability;
    sumTilt += computed.tilt;
    sumAccel += computed.accelTotal;
    sumRms += computed.rmsDynamic;
    sumActivity += computed.activityPct;
    sumGyro += computed.trunkGyro;
    peakAccel = Math.max(peakAccel, computed.accelMax);
    if (computed.isAlert) alertsCount += 1;
  });

  const count = telemetryRows.length;
  return {
    avgStability: Math.round(sumStability / count),
    avgTilt: Number((sumTilt / count).toFixed(1)),
    avgAccel: Number((sumAccel / count).toFixed(2)),
    avgRms: Number((sumRms / count).toFixed(2)),
    avgActivity: Math.round(sumActivity / count),
    avgGyro: Number((sumGyro / count).toFixed(2)),
    maxAccel: Number(peakAccel.toFixed(2)),
    alertsCount,
    totalSamples: count,
  };
}

// Formatea un registro crudo de eventos_telemetria
export function formatSingleEvent(event) {
  const metrics = computeLumbarStability(event?.datos_cinematicos);

  const fechaObj = new Date(event.fecha_hora);
  const horaCorta = fechaObj.toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const fechaCompleta = fechaObj
    .toLocaleString("es-CL", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", " ·");

  const roundedStability = Math.round(metrics.stability);

  return {
    id: event.id_evento || `${event.id_sesion}-${event.fecha_hora}`,
    sessionId: event.id_sesion || null,
    rawDate: event.fecha_hora,
    time: horaCorta,
    fullTime: fechaCompleta,
    stability: roundedStability,
    label:
      roundedStability >= 80
        ? "Estable"
        : roundedStability >= 50
          ? "Precaución"
          : "Alerta Preventiva",
    stateLabel: metrics.stateLabel,
    statusColor:
      roundedStability >= 80
        ? "#059669"
        : roundedStability >= 50
          ? "#D97706"
          : "#EF4444",
    event: metrics.alertLabel,
    observation: metrics.observationLabel,
    eventType: metrics.eventType,
    alert: metrics.isAlert,
    isAlert: metrics.isAlert,
    isCaution: metrics.isCaution,
    tilt: metrics.tilt,
    accelTotal: metrics.accelTotal,
    accelMax: metrics.accelMax,
    rmsDynamic: metrics.rmsDynamic,
    activityPct: metrics.activityPct,
    trunkGyro: metrics.trunkGyro,
    mpuOk: metrics.mpuOk,
    firmware: metrics.firmware,
    detail: `${metrics.stateLabel}. Inclinación: ${metrics.tilt}° · RMS dinámico: ${metrics.rmsDynamic.toFixed(2)} m/s².`,
  };
}

// Obtiene clave local YYYY-MM-DD sin desfase de zona horaria UTC
function getLocalDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Agrupa los registros reales por día calendario local con métricas completas
export function processWeeklyData(telemetryData) {
  if (!telemetryData || telemetryData.length === 0) return [];

  const groupedByDay = {};

  telemetryData.forEach((event) => {
    if (!event.rawDate) return;
    const dateObj = new Date(event.rawDate);
    if (Number.isNaN(dateObj.getTime())) return;

    const dateKey = getLocalDateKey(dateObj);

    if (!groupedByDay[dateKey]) {
      const rawDay = dateObj
        .toLocaleDateString("es-CL", { weekday: "short" })
        .replace(".", "");
      const dayName = rawDay.charAt(0).toUpperCase() + rawDay.slice(1);
      const shortDate = `${String(dateObj.getDate()).padStart(2, "0")}/${String(
        dateObj.getMonth() + 1,
      ).padStart(2, "0")}`;
      const longDateRaw = dateObj.toLocaleDateString("es-CL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const longDate =
        longDateRaw.charAt(0).toUpperCase() + longDateRaw.slice(1);
      const year = dateObj.getFullYear();
      const shortDateWithYear = `${shortDate}/${String(year).slice(-2)}`;

      groupedByDay[dateKey] = {
        dateKey,
        year,
        dayName,
        shortDate,
        shortDateWithYear,
        longDate,
        totalStability: 0,
        minStability: 100,
        maxStability: 0,
        totalTilt: 0,
        totalRms: 0,
        totalActivity: 0,
        maxAccel: 0,
        count: 0,
        alertsCount: 0,
        sessions: new Set(),
      };
    }

    const bucket = groupedByDay[dateKey];
    bucket.totalStability += event.stability;
    bucket.minStability = Math.min(bucket.minStability, event.stability);
    bucket.maxStability = Math.max(bucket.maxStability, event.stability);
    bucket.totalTilt += Number(event.tilt) || 0;
    bucket.totalRms += Number(event.rmsDynamic) || 0;
    bucket.totalActivity += Number(event.activityPct) || 0;
    bucket.maxAccel = Math.max(bucket.maxAccel, Number(event.accelMax) || 0);
    bucket.count += 1;
    if (event.isAlert || event.event) bucket.alertsCount += 1;
    if (event.sessionId) bucket.sessions.add(event.sessionId);
  });

  const weeklyArray = Object.values(groupedByDay)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((bucket) => {
      const avg = Math.round(bucket.totalStability / bucket.count);
      const avgTilt = Number((bucket.totalTilt / bucket.count).toFixed(1));
      const avgRms = Number((bucket.totalRms / bucket.count).toFixed(2));
      const avgActivity = Math.round(bucket.totalActivity / bucket.count);

      return {
        dateKey: bucket.dateKey,
        year: bucket.year,
        time: bucket.dayName,
        shortDate: bucket.shortDate,
        shortDateWithYear: bucket.shortDateWithYear,
        fullTime: bucket.longDate,
        stability: avg,
        minStability: bucket.minStability,
        maxStability: bucket.maxStability,
        label:
          avg >= 80 ? "Estable" : avg >= 50 ? "Precaución" : "Alerta Crítica",
        statusColor:
          avg >= 80 ? "#059669" : avg >= 50 ? "#D97706" : "#DC2626",
        event:
          bucket.alertsCount > 0
            ? `${bucket.alertsCount} evento${bucket.alertsCount > 1 ? "s" : ""} de inestabilidad`
            : null,
        alertsCount: bucket.alertsCount,
        sessionsCount: bucket.sessions.size || 1,
        sampleCount: bucket.count,
        tilt: avgTilt,
        rmsDynamic: avgRms,
        activityPct: avgActivity,
        accelMax: Number(bucket.maxAccel.toFixed(2)),
        detail: `Promedio diario: ${avg}% (${bucket.count} lecturas, ${bucket.alertsCount} alertas).`,
      };
    });

  // Retornar el historial completo de días con actividad registrada (orden cronológico)
  return weeklyArray;
}

// Calcula el lunes local de la semana de una fecha dada (para agrupar por semana calendario)
function getWeekBounds(dateObj) {
  const local = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate(),
  );
  const day = local.getDay(); // 0=Dom, 1=Lun, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(local);
  monday.setDate(local.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmtShort = (d) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

  return {
    weekKey: getLocalDateKey(monday),
    rangeLabel: `${fmtShort(monday)} – ${fmtShort(sunday)}`,
  };
}

/**
 * Analiza la evolución longitudinal de la marcha por SEMANAS y por DÍAS
 * usando toda la telemetría del participante (sin recorte a 7 días)
 * para identificar posibles deterioros, estabilidad o mejoras.
 */
export function analyzeGaitProgression(telemetryData) {
  if (!telemetryData || telemetryData.length === 0) {
    return {
      daily: [],
      weekly: [],
      globalAvgStability: 0,
      globalAvgTilt: 0,
      globalAvgRms: 0,
      globalAvgActivity: 0,
      globalAvgGyro: 0,
      globalMaxAccel: 0,
      totalSamples: 0,
      eventBreakdown: {
        estable: 0,
        marcha_normal: 0,
        inestabilidad_tronco: 0,
        riesgo_inestabilidad: 0,
      },
      daysWithAlerts: 0,
      totalAlerts: 0,
      dateRangeLabel: "Sin registros",
      dailyTrend: {
        status: "insufficient",
        label: "Sin datos suficientes",
        color: "#475569",
        bg: "#F8FAFC",
        delta: null,
        summary: "No existen registros de telemetría para evaluar evolución.",
      },
      weeklyTrend: {
        status: "insufficient",
        label: "Sin comparación inter-semanal aún",
        color: "#475569",
        bg: "#F8FAFC",
        delta: null,
        summary:
          "Se requieren sesiones en al menos 2 semanas distintas para evaluar cambios entre semanas.",
      },
    };
  }

  const dailyBuckets = {};
  const weeklyBuckets = {};
  let totalStabAll = 0;
  let totalTiltAll = 0;
  let totalRmsAll = 0;
  let totalActivityAll = 0;
  let totalGyroAll = 0;
  let maxAccelAll = 0;
  let validCountAll = 0;
  let totalAlertsAll = 0;
  const eventBreakdown = {
    estable: 0,
    marcha_normal: 0,
    inestabilidad_tronco: 0,
    riesgo_inestabilidad: 0,
  };

  telemetryData.forEach((event) => {
    if (!event?.rawDate) return;
    const dateObj = new Date(event.rawDate);
    if (Number.isNaN(dateObj.getTime())) return;

    const dateKey = getLocalDateKey(dateObj);
    const { weekKey, rangeLabel } = getWeekBounds(dateObj);

    const stability = Number(event.stability) || 0;
    const tilt = Number(event.tilt) || 0;
    const rmsDynamic = Number(event.rmsDynamic) || 0;
    const activityPct = Number(event.activityPct) || 0;
    const trunkGyro = Number(event.trunkGyro) || 0;
    const accelMax = Number(event.accelMax) || 0;
    const hasAlert = Boolean(
      event.isAlert || (event.event !== null && event.event !== undefined),
    );

    totalStabAll += stability;
    totalTiltAll += tilt;
    totalRmsAll += rmsDynamic;
    totalActivityAll += activityPct;
    totalGyroAll += trunkGyro;
    maxAccelAll = Math.max(maxAccelAll, accelMax);
    validCountAll += 1;
    if (hasAlert) totalAlertsAll += 1;

    const eventTypeAlias = {
      estable: "estable",
      normal: "marcha_normal",
      marcha_normal: "marcha_normal",
      marcha: "inestabilidad_tronco",
      inestabilidad_tronco: "inestabilidad_tronco",
      alerta: "riesgo_inestabilidad",
      riesgo_inestabilidad: "riesgo_inestabilidad",
    };
    const breakdownKey = event.eventType ? eventTypeAlias[event.eventType] : null;
    if (breakdownKey && eventBreakdown[breakdownKey] !== undefined) {
      eventBreakdown[breakdownKey] += 1;
    } else if (stability >= 95) {
      eventBreakdown.estable += 1;
    } else if (stability >= 80) {
      eventBreakdown.marcha_normal += 1;
    } else if (stability >= 50) {
      eventBreakdown.inestabilidad_tronco += 1;
    } else {
      eventBreakdown.riesgo_inestabilidad += 1;
    }

    if (!dailyBuckets[dateKey]) {
      const longDateRaw = dateObj.toLocaleDateString("es-CL", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const dateLabel =
        longDateRaw.charAt(0).toUpperCase() + longDateRaw.slice(1);

      dailyBuckets[dateKey] = {
        dateKey,
        dateLabel,
        totalStability: 0,
        minStability: 100,
        totalTilt: 0,
        totalRms: 0,
        totalActivity: 0,
        totalGyro: 0,
        maxAccel: 0,
        count: 0,
        alertsCount: 0,
      };
    }

    const db = dailyBuckets[dateKey];
    db.totalStability += stability;
    db.minStability = Math.min(db.minStability, stability);
    db.totalTilt += tilt;
    db.totalRms += rmsDynamic;
    db.totalActivity += activityPct;
    db.totalGyro += trunkGyro;
    db.maxAccel = Math.max(db.maxAccel, accelMax);
    db.count += 1;
    if (hasAlert) db.alertsCount += 1;

    if (!weeklyBuckets[weekKey]) {
      weeklyBuckets[weekKey] = {
        weekKey,
        rangeLabel,
        daysSet: new Set(),
        totalStability: 0,
        minStability: 100,
        totalTilt: 0,
        totalRms: 0,
        totalActivity: 0,
        totalGyro: 0,
        maxAccel: 0,
        count: 0,
        alertsCount: 0,
      };
    }

    const wb = weeklyBuckets[weekKey];
    wb.daysSet.add(dateKey);
    wb.totalStability += stability;
    wb.minStability = Math.min(wb.minStability, stability);
    wb.totalTilt += tilt;
    wb.totalRms += rmsDynamic;
    wb.totalActivity += activityPct;
    wb.totalGyro += trunkGyro;
    wb.maxAccel = Math.max(wb.maxAccel, accelMax);
    wb.count += 1;
    if (hasAlert) wb.alertsCount += 1;
  });

  // 1. Serie diaria ordenada cronológicamente con variación día vs. día anterior
  const dailySorted = Object.values(dailyBuckets).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey),
  );

  const daily = dailySorted.map((b, idx) => {
    const avgStability = Math.round(b.totalStability / b.count);
    const avgTilt = Number((b.totalTilt / b.count).toFixed(1));
    const avgRms = Number((b.totalRms / b.count).toFixed(2));
    const avgActivity = Math.round(b.totalActivity / b.count);
    const avgGyro = Number((b.totalGyro / b.count).toFixed(2));
    const maxAccel = Number(b.maxAccel.toFixed(2));
    const prevAvg =
      idx > 0
        ? Math.round(
            dailySorted[idx - 1].totalStability / dailySorted[idx - 1].count,
          )
        : null;
    const delta = prevAvg !== null ? avgStability - prevAvg : null;

    let statusLabel = "Día inicial";
    let statusColor = "#475569";
    if (delta !== null) {
      if (delta <= -5) {
        statusLabel = "Descenso relevante";
        statusColor = "#DC2626";
      } else if (delta >= 5) {
        statusLabel = "Mejora";
        statusColor = "#059669";
      } else {
        statusLabel = "Estable";
        statusColor = "#0F766E";
      }
    }

    return {
      dateKey: b.dateKey,
      dateLabel: b.dateLabel,
      avgStability,
      minStability: b.minStability,
      avgTilt,
      avgRms,
      avgActivity,
      avgGyro,
      maxAccel,
      alertsCount: b.alertsCount,
      sampleCount: b.count,
      delta,
      statusLabel,
      statusColor,
    };
  });

  // 2. Serie semanal ordenada cronológicamente con variación semana vs. semana anterior
  const weeklySorted = Object.values(weeklyBuckets).sort((a, b) =>
    a.weekKey.localeCompare(b.weekKey),
  );

  const weekly = weeklySorted.map((b, idx) => {
    const avgStability = Math.round(b.totalStability / b.count);
    const avgTilt = Number((b.totalTilt / b.count).toFixed(1));
    const avgRms = Number((b.totalRms / b.count).toFixed(2));
    const avgActivity = Math.round(b.totalActivity / b.count);
    const avgGyro = Number((b.totalGyro / b.count).toFixed(2));
    const maxAccel = Number(b.maxAccel.toFixed(2));
    const prevAvg =
      idx > 0
        ? Math.round(
            weeklySorted[idx - 1].totalStability / weeklySorted[idx - 1].count,
          )
        : null;
    const delta = prevAvg !== null ? avgStability - prevAvg : null;

    let statusLabel = "Semana base";
    let statusColor = "#475569";
    if (delta !== null) {
      if (delta <= -5) {
        statusLabel = "Posible deterioro";
        statusColor = "#DC2626";
      } else if (delta >= 5) {
        statusLabel = "Mejora semanal";
        statusColor = "#059669";
      } else {
        statusLabel = "Estable";
        statusColor = "#0F766E";
      }
    }

    return {
      weekNumber: idx + 1,
      weekKey: b.weekKey,
      rangeLabel: b.rangeLabel,
      daysCount: b.daysSet.size,
      avgStability,
      minStability: b.minStability,
      avgTilt,
      avgRms,
      avgActivity,
      avgGyro,
      maxAccel,
      alertsCount: b.alertsCount,
      sampleCount: b.count,
      delta,
      statusLabel,
      statusColor,
    };
  });

  const denom = Math.max(validCountAll, 1);
  const globalAvgStability =
    validCountAll > 0 ? Math.round(totalStabAll / denom) : 0;
  const globalAvgTilt =
    validCountAll > 0 ? Number((totalTiltAll / denom).toFixed(1)) : 0;
  const globalAvgRms =
    validCountAll > 0 ? Number((totalRmsAll / denom).toFixed(2)) : 0;
  const globalAvgActivity =
    validCountAll > 0 ? Math.round(totalActivityAll / denom) : 0;
  const globalAvgGyro =
    validCountAll > 0 ? Number((totalGyroAll / denom).toFixed(2)) : 0;
  const globalMaxAccel = Number(maxAccelAll.toFixed(2));
  const daysWithAlerts = daily.filter((d) => d.alertsCount > 0).length;

  const dateRangeLabel =
    daily.length > 1
      ? `${daily[0].dateLabel} al ${daily[daily.length - 1].dateLabel}`
      : daily.length === 1
        ? daily[0].dateLabel
        : "Sin registros";

  // 3. Evaluación de tendencia diaria (primer día vs último día + días con descenso)
  let dailyTrend = {
    status: "insufficient",
    label: "Solo 1 día registrado",
    color: "#475569",
    bg: "#F8FAFC",
    delta: null,
    summary:
      "Se cuenta con un solo día de medición. Registra sesiones en días adicionales para detectar variaciones diarias.",
  };

  if (daily.length >= 2) {
    const first = daily[0];
    const last = daily[daily.length - 1];
    const diff = last.avgStability - first.avgStability;
    const dropDays = daily.filter((d) => d.delta !== null && d.delta <= -5).length;

    if (diff <= -5 || (last.alertsCount > first.alertsCount && diff < 0)) {
      dailyTrend = {
        status: "deterioration",
        label: "Indicio de deterioro diario",
        color: "#991B1B",
        bg: "#FEF2F2",
        delta: diff,
        summary: `La estabilidad diaria disminuyó ${Math.abs(diff)} puntos porcentuales desde el primer día (${first.avgStability}%) hasta el más reciente (${last.avgStability}%)${dropDays > 0 ? `, registrando ${dropDays} ${dropDays === 1 ? "jornada" : "jornadas"} con caída ≥ 5%` : ""}.`,
      };
    } else if (diff >= 5) {
      dailyTrend = {
        status: "improvement",
        label: "Tendencia diaria favorable",
        color: "#065F46",
        bg: "#ECFDF5",
        delta: diff,
        summary: `La estabilidad diaria aumentó +${diff} puntos porcentuales desde el primer día (${first.avgStability}%) hasta el último registro (${last.avgStability}%).`,
      };
    } else {
      dailyTrend = {
        status: "stable",
        label: "Comportamiento diario estable",
        color: "#115E59",
        bg: "#F0FDFA",
        delta: diff,
        summary: `La estabilidad se mantuvo dentro de un rango estable (${diff >= 0 ? `+${diff}` : diff} pts entre el primer día con ${first.avgStability}% y el más reciente con ${last.avgStability}%)${dropDays > 0 ? `, aunque se observaron ${dropDays} descensos puntuales que conviene monitorear` : ""}.`,
      };
    }
  }

  // 4. Evaluación de tendencia semanal (primera semana vs última semana)
  let weeklyTrend = {
    status: "insufficient",
    label: "1 semana registrada",
    color: "#475569",
    bg: "#F8FAFC",
    delta: null,
    summary:
      "Todas las sesiones registradas corresponden a una misma semana calendario. Al incorporar pruebas en semanas siguientes se calculará el deterioro o mejora inter-semanal.",
  };

  if (weekly.length >= 2) {
    const firstW = weekly[0];
    const lastW = weekly[weekly.length - 1];
    const wDiff = lastW.avgStability - firstW.avgStability;
    const firstRate = firstW.alertsCount / Math.max(firstW.daysCount, 1);
    const lastRate = lastW.alertsCount / Math.max(lastW.daysCount, 1);
    const alertsIncreased = lastRate > firstRate + 0.5;

    if (wDiff <= -5 || (alertsIncreased && wDiff <= -2)) {
      weeklyTrend = {
        status: "deterioration",
        label: "Posible deterioro entre semanas",
        color: "#991B1B",
        bg: "#FEF2F2",
        delta: wDiff,
        summary: `Al comparar la Semana 1 (${firstW.avgStability}%, ${firstW.alertsCount} alertas) con la Semana ${lastW.weekNumber} (${lastW.avgStability}%, ${lastW.alertsCount} alertas), se observa un descenso de ${Math.abs(wDiff)} puntos en la estabilidad semanal.`,
      };
    } else if (wDiff >= 5) {
      weeklyTrend = {
        status: "improvement",
        label: "Evolución semanal favorable",
        color: "#065F46",
        bg: "#ECFDF5",
        delta: wDiff,
        summary: `Entre la Semana 1 (${firstW.avgStability}%) y la Semana ${lastW.weekNumber} (${lastW.avgStability}%) se observa una mejora de +${wDiff} puntos en la estabilidad promedio semanal.`,
      };
    } else {
      weeklyTrend = {
        status: "stable",
        label: "Estabilidad sostenida entre semanas",
        color: "#115E59",
        bg: "#F0FDFA",
        delta: wDiff,
        summary: `Sin indicios de deterioro significativo entre la Semana 1 (${firstW.avgStability}%) y la Semana ${lastW.weekNumber} (${lastW.avgStability}%, variación de ${wDiff >= 0 ? `+${wDiff}` : wDiff} pts).`,
      };
    }
  }

  return {
    daily,
    weekly,
    globalAvgStability,
    globalAvgTilt,
    globalAvgRms,
    globalAvgActivity,
    globalAvgGyro,
    globalMaxAccel,
    totalSamples: validCountAll,
    eventBreakdown,
    daysWithAlerts,
    totalAlerts: totalAlertsAll,
    dateRangeLabel,
    dailyTrend,
    weeklyTrend,
  };
}
