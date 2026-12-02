import { useState, useEffect } from "react";

// Simulador local del nodo único de cintura (ESP32 + MPU6050, fw v3.1-mvp-cintura)
export function useTelemetry() {
  const [simMode, setSimMode] = useState("standing");
  const [simData, setSimData] = useState({
    mpuOk: true,
    tilt: 3.8,
    accelTotal: 9.81,
    accelMax: 9.95,
    rmsDynamic: 0.18,
    activityPct: 12,
    trunkGyro: 0.08,
    stability: 100,
    eventType: "estable",
  });

  useEffect(() => {
    const timer = setInterval(() => {
      if (simMode === "standing") {
        setSimData({
          mpuOk: true,
          tilt: Number((3.2 + Math.random() * 1.4).toFixed(1)),
          accelTotal: Number((9.78 + Math.random() * 0.08).toFixed(2)),
          accelMax: Number((9.85 + Math.random() * 0.18).toFixed(2)),
          rmsDynamic: Number((0.12 + Math.random() * 0.16).toFixed(2)),
          activityPct: Math.floor(8 + Math.random() * 10),
          trunkGyro: Number((0.04 + Math.random() * 0.08).toFixed(2)),
          stability: 100,
          eventType: "estable",
        });
      } else {
        setSimData({
          mpuOk: true,
          tilt: Number((8.5 + Math.random() * 4.5).toFixed(1)),
          accelTotal: Number((9.9 + Math.random() * 0.85).toFixed(2)),
          accelMax: Number((10.8 + Math.random() * 1.4).toFixed(2)),
          rmsDynamic: Number((0.85 + Math.random() * 0.85).toFixed(2)),
          activityPct: Math.floor(82 + Math.random() * 16),
          trunkGyro: Number((0.35 + Math.random() * 0.45).toFixed(2)),
          stability: 90,
          eventType: "marcha_normal",
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [simMode]);

  return { simMode, setSimMode, simData };
}
