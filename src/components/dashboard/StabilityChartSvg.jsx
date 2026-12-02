import { useRef, useEffect, useState } from "react";
import { useIsDesktop } from "../../hooks/useDesktop";

export default function StabilityChartSvg({
  filteredDataSet,
  selectedGraphPoint,
  onSelectPoint,
  isHistoryMode,
  graphFilter = "all",
  isInactive = false,
  emptyMessage = "Esperando datos de la sesión...",
}) {
  const isDesktop = useIsDesktop();
  const scrollContainerRef = useRef(null);
  const prevCountRef = useRef(0);
  const prevSignatureRef = useRef("");
  const [containerWidth, setContainerWidth] = useState(0);

  const displayData = filteredDataSet || [];
  const totalPoints = displayData.length;

  // En modo sesión/en vivo con muchos puntos activamos desplazamiento horizontal con eje Y fijo
  const useLiveHorizontalScroll =
    !isHistoryMode && !isInactive && totalPoints > 25;

  // En modo histórico (tanto "Ver Todos" como "Días con Alertas") usamos siempre eje Y fijo
  // con desplazamiento horizontal adaptable para auditar el historial completo sin perder resolución
  const useHistoryScroll = isHistoryMode && !isInactive && totalPoints > 0;
  const useScrollLayout = useLiveHorizontalScroll || useHistoryScroll;

  const firstPointKey =
    displayData[0]?.dateKey || displayData[0]?.id || displayData[0]?.time || "";
  const datasetSignature = `${isHistoryMode ? "hist" : "live"}:${graphFilter}:${firstPointKey}`;

  // Observamos el ancho real del contenedor desplazable para ajustar el ancho mínimo del SVG
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !useScrollLayout) return;

    const updateWidth = (width) => {
      const rounded = Math.floor(width);
      if (rounded > 0) {
        setContainerWidth((prev) => (prev === rounded ? prev : rounded));
      }
    };

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) updateWidth(entry.contentRect.width);
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const handleResize = () => updateWidth(el.clientWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [useScrollLayout]);

  // Al cargar un historial/sesión larga, cambiar filtro o recibir nuevas lecturas estando al final,
  // desplazamos automáticamente hacia el extremo derecho (registros más recientes)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !useScrollLayout) {
      prevCountRef.current = totalPoints;
      prevSignatureRef.current = datasetSignature;
      return;
    }

    const signatureChanged = prevSignatureRef.current !== datasetSignature;
    const wasInitialLoad =
      prevCountRef.current === 0 ||
      Math.abs(totalPoints - prevCountRef.current) > 5;
    const isNearRight = el.scrollWidth - el.clientWidth - el.scrollLeft < 120;

    prevCountRef.current = totalPoints;
    prevSignatureRef.current = datasetSignature;

    if (signatureChanged || wasInitialLoad || isNearRight) {
      const rafId = requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollLeft =
            scrollContainerRef.current.scrollWidth;
        }
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [totalPoints, useScrollLayout, datasetSignature]);

  const scrollToStart = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const scrollToEnd = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        left: scrollContainerRef.current.scrollWidth,
        behavior: "smooth",
      });
    }
  };

  const isPointSelected = (d) => {
    if (!selectedGraphPoint) return false;
    if (isHistoryMode) {
      return (
        (selectedGraphPoint.dateKey &&
          selectedGraphPoint.dateKey === d.dateKey) ||
        selectedGraphPoint.fullTime === d.fullTime
      );
    }
    if (selectedGraphPoint.id && d.id) return selectedGraphPoint.id === d.id;
    return (
      selectedGraphPoint.fullTime === d.fullTime &&
      selectedGraphPoint.time === d.time
    );
  };

  // =========================================================================
  // MODO 1A: HISTÓRICO COMPLETO / DÍAS CON ALERTAS CON SCROLL HORIZONTAL + EJE Y FIJO
  // =========================================================================
  if (useHistoryScroll) {
    const svgHeight = isDesktop ? 300 : 255;
    const chartTop = 28;
    const chartBottom = svgHeight - 48;
    const chartHeight = chartBottom - chartTop;

    const getY = (stability) => {
      const clamped = Math.max(0, Math.min(100, Number(stability) || 0));
      return chartBottom - (clamped / 100) * chartHeight;
    };

    const y100 = getY(100);
    const y80 = getY(80);
    const y50 = getY(50);
    const y0 = getY(0);

    // Ancho fijo por día para garantizar legibilidad constante incluso con decenas o cientos de días
    const slotWidth = isDesktop ? 88 : 72;
    const barWidth = isDesktop ? 40 : 34;
    const padX = isDesktop ? 20 : 14;
    const fallbackWidth = isDesktop ? 860 : 300;
    const viewportWidth = containerWidth || fallbackWidth;

    const requiredWidth = padX * 2 + totalPoints * slotWidth;
    const isOverflowing = requiredWidth > viewportWidth + 2;
    const contentWidth = isOverflowing ? requiredWidth : viewportWidth;

    const effectiveSlotWidth = isOverflowing
      ? slotWidth
      : Math.min(
          isDesktop ? 112 : 84,
          (contentWidth - padX * 2) / Math.max(totalPoints, 1),
        );
    const groupWidth = totalPoints * effectiveSlotWidth;
    const startX = isOverflowing ? padX : (contentWidth - groupWidth) / 2;
    const getBarX = (index) =>
      startX + index * effectiveSlotWidth + effectiveSlotWidth / 2;

    const pathString = displayData
      .map((d, i) => `${i === 0 ? "M" : "L"} ${getBarX(i)} ${getY(d.stability)}`)
      .join(" ");

    const firstDay = displayData[0];
    const lastDay = displayData[totalPoints - 1];
    const spansMultipleYears =
      firstDay?.year && lastDay?.year && firstDay.year !== lastDay.year;

    const getDateCaption = (day) =>
      spansMultipleYears
        ? day?.shortDateWithYear || day?.shortDate || ""
        : day?.shortDate || "";

    const firstDateLabel = getDateCaption(firstDay);
    const lastDateLabel = getDateCaption(lastDay);
    const dateRangeLabel =
      totalPoints === 1
        ? firstDateLabel
        : `${firstDateLabel} – ${lastDateLabel}`;

    const isAlertsFilter = graphFilter === "alerts";
    const summaryPrefix = isAlertsFilter
      ? "Días con alertas:"
      : "Historial completo:";
    const dayUnit = totalPoints === 1 ? "día" : "días";

    return (
      <div
        style={{
          width: "100%",
          backgroundColor: "#FFFFFF",
          border: "1px solid #CBD5E1",
          borderRadius: "12px",
          padding: isDesktop ? "12px 14px 10px" : "10px 8px 8px",
          boxSizing: "border-box",
        }}
      >
        {/* Barra guía de navegación y desplazamiento horizontal */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "8px",
            paddingBottom: "8px",
            borderBottom: "1px solid #F1F5F9",
            fontSize: "12.5px",
            color: "#475569",
          }}
        >
          <span style={{ fontWeight: "600" }}>
            {summaryPrefix}{" "}
            <strong>
              {totalPoints} {dayUnit}
            </strong>
            {dateRangeLabel ? ` (${dateRangeLabel})` : ""}
            {isOverflowing
              ? " · Desliza horizontalmente"
              : " · Vista completa en pantalla"}
          </span>

          {totalPoints > 1 && (
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                onClick={scrollToStart}
                disabled={!isOverflowing}
                title={
                  isOverflowing
                    ? "Ir al primer día registrado"
                    : "Todos los días ya están visibles en pantalla"
                }
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#F8FAFC",
                  color: "#334155",
                  cursor: isOverflowing ? "pointer" : "not-allowed",
                }}
              >
                ← Inicio
              </button>
              <button
                type="button"
                onClick={scrollToEnd}
                disabled={!isOverflowing}
                title={
                  isOverflowing
                    ? "Ir al día más reciente"
                    : "Todos los días ya están visibles en pantalla"
                }
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: `1px solid ${isAlertsFilter ? "#DC2626" : "#0F766E"}`,
                  backgroundColor: isAlertsFilter ? "#FEF2F2" : "#F0FDFA",
                  color: isAlertsFilter ? "#B91C1C" : "#0F766E",
                  cursor: isOverflowing ? "pointer" : "not-allowed",
                }}
              >
                Más reciente →
              </button>
            </div>
          )}
        </div>

        {/* Contenedor Flex: Eje Y fijo a la izquierda + área desplazable a la derecha */}
        <div style={{ display: "flex", alignItems: "stretch", width: "100%" }}>
          {/* Eje Y fijo (siempre visible al hacer scroll) */}
          <svg
            width="46"
            height={svgHeight}
            viewBox={`0 0 46 ${svgHeight}`}
            aria-hidden="true"
            style={{ flexShrink: 0, display: "block" }}
          >
            {[
              { value: 100, y: y100, labelColor: "#065F46" },
              { value: 80, y: y80, labelColor: "#047857" },
              { value: 50, y: y50, labelColor: "#B45309" },
              { value: 0, y: y0, labelColor: "#64748B" },
            ].map((tick) => (
              <text
                key={tick.value}
                x="40"
                y={tick.y + 4}
                fill={tick.labelColor}
                fontSize="11.5"
                fontWeight="700"
                textAnchor="end"
              >
                {tick.value}%
              </text>
            ))}
          </svg>

          {/* Zona desplazable horizontalmente */}
          <div
            ref={scrollContainerRef}
            className="chart-scroll-container"
            style={{
              flex: 1,
              minWidth: 0,
              overflowX: "auto",
              overflowY: "hidden",
              WebkitOverflowScrolling: "touch",
              paddingBottom: "6px",
            }}
          >
            <svg
              width={contentWidth}
              height={svgHeight}
              viewBox={`0 0 ${contentWidth} ${svgHeight}`}
              role="img"
              aria-label={
                isAlertsFilter
                  ? "Gráfico histórico desplazable de días con alertas de inestabilidad"
                  : "Gráfico histórico desplazable de estabilidad promedio por día"
              }
              style={{ display: "block" }}
            >
              {/* Bandas de estabilidad exactas */}
              <rect
                x="0"
                y={y100}
                width={contentWidth}
                height={y80 - y100}
                fill="#ECFDF5"
                opacity="0.75"
              />
              <rect
                x="0"
                y={y80}
                width={contentWidth}
                height={y50 - y80}
                fill="#FFFBEB"
                opacity="0.75"
              />
              <rect
                x="0"
                y={y50}
                width={contentWidth}
                height={y0 - y50}
                fill="#FEF2F2"
                opacity="0.7"
              />

              {/* Líneas horizontales alineadas exactamente con el eje Y fijo */}
              {[
                { value: 100, y: y100, color: "#059669" },
                { value: 80, y: y80, color: "#10B981" },
                { value: 50, y: y50, color: "#D97706" },
                { value: 0, y: y0, color: "#CBD5E1" },
              ].map((tick) => (
                <line
                  key={tick.value}
                  x1="0"
                  y1={tick.y}
                  x2={contentWidth}
                  y2={tick.y}
                  stroke={tick.color}
                  strokeWidth={tick.value === 0 ? "1.5" : "1"}
                  strokeDasharray={tick.value === 0 ? undefined : "4 4"}
                  opacity={tick.value === 0 ? "1" : "0.65"}
                />
              ))}

              {/* Barras diarias clickeables con resolución fija */}
              {displayData.map((d, i) => {
                const cx = getBarX(i);
                const barTop = getY(d.stability);
                const barHeight = Math.max(4, y0 - barTop);
                const selected = isPointSelected(d);
                const hasAlerts = (d.alertsCount || 0) > 0;
                const barColor = d.statusColor || "#0F766E";
                const alertText = `!${d.alertsCount}`;
                const badgeWidth = Math.max(28, alertText.length * 7 + 12);
                const dateCaption = getDateCaption(d);

                return (
                  <g
                    key={d.dateKey || `${d.time}-${i}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelectPoint(d)}
                  >
                    <rect
                      x={cx - effectiveSlotWidth / 2}
                      y={chartTop - 12}
                      width={effectiveSlotWidth}
                      height={chartHeight + 56}
                      fill={
                        selected ? "rgba(15, 118, 110, 0.08)" : "transparent"
                      }
                      rx="6"
                    />

                    <rect
                      x={cx - barWidth / 2}
                      y={barTop}
                      width={barWidth}
                      height={barHeight}
                      rx="6"
                      fill={barColor}
                      opacity={selected ? 0.96 : 0.8}
                      stroke={selected ? "#0F172A" : "none"}
                      strokeWidth={selected ? "2" : "0"}
                    />

                    <text
                      x={cx}
                      y={Math.max(16, barTop - 8)}
                      fill="#0F172A"
                      fontSize="12"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {d.stability}%
                    </text>

                    {hasAlerts && (
                      <g>
                        <rect
                          x={cx - badgeWidth / 2}
                          y={Math.min(y0 - 20, barTop + 6)}
                          width={badgeWidth}
                          height="16"
                          rx="8"
                          fill="#DC2626"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                        <text
                          x={cx}
                          y={Math.min(y0 - 8.5, barTop + 17.5)}
                          fill="#FFFFFF"
                          fontSize="10"
                          fontWeight="800"
                          textAnchor="middle"
                        >
                          {alertText}
                        </text>
                      </g>
                    )}

                    <text
                      x={cx}
                      y={y0 + 19}
                      fill={selected ? "#0F766E" : "#1E293B"}
                      fontSize="12.5"
                      fontWeight={selected ? "800" : "700"}
                      textAnchor="middle"
                    >
                      {d.time}
                    </text>
                    {dateCaption && (
                      <text
                        x={cx}
                        y={y0 + 35}
                        fill={selected ? "#0F766E" : "#64748B"}
                        fontSize="10.5"
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        {dateCaption}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Línea punteada de tendencia diaria */}
              {totalPoints > 1 && (
                <path
                  d={pathString}
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                  opacity="0.45"
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODO 1B: SESIÓN COMPLETA CON DESPLAZAMIENTO HORIZONTAL + EJE Y FIJO
  // =========================================================================
  if (useLiveHorizontalScroll) {
    const svgHeight = isDesktop ? 290 : 240;
    const chartTop = 24;
    const chartBottom = svgHeight - 42;
    const chartHeight = chartBottom - chartTop;

    const getY = (stability) => {
      const clamped = Math.max(0, Math.min(100, Number(stability) || 0));
      return chartBottom - (clamped / 100) * chartHeight;
    };

    const y100 = getY(100);
    const y80 = getY(80);
    const y50 = getY(50);
    const y0 = getY(0);

    // Espaciado adaptable para que incluso miles de lecturas del día se vean limpias y fluidas
    const pxPerPoint =
      totalPoints <= 250
        ? 22
        : totalPoints <= 1000
          ? 14
          : Math.max(8, Math.floor(20000 / totalPoints));

    const padX = 24;
    const minContentWidth = Math.max(680, containerWidth || 0);
    const contentWidth = Math.max(
      minContentWidth,
      padX * 2 + (totalPoints - 1) * pxPerPoint,
    );

    const getX = (index) => padX + index * pxPerPoint;

    const pathString = displayData
      .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.stability)}`)
      .join(" ");

    const areaString = `${pathString} L ${getX(totalPoints - 1)} ${y0} L ${getX(0)} ${y0} Z`;

    // Etiquetas de hora cada ~95px sin superposición
    const labelStep = Math.max(1, Math.ceil(95 / pxPerPoint));
    const shouldShowLabel = (index) => {
      if (index === 0 || index === totalPoints - 1) return true;
      return (
        index % labelStep === 0 &&
        totalPoints - 1 - index >= Math.ceil(labelStep * 0.6)
      );
    };

    const firstTime = displayData[0]?.time || "";
    const lastTime = displayData[totalPoints - 1]?.time || "";
    const isAlertsFilter = graphFilter === "alerts";

    return (
      <div
        style={{
          width: "100%",
          backgroundColor: "#FFFFFF",
          border: "1px solid #CBD5E1",
          borderRadius: "12px",
          padding: isDesktop ? "12px 14px 10px" : "10px 8px 8px",
          boxSizing: "border-box",
        }}
      >
        {/* Barra guía de desplazamiento horizontal */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "8px",
            paddingBottom: "8px",
            borderBottom: "1px solid #F1F5F9",
            fontSize: "12.5px",
            color: "#475569",
          }}
        >
          <span style={{ fontWeight: "600" }}>
            {isAlertsFilter ? "Alertas de la sesión:" : "Sesión completa:"}{" "}
            <strong>
              {totalPoints} {isAlertsFilter ? "eventos" : "lecturas"}
            </strong>{" "}
            ({firstTime} – {lastTime}) · Desliza horizontalmente
          </span>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              onClick={scrollToStart}
              style={{
                padding: "4px 10px",
                fontSize: "12px",
                fontWeight: "700",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                backgroundColor: "#F8FAFC",
                color: "#334155",
                cursor: "pointer",
              }}
            >
              ← Inicio
            </button>
            <button
              type="button"
              onClick={scrollToEnd}
              style={{
                padding: "4px 10px",
                fontSize: "12px",
                fontWeight: "700",
                borderRadius: "6px",
                border: "1px solid #0F766E",
                backgroundColor: "#F0FDFA",
                color: "#0F766E",
                cursor: "pointer",
              }}
            >
              Más reciente →
            </button>
          </div>
        </div>

        {/* Contenedor Flex: Eje Y fijo a la izquierda + área desplazable a la derecha */}
        <div style={{ display: "flex", alignItems: "stretch", width: "100%" }}>
          {/* Eje Y fijo (siempre visible al hacer scroll) */}
          <svg
            width="46"
            height={svgHeight}
            viewBox={`0 0 46 ${svgHeight}`}
            aria-hidden="true"
            style={{ flexShrink: 0, display: "block" }}
          >
            {[
              { value: 100, y: y100, labelColor: "#065F46" },
              { value: 80, y: y80, labelColor: "#047857" },
              { value: 50, y: y50, labelColor: "#B45309" },
              { value: 0, y: y0, labelColor: "#64748B" },
            ].map((tick) => (
              <text
                key={tick.value}
                x="40"
                y={tick.y + 4}
                fill={tick.labelColor}
                fontSize="11.5"
                fontWeight="700"
                textAnchor="end"
              >
                {tick.value}%
              </text>
            ))}
          </svg>

          {/* Zona desplazable horizontalmente */}
          <div
            ref={scrollContainerRef}
            className="chart-scroll-container"
            style={{
              flex: 1,
              minWidth: 0,
              overflowX: "auto",
              overflowY: "hidden",
              WebkitOverflowScrolling: "touch",
              paddingBottom: "6px",
            }}
          >
            <svg
              width={contentWidth}
              height={svgHeight}
              viewBox={`0 0 ${contentWidth} ${svgHeight}`}
              role="img"
              aria-label="Gráfico desplazable de telemetría de estabilidad de la sesión completa"
              style={{ display: "block" }}
            >
              <defs>
                <linearGradient
                  id="liveScrollAreaGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#0F766E" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#0F766E" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Bandas de estabilidad exactas */}
              <rect
                x="0"
                y={y100}
                width={contentWidth}
                height={y80 - y100}
                fill="#ECFDF5"
                opacity="0.75"
              />
              <rect
                x="0"
                y={y80}
                width={contentWidth}
                height={y50 - y80}
                fill="#FFFBEB"
                opacity="0.75"
              />
              <rect
                x="0"
                y={y50}
                width={contentWidth}
                height={y0 - y50}
                fill="#FEF2F2"
                opacity="0.7"
              />

              {/* Líneas horizontales alineadas exactamente con el eje Y fijo */}
              {[
                { value: 100, y: y100, color: "#059669" },
                { value: 80, y: y80, color: "#10B981" },
                { value: 50, y: y50, color: "#D97706" },
                { value: 0, y: y0, color: "#CBD5E1" },
              ].map((tick) => (
                <line
                  key={tick.value}
                  x1="0"
                  y1={tick.y}
                  x2={contentWidth}
                  y2={tick.y}
                  stroke={tick.color}
                  strokeWidth={tick.value === 0 ? "1.5" : "1"}
                  strokeDasharray={tick.value === 0 ? undefined : "4 4"}
                  opacity={tick.value === 0 ? "1" : "0.65"}
                />
              ))}

              {/* Área sombreada y curva continua */}
              <path d={areaString} fill="url(#liveScrollAreaGradient)" />
              <path
                d={pathString}
                fill="none"
                stroke="#0F766E"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Nodos clickeables y etiquetas horarias */}
              {displayData.map((d, i) => {
                const x = getX(i);
                const y = getY(d.stability);
                const isCriticalAlert = d.isAlert === true || d.stability < 50;
                const isCaution =
                  !isCriticalAlert &&
                  (d.isCaution === true ||
                    (d.stability >= 50 && d.stability < 80));
                const selected = isPointSelected(d);
                const pointColor = isCriticalAlert
                  ? "#EF4444"
                  : isCaution
                    ? "#F59E0B"
                    : d.statusColor || "#059669";
                const showCircle =
                  selected || isCriticalAlert || isCaution || pxPerPoint >= 16;
                const radius = selected
                  ? 6.5
                  : isCriticalAlert
                    ? 5.5
                    : isCaution
                      ? 4.75
                      : 3.5;

                return (
                  <g
                    key={d.id || `${d.time}-${i}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelectPoint(d)}
                  >
                    <rect
                      x={x - Math.max(8, pxPerPoint / 2)}
                      y={chartTop}
                      width={Math.max(16, pxPerPoint)}
                      height={chartHeight + 36}
                      fill="transparent"
                    />

                    {selected && (
                      <line
                        x1={x}
                        y1={chartTop}
                        x2={x}
                        y2={y0}
                        stroke="#0F766E"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                        opacity="0.7"
                      />
                    )}

                    {(isCriticalAlert || isCaution || selected) && (
                      <circle
                        cx={x}
                        cy={y}
                        r={radius + 4}
                        fill={
                          isCriticalAlert
                            ? "#EF4444"
                            : isCaution
                              ? "#F59E0B"
                              : "#0F766E"
                        }
                        opacity={isCriticalAlert ? "0.22" : "0.2"}
                      />
                    )}

                    {showCircle && (
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={pointColor}
                        stroke={
                          isCriticalAlert
                            ? "#DC2626"
                            : isCaution
                              ? "#D97706"
                              : "#FFFFFF"
                        }
                        strokeWidth="1.75"
                      />
                    )}

                    {shouldShowLabel(i) && (
                      <text
                        x={x}
                        y={y0 + 20}
                        fill={selected ? "#0F766E" : "#475569"}
                        fontSize="11.5"
                        fontWeight={selected ? "800" : "600"}
                        textAnchor="middle"
                      >
                        {d.time}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODO 2: SESIONES CORTAS (≤ 25 LECTURAS), VACÍO O INACTIVO
  // =========================================================================
  const viewWidth = 560;
  const viewHeight = 250;
  const plotLeft = 52;
  const plotRight = 540;
  const plotWidth = plotRight - plotLeft;
  const chartTop = 26;
  const chartBottom = 196;
  const chartHeight = chartBottom - chartTop;

  const getY = (stability) => {
    const clamped = Math.max(0, Math.min(100, Number(stability) || 0));
    return chartBottom - (clamped / 100) * chartHeight;
  };

  const y100 = getY(100);
  const y80 = getY(80);
  const y50 = getY(50);
  const y0 = getY(0);

  const getPointX = (index) => {
    if (totalPoints <= 1) return plotLeft + plotWidth / 2;
    const innerLeft = plotLeft + 14;
    const innerRight = plotRight - 14;
    return innerLeft + (index / (totalPoints - 1)) * (innerRight - innerLeft);
  };

  const pathString = displayData
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getPointX(i)} ${getY(d.stability)}`)
    .join(" ");

  const areaString =
    totalPoints > 1
      ? `${pathString} L ${getPointX(totalPoints - 1)} ${y0} L ${getPointX(0)} ${y0} Z`
      : "";

  const maxLiveLabels = isDesktop ? 6 : 4;
  const shouldShowLiveLabel = (index) => {
    if (totalPoints <= maxLiveLabels) return true;
    if (index === 0 || index === totalPoints - 1) return true;
    const step = Math.ceil((totalPoints - 1) / (maxLiveLabels - 1));
    return index % step === 0 && totalPoints - 1 - index >= Math.floor(step / 2);
  };

  return (
    <div
      style={{
        width: "100%",
        height: isDesktop ? "330px" : "270px",
        backgroundColor: isInactive ? "#F1F5F9" : "#FFFFFF",
        border: isInactive ? "1.5px dashed #CBD5E1" : "1px solid #CBD5E1",
        borderRadius: "12px",
        padding: isDesktop ? "14px 16px 10px" : "10px 8px 6px",
        boxSizing: "border-box",
        position: "relative",
        pointerEvents: isInactive ? "none" : "auto",
        userSelect: isInactive ? "none" : "auto",
      }}
    >
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={
          isInactive
            ? "Gráfico inactivo sin sesiones de sensores registradas"
            : isHistoryMode
              ? "Gráfico histórico de estabilidad promedio por día"
              : "Gráfico de telemetría de estabilidad en tiempo real"
        }
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <defs>
          <linearGradient id="liveAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F766E" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#0F766E" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Bandas de referencia (en gris estático cuando no hay sesiones) */}
        {isInactive ? (
          <rect
            x={plotLeft}
            y={y100}
            width={plotWidth}
            height={y0 - y100}
            fill="#E2E8F0"
            opacity="0.55"
            rx="4"
          />
        ) : (
          <>
            <rect
              x={plotLeft}
              y={y100}
              width={plotWidth}
              height={y80 - y100}
              fill="#ECFDF5"
              opacity="0.75"
            />
            <rect
              x={plotLeft}
              y={y80}
              width={plotWidth}
              height={y50 - y80}
              fill="#FFFBEB"
              opacity="0.75"
            />
            <rect
              x={plotLeft}
              y={y50}
              width={plotWidth}
              height={y0 - y50}
              fill="#FEF2F2"
              opacity="0.7"
            />
          </>
        )}

        {/* Líneas horizontales calibradas y etiquetas Eje Y */}
        {[
          {
            value: 100,
            y: y100,
            color: isInactive ? "#CBD5E1" : "#059669",
            labelColor: isInactive ? "#94A3B8" : "#065F46",
          },
          {
            value: 80,
            y: y80,
            color: isInactive ? "#CBD5E1" : "#10B981",
            labelColor: isInactive ? "#94A3B8" : "#047857",
          },
          {
            value: 50,
            y: y50,
            color: isInactive ? "#CBD5E1" : "#D97706",
            labelColor: isInactive ? "#94A3B8" : "#B45309",
          },
          {
            value: 0,
            y: y0,
            color: "#CBD5E1",
            labelColor: isInactive ? "#94A3B8" : "#64748B",
          },
        ].map((tick) => (
          <g key={tick.value}>
            <line
              x1={plotLeft}
              y1={tick.y}
              x2={plotRight}
              y2={tick.y}
              stroke={tick.color}
              strokeWidth={tick.value === 0 ? "1.5" : "1"}
              strokeDasharray={tick.value === 0 ? undefined : "4 4"}
              opacity={tick.value === 0 ? "1" : "0.65"}
            />
            <text
              x={plotLeft - 8}
              y={tick.y + 4}
              fill={tick.labelColor}
              fontSize="11.5"
              fontWeight="700"
              textAnchor="end"
            >
              {tick.value}%
            </text>
          </g>
        ))}

        {/* MODO SESIÓN CORTA (≤ 25 puntos): Curva continua */}
        {!isHistoryMode && totalPoints > 0 && (
          <>
            {totalPoints > 1 && (
              <>
                <path d={areaString} fill="url(#liveAreaGradient)" />
                <path
                  d={pathString}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {displayData.map((d, i) => {
              const x = getPointX(i);
              const y = getY(d.stability);
              const isCriticalAlert = d.isAlert === true || d.stability < 50;
              const isCaution =
                !isCriticalAlert &&
                (d.isCaution === true ||
                  (d.stability >= 50 && d.stability < 80));
              const selected = isPointSelected(d);
              const pointColor = isCriticalAlert
                ? "#EF4444"
                : isCaution
                  ? "#F59E0B"
                  : d.statusColor || "#059669";
              const radius = selected
                ? 6.5
                : isCriticalAlert
                  ? 5.5
                  : isCaution
                    ? 4.75
                    : 4;
              const hitWidth =
                totalPoints > 1 ? Math.max(14, plotWidth / totalPoints) : 60;

              return (
                <g
                  key={d.id || `${d.time}-${i}`}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelectPoint(d)}
                >
                  <rect
                    x={x - hitWidth / 2}
                    y={chartTop}
                    width={hitWidth}
                    height={chartHeight + 36}
                    fill="transparent"
                  />

                  {selected && (
                    <line
                      x1={x}
                      y1={chartTop}
                      x2={x}
                      y2={y0}
                      stroke="#0F766E"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      opacity="0.65"
                    />
                  )}

                  {(isCriticalAlert || isCaution || selected) && (
                    <circle
                      cx={x}
                      cy={y}
                      r={radius + 4}
                      fill={
                        isCriticalAlert
                          ? "#EF4444"
                          : isCaution
                            ? "#F59E0B"
                            : "#0F766E"
                      }
                      opacity={isCriticalAlert ? "0.22" : "0.2"}
                    />
                  )}

                  <circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={pointColor}
                    stroke={
                      isCriticalAlert
                        ? "#DC2626"
                        : isCaution
                          ? "#D97706"
                          : "#FFFFFF"
                    }
                    strokeWidth="1.75"
                  />

                  {shouldShowLiveLabel(i) && (
                    <text
                      x={x}
                      y={y0 + 20}
                      fill={selected ? "#0F766E" : "#475569"}
                      fontSize="11.5"
                      fontWeight={selected ? "800" : "600"}
                      textAnchor="middle"
                    >
                      {d.time}
                    </text>
                  )}
                </g>
              );
            })}
          </>
        )}

        {/* Estado vacío / inactivo descriptivo */}
        {totalPoints === 0 && (
          <g>
            <rect
              x={plotLeft + plotWidth / 2 - 175}
              y={chartTop + chartHeight / 2 - 30}
              width="350"
              height="62"
              rx="10"
              fill={isInactive ? "#FFFFFF" : "transparent"}
              stroke={isInactive ? "#CBD5E1" : "none"}
              strokeWidth="1"
            />
            <text
              x={plotLeft + plotWidth / 2}
              y={chartTop + chartHeight / 2 - 4}
              fill="#475569"
              fontSize="13.5"
              fontWeight="700"
              textAnchor="middle"
            >
              {emptyMessage}
            </text>
            {isInactive && (
              <text
                x={plotLeft + plotWidth / 2}
                y={chartTop + chartHeight / 2 + 16}
                fill="#64748B"
                fontSize="11.5"
                fontWeight="500"
                textAnchor="middle"
              >
                Los datos aparecerán aquí tras tu primera prueba de sensores.
              </text>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
