# Asistente Hogar Seguro (PWA + IoT)

**Plataforma web progresiva (PWA) integrada con telemetría IoT** desarrollada como proyecto de tesis universitaria para la **prevención de caídas y fomento de la autonomía domiciliaria en adultos mayores**.

El sistema combina la evaluación preventiva de factores físicos y del entorno del hogar con el seguimiento cinemático de la marcha mediante un **nodo inercial único de cintura (ESP32 + MPU6050 en el centro de masa lumbar L3–L5, firmware `v3.1-mvp-cintura`)**, ofreciendo dos experiencias diferenciadas: una interfaz simplificada en lenguaje positivo para el adulto mayor y un panel de análisis técnico para el investigador.

> **Aviso Ético y Académico:** *Hogar Seguro* es un prototipo universitario con fines exclusivamente educativos, ergonómicos y preventivos. **No emite diagnósticos médicos, pronósticos de salud ni indicaciones farmacológicas**, y no reemplaza la evaluación de un profesional de la salud.

---

## Tabla de Contenidos

- [Características Principales](#características-principales)
- [Requisitos PWA: Instalabilidad y Modo Offline-First](#requisitos-pwa-instalabilidad-y-modo-offline-first)
- [Accesibilidad Gerontológica (WCAG 2.1 AA) y Modelo TAM](#accesibilidad-gerontológica-wcag-21-aa-y-modelo-tam)
- [Arquitectura del Sistema](#arquitectura-del-sistema)
- [Integración Hardware IoT (ESP32)](#integración-hardware-iot-esp32)
- [Modelo de Base de Datos (Supabase)](#modelo-de-base-de-datos-supabase)
- [Tecnologías Utilizadas](#tecnologías-utilizadas)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación y Ejecución Local](#instalación-y-ejecución-local)
- [Scripts Disponibles](#scripts-disponibles)

---

## Características Principales

### 1. Experiencia para el Adulto Mayor y Red de Apoyo
- **Evaluación Preventiva Guiada (`SurveyModule`):**
  - Registro de contacto familiar / red de apoyo.
  - Cuestionario preventivo adaptado de la **Escala de Morse** (paso a paso, 1 pregunta por pantalla).
  - **Revisión Interactiva del Hogar por 5 Habitaciones (`RoomFloorPlan`):** Ilustraciones arquitectónicas SVG interactivas (*Sala, Cocina, Dormitorio, Baño y Pasillos*) con pines numerados (`1`, `2`, `3`) sincronizados bidireccionalmente con 15 factores ambientales (`A1`–`E3`) y descripciones cotidianas.
- **Resultados y Plan de Acción (`RecommendationsModule`):**
  - **Estrellas de Seguridad (1 a 5 ★):** Retroalimentación positiva asociada al puntaje obtenido en la **Escala de Morse** y a los factores ambientales detectados (`5 ★` sin factores de riesgo, `4 ★` 1–24 pts / 1–2 peligros, `3 ★` 25–34 pts / 3–4 peligros, `2 ★` 35–44 pts / 5–6 peligros y `1 ★` ≥ 45 pts o ≥ 7 peligros), orientada al fortalecimiento de la autonomía.
  - **Acordeón por Habitación:** Agrupa solo las habitaciones donde se detectaron factores de riesgo, con barra de progreso y casillas interactivas.
  - **Guardado Explícito de Avances:** Botón dedicado *"Guardar Mis Recomendaciones"* con confirmación visual y persistencia en Supabase + respaldo local offline.
  - **Exportación y Difusión:** Descarga de **Ficha Preventiva en PDF** (agrupada por habitación + lista de *Primeros Pasos Sugeridos* con casillas para imprimir en familia) y envío directo por **WhatsApp**.

### 2. Panel de Control e Investigación (`AdminPanelModule`)
- **Control Remoto de Sesiones IoT y Telemetría en Vivo (`TelemetryPanel`):** Configuración persistente de la IP local del ESP32 y control de inicio/fin de sesiones (`POST /start` y `POST /stop`) sincronizado con `sesiones_prueba`. Al presionar **Iniciar Prueba**, se activa una suscripción **Supabase Realtime** y se despliega el panel en vivo del nodo lumbar (`Sensor Lumbar Activo`, *Actividad de Marcha*, *RMS Dinámico*, *Rotación de Tronco*, *Aceleración Pico* e *Índice de Estabilidad Resultante*).
- **Análisis de Estabilidad y Telemetría (`StabilityChart` & `StabilityChartSvg`):**
  - **Última Sesión (o sesión seleccionada):** Curva continua de la sesión con **desplazamiento horizontal, eje Y fijo**, botones rápidos (*Inicio / Más reciente*), cálculo cinemático lumbar (`Math.acos` sobre eje vertical `ay` + RMS dinámico) y nodos destacados de alerta. Solo muestra el estado `EN VIVO` cuando corresponde a una prueba activa en curso; las sesiones terminadas se muestran como `SESIÓN FINALIZADA` sin abrir canales Realtime innecesarios.
  - **Histórico Completo:** Agrupación diaria en **gráfico de barras con línea de tendencia**, indicador de carga durante consultas largas, filtro de alertas, tooltip diario con *RMS Dinámico* y *Actividad de Marcha*, y tarjetas compactas de **Tendencia Semanal y Diaria**.
- **Recomendaciones Cruzadas (`CrossAlerts`):** Motor de cruce entre telemetría lumbar y `peligros_ambientales` que genera sugerencias preventivas personalizadas ante 3 escenarios:
  1. **Iluminación Nocturna:** Variaciones de estabilidad entre `20:00` y `06:00` + `iluminacion_deficiente`.
  2. **Apoyo en el Baño:** Episodios de inestabilidad + `ausencia_barras`.
  3. **Rutas y Superficies:** Episodios de inestabilidad + `alfombras_sueltas` u `obstaculos_ruta`.
- **Reporte Longitudinal Lumbar en PDF:** Exporta en formato A4 un **Análisis Histórico de Estabilidad Lumbar y Marcha** con resumen cinemático global (estabilidad, inclinación $\theta$, RMS dinámico, actividad, rotación y aceleración pico), distribución de los 4 estados cinemáticos calibrados, tablas comparativas de **evolución por semanas y por días**, detección de posibles deterioros y recomendaciones cruzadas generadas.
- **Acordeón de Seguimiento de Recomendaciones (`AdminRecommendationsAccordion`):** Agrupa por categoría las recomendaciones almacenadas en Supabase permitiendo marcar/desmarcar su cumplimiento (`estado_aplicada`).

---

## Requisitos PWA: Instalabilidad y Modo Offline-First

Para garantizar su operación real en domicilios con señal inestable y cumplir los criterios formales de una **Aplicación Web Progresiva (PWA)** certificable (Lighthouse / W3C), el proyecto integra **`vite-plugin-pwa` v2 (Workbox)** junto con una capa de persistencia local y sincronización diferida:

### 1. Manifiesto Web e Instalabilidad (`manifest.webmanifest`)
- **Identidad y pantalla completa:** Configurado con `name: "Hogar Seguro — Prevención de Caídas"`, `short_name: "Hogar Seguro"`, `display: "standalone"`, `start_url: "/"`, `theme_color: "#0F766E"`, `background_color: "#F1F5F9"` y `lang: "es-CL"`.
- **Íconos adaptativos y multiplataforma:**
  - `192×192` y `512×512` (`purpose: "any"`) para pantalla de inicio y splash screen.
  - `192×192` y `512×512` (`purpose: "maskable"`) con zona segura para íconos adaptativos en Android.
  - `apple-touch-icon.png` (`180×180`), `favicon.svg` y metadatos `apple-mobile-web-app-*` para instalación en iOS Safari sin barra de navegación.
- **Invitación accesible (`usePwaStatus` + `PwaStatusBanner`):** Captura el evento `beforeinstallprompt` para ofrecer el botón **"Instalar App"** (y guía contextual en iOS Safari) siguiendo contraste y tamaños táctiles WCAG 2.1 AA.

### 2. Service Worker y Estrategia de Caché (Workbox)
Generado automáticamente en producción (`dist/sw.js`, `registerType: "autoUpdate"`):

| Recurso / Ruta | Estrategia | Propósito |
| :--- | :--- | :--- |
| **App Shell** (`index.html`, JS, CSS, planos arquitectónicos SVG, íconos y manifiesto) | **Precache** (`precacheAndRoute`) + `NavigationRoute` | Permite abrir y navegar la encuesta, el plano interactivo del hogar y las recomendaciones con `0%` de señal. |
| **Imágenes, estilos y fuentes estáticas** | **CacheFirst** (`hogar-seguro-static-v1`, 30 días) | Carga inmediata y ahorro de datos móviles. |
| **Lecturas `GET` de Supabase** (`/rest/v1/*`) | **NetworkFirst** (`hogar-seguro-supabase-read-v1`, timeout `4s`) | Prioriza datos actualizados y recurre al respaldo en caché si se pierde conexión (sin cachear mutaciones ni auth). |

### 3. Resiliencia *Offline-First* y Sincronización Diferida (`offlineStorage.js`)
- **Arranque tolerante a desconexión:** Almacena en caché local el perfil y último contexto del participante para evitar bloqueos en pantalla de carga si se abre la app sin internet.
- **Borrador persistente:** Guarda automáticamente las respuestas de la Escala de Morse, los peligros marcados en el plano SVG y el contacto de apoyo.
- **Cola de sincronización diferida:** Si el adulto mayor o evaluador finaliza una evaluación o guarda su avance de recomendaciones sin conexión, los registros quedan resguardados en el dispositivo y se envían automáticamente a Supabase al recuperar señal (`window` `online`) o mediante el botón **"Sincronizar ahora"**.

---

## Accesibilidad Gerontológica (WCAG 2.1 AA) y Modelo TAM

El diseño de la interfaz sigue pautas de accesibilidad web (**WCAG 2.1 AA**, alcanzando contraste **AAA** en lectura principal) y los principios del **Modelo de Aceptación Tecnológica (TAM)** de Davis:

| Dimensión | Implementación en el Sistema |
| :--- | :--- |
| **Contraste y Legibilidad (WCAG 1.4.3)** | Paleta clara forzada (`color-scheme: light`), texto principal `#0F172A` sobre `#FFFFFF` (17.8:1), cuerpo `#334155` (10.7:1) y botones `#FFFFFF` sobre `#0F766E` (5.4:1). |
| **Independencia del Color (WCAG 1.4.1)** | Todo estado combina color con número, ícono (`✓`, `!N`) y texto explícito. |
| **Objetivos Táctiles Amplios (WCAG 2.5.5)** | Botones y campos con altura mínima de `52–58 px` y tarjetas interactivas de `≥ 60–76 px` adaptadas a pantallas móviles. |
| **Navegación y Semántica (WCAG 2.1.1 / 2.4.7)** | Foco visible de `3 px`, atributos ARIA (`role="checkbox"`, `aria-expanded`, `aria-live`) y diseño responsivo sin scroll horizontal innecesario. |
| **Facilidad de Uso Percibida (TAM - PEOU)** | Flujo lineal paso a paso, lenguaje cotidiano libre de tecnicismos, planos visuales interactivos y guardado explícito con confirmación. |
| **Utilidad Percibida (TAM - PU)** | Estrellas de seguridad en positivo, plan de acción accionable por habitación, ficha PDF imprimible y alertas cruzadas preventivas. |

---

## Arquitectura del Sistema

```text
┌────────────────────────────────┐        HTTP POST (/start, /stop)        ┌──────────────────────────┐
│        PWA Hogar Seguro        │ ──────────────────────────────────────► │  Nodo Cintura (L3–L5)    │
│ React 19 + Vite 8 + Workbox SW │                                         │     ESP32 + MPU6050      │
│  (Offline-First + Planos SVG)  │                                         └────────────┬─────────────┘
└───────────────┬────────────────┘                                                      │
                │                                                                       │
                │ Supabase JS (Auth, REST, Realtime WebSocket) + Cola Offline           │ POST ventanas (~5s)
                ▼                                                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                      Supabase (PostgreSQL)                                          │
│   Auth · usuarios · sesiones_prueba · eventos_telemetria · evaluaciones_mfs                         │
│   peligros_ambientales · recomendaciones · contactos_emergencia · dispositivos_iot                  │
└─────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Integración Hardware IoT (ESP32)

### Comandos enviados desde el Panel de Investigador
- **Iniciar captura:** `POST http://<IP_ESP32>/start` con cuerpo `{ "id_sesion": "<uuid>" }`
- **Detener captura:** `POST http://<IP_ESP32>/stop` con cuerpo `{ "id_sesion": null }`

### Formato real en `eventos_telemetria.datos_cinematicos` (JSONB — Firmware `v3.1-mvp-cintura`)
La arquitectura de hardware se consolidó **exclusivamente en el nodo único de cintura (ESP32 + MPU6050 en centro de masa L3–L5)**, descartando el nodo plantar esclavo (FSR/BLE). El ESP32 agrupa las lecturas en ventanas de ~4.5–5 segundos (`ventana_ms`) con métricas inerciales del tronco. Los campos plantares heredados enviados en cero por compatibilidad (`fsr_muestras: 0`, `n_apoyo: 0`, `estado_pie: "desconocido"`, `cadencia: 0`, `ble_vigente: false`) son **sanitizados e ignorados de forma segura** por el frontend sin generar advertencias ni mostrar valores vacíos:

```json
{
  "ax": 1.49877,
  "ay": 9.136273,
  "az": 2.346318,
  "gx": -0.224894,
  "gy": 0.020518,
  "gz": 0.031975,
  "mpu_ok": true,
  "ventana_ms": 4464,
  "version_fw": "v3.1-mvp-cintura",
  "mpu_muestras": 203,
  "aceleracion_max": 14.31906,
  "aceleracion_min": 7.31734,
  "aceleracion_media": 9.618464,
  "aceleracion_total": 9.551074,
  "imu_actividad_pct": 97.04433,
  "imu_giro_max_rads": 2.298411,
  "imu_giro_medio_rads": 0.648423,
  "imu_dinamica_sd_ms2": 0.867751,
  "imu_dinamica_max_ms2": 4.80159,
  "imu_dinamica_rms_ms2": 1.877571,
  "imu_dinamica_media_ms2": 1.665017,
  "fsr_muestras": 0,
  "n_apoyo": 0,
  "cadencia": 0,
  "estado_pie": "desconocido",
  "ble_vigente": false
}
```

### Procesamiento de Telemetría y Fórmulas de Transformación (Cinemática Lumbar)

El traspaso desde las lecturas crudas del nodo lumbar (`eventos_telemetria`) hasta el panel en vivo (`TelemetryPanel.jsx`), los gráficos interactivos (`StabilityChartSvg.jsx`) y los reportes PDF ocurre en 5 etapas centralizadas en `computeLumbarStability` dentro de `src/hooks/useRealtimeStability.js`:

#### 1. Magnitud de Aceleración Total ($|A|$)

$$
|A| = \sqrt{a_x^2 + a_y^2 + a_z^2}
$$

Se utiliza directamente `aceleracion_total` provista por el firmware cuando es un valor numérico positivo válido, o se calcula a partir de `(ax, ay, az)` en $\text{m/s}^2$.

#### 2. Ángulo de Inclinación Postural del Tronco ($\theta$, en grados)

En el montaje físico del cinturón lumbar, la aceleración de gravedad ($\approx 9.81\text{ m/s}^2$) se registra sobre el eje vertical **`ay`**, por lo que la inclinación respecto a la vertical se calcula con `Math.abs(ay)`:

$$
\theta = \arccos\left(\min\left(1,\; \max\left(-1,\; \frac{|a_y|}{|A|}\right)\right)\right) \cdot \frac{180}{\pi}
$$

- El acotado al intervalo $[-1, 1]$ previene errores numéricos (`NaN`) por imprecisión de punto flotante en `Math.acos`.
- En postura erguida (`|ay| ≈ |A|`), $\theta$ es cercano a $0^\circ$; al inclinarse el tronco, el ángulo crece proporcionalmente.

#### 3. Cálculo del Índice de Estabilidad (`0%` – `100%`) y Detección de Eventos (Umbrales Calibrados)

Las reglas se evalúan en **orden de prioridad (de mayor a menor severidad)** combinando el ángulo de inclinación postural $\theta$ y la aceleración dinámica cuadrática media (`imu_dinamica_rms_ms2`, en $\text{m/s}^2$), calibradas para evitar falsas alertas durante la marcha normal del adulto mayor:

| Prioridad | Condición Cinemática Lumbar | Estabilidad | Evento (`eventType`) | ¿Genera Alerta? |
| :---: | :--- | :---: | :--- | :---: |
| **1** | $\theta > 35^\circ$ **o** $\text{RMS} > 3.5\text{ m/s}^2$ | **`20%`** | `riesgo_inestabilidad` *(Riesgo Crítico / Pérdida de Equilibrio)* | **Sí** *(Franja roja)* |
| **2** | $20^\circ < \theta \le 35^\circ$ **o** $2.2 < \text{RMS} \le 3.5\text{ m/s}^2$ | **`60%`** | `inestabilidad_tronco` *(Precaución / Balanceo de Tronco)* | **No** *(Observación preventiva)* |
| **3** | $\theta \le 10^\circ$ **y** $\text{RMS} < 0.5\text{ m/s}^2$ | **`100%`** | `estable` *(Reposo Erguido / Estable)* | No |
| **4** | $\theta \le 20^\circ$ **y** $\text{RMS} \le 2.2\text{ m/s}^2$ | **`90%`** | `marcha_normal` *(Marcha Activa Controlada)* | No |

#### 4. Panel en Vivo (`TelemetryPanel`), Zonas Visuales y Coordenadas SVG

- **Métricas en vivo del nodo de cintura (solo con prueba activa):**
  - *Estado Dispositivo:* badge verde **`Sensor Lumbar Activo`** cuando `mpu_ok: true`.
  - *Actividad de Marcha:* porcentaje visual desde `imu_actividad_pct`.
  - *RMS Dinámico:* `imu_dinamica_rms_ms2` (`m/s²`) codificado según los umbrales calibrados.
  - *Velocidad de Rotación de Tronco:* `imu_giro_medio_rads` (`rad/s`).
  - *Aceleración Pico:* `aceleracion_max` (`m/s²`).
  - *Índice de Estabilidad Resultante:* porcentaje, $\theta$ y barra de progreso accesible.
- **Bandas de referencia en el gráfico:** Verde / **Estable** (`80% – 100%`), Ámbar / **Precaución** (`50% – 79%`) y Rojo / **Alerta** (`0% – 49%`).
- **Proyección vertical exacta en el SVG:**

$$
y(s) = y_{\mathrm{base}} - \left(\frac{\mathrm{clamp}(s, 0, 100)}{100}\right) \cdot H_{\mathrm{grafico}}
$$

En **Última Sesión**, cada ventana se grafica cronológicamente en una curva de área continua desplazable horizontalmente (destacando en rojo todo nodo con alerta de inestabilidad).

#### 5. Agregación Histórica y Detección de Deterioro Longitudinal

- **Agrupación diaria (`processWeeklyData`):** Agrupa los eventos por fecha calendario local (`YYYY-MM-DD`, evitando desfases UTC) y calcula el promedio diario junto con estabilidad mínima, inclinación promedio ($\theta$), RMS dinámico promedio (`m/s²`), actividad de marcha promedio (`%`), aceleración pico máxima y conteo real de alertas (`alertsCount`):

$$
\bar{s}_d = \mathrm{round}\left(\frac{1}{N_d}\sum_{i=1}^{N_d} s_i\right)
$$

- **Análisis de deterioro por semanas y días (`analyzeGaitProgression`):** Agrupa todas las sesiones por semana calendario (Lunes–Domingo) y por día, calculando además el desglose global de los 4 estados cinemáticos lumbares y la variación entre períodos consecutivos:

$$
\Delta = \bar{s}_{t} - \bar{s}_{t-1}
$$

- `Δ ≤ -5` puntos → **Posible deterioro / descenso relevante**.
- `-4 ≤ Δ ≤ +4` puntos → **Comportamiento estable**.
- `Δ ≥ +5` puntos → **Tendencia favorable / mejora**.

---

## Modelo de Base de Datos (Supabase)

La aplicación consume 8 tablas relacionales en el esquema `public` de PostgreSQL:

| Tabla | Propósito |
| :--- | :--- |
| `usuarios` | Perfil del participante (`id_usuario`, `rut`, `nombres`, `apellidos`, `fecha_nacimiento`, `nivel_riesgo_actual`, `is_admin`). |
| `contactos_emergencia` | Red de apoyo familiar asociada a cada participante. |
| `evaluaciones_mfs` | Registro histórico de evaluaciones basadas en la Escala de Morse y puntaje total. |
| `peligros_ambientales` | Factores del hogar consolidados (`iluminacion_deficiente`, `alfombras_sueltas`, `ausencia_barras`, `obstaculos_ruta`). |
| `recomendaciones` | Plan de acción generado por categoría/habitación con seguimiento `estado_aplicada`. |
| `dispositivos_iot` | Registro y estado de conexión de sensores vinculados. |
| `sesiones_prueba` | Sesiones de monitoreo (`activa` / `finalizada`) con fechas de inicio y término. |
| `eventos_telemetria` | Lecturas cinemáticas en formato `jsonb` vinculadas a `id_sesion` e `id_dispositivo`. |

---

## Tecnologías Utilizadas

- **Frontend y PWA:** React 19, Vite 8, **`vite-plugin-pwa` v2 (Workbox)** para Service Worker y Web App Manifest (`standalone`), persistencia local *Offline-First*, SVG puro (gráficos interactivos y planos de habitaciones sin librerías externas de charting), CSS modular y estilos responsivos.
- **Backend / BaaS:** Supabase (`@supabase/supabase-js` v2 — Auth, PostgreSQL, Paginación y Realtime).
- **Hardware IoT:** Nodo único de cintura basado en ESP32 y sensor inercial MPU6050 (acelerómetro y giroscopio de 6 ejes en centro de masa lumbar L3–L5, firmware `v3.1-mvp-cintura`).

---

## Estructura del Proyecto

```text
pwa-prevencion-caidas/
├── public/
│   ├── icons/
│   │   ├── apple-touch-icon.png              # Ícono 180×180 para pantalla de inicio iOS
│   │   ├── pwa-192x192.png                   # Ícono PWA estándar 192×192
│   │   ├── pwa-512x512.png                   # Ícono PWA estándar 512×512
│   │   ├── pwa-maskable-192x192.png          # Ícono adaptativo (maskable) 192×192
│   │   └── pwa-maskable-512x512.png          # Ícono adaptativo (maskable) 512×512
│   ├── favicon.svg                           # Ícono vectorial de marca Hogar Seguro
│   └── logo-utem.png                         # Logotipo institucional para reportes PDF
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx                    # Botones accesibles reutilizables
│   │   │   ├── Header.jsx                    # Cabecera unificada con cierre de sesión
│   │   │   ├── PwaStatusBanner.jsx           # Banner de instalación PWA, modo offline y sincronización
│   │   │   ├── RiskBadge.jsx                 # Insignia de nivel de riesgo
│   │   │   └── SafetyStars.jsx               # Estrellas de seguridad (enfoque positivo TAM)
│   │   ├── dashboard/
│   │   │   ├── AdminRecommendationsAccordion.jsx  # Acordeón de recomendaciones en Admin
│   │   │   ├── AdminSessionHistory.jsx       # Historial filtrable de sesiones de prueba
│   │   │   ├── CrossAlerts.jsx               # Recomendaciones Cruzadas (telemetría vs. entorno)
│   │   │   ├── PrintModal.jsx                # Ficha Preventiva imprimible / PDF (con resumen lumbar)
│   │   │   ├── StabilityChart.jsx            # Panel de KPIs, tendencias, filtros y PDF histórico lumbar
│   │   │   ├── StabilityChartSvg.jsx         # Gráficos SVG (scroll horizontal + barras diarias)
│   │   │   ├── StabilityLegend.jsx           # Leyenda de zonas de estabilidad
│   │   │   ├── StabilityTooltip.jsx          # Detalle interactivo lumbar por lectura o por día
│   │   │   └── TelemetryPanel.jsx            # Panel de métricas en vivo del nodo lumbar (L3–L5)
│   │   └── survey/
│   │       └── RoomFloorPlan.jsx             # 5 planos arquitectónicos SVG interactivos
│   ├── constants/
│   │   └── surveyData.js                     # Preguntas Morse y 15 peligros ambientales con guías
│   ├── hooks/
│   │   ├── useDesktop.js                     # Detección responsiva escritorio / móvil
│   │   ├── useMorseSurvey.js                 # Estado, borrador offline y puntaje de la evaluación preventiva
│   │   ├── usePwaStatus.js                   # Registro de Service Worker, estado online/offline e instalación PWA
│   │   └── useRealtimeStability.js           # Telemetría Realtime, agrupación diaria y deterioro longitudinal
│   ├── modules/
│   │   ├── AdminPanelModule.jsx              # Panel de Control e Investigación
│   │   ├── DashboardModule.jsx               # Panel Principal del participante
│   │   ├── LoginModule.jsx                   # Inicio de sesión y registro sincronizado
│   │   ├── RecommendationsModule.jsx         # Resultados, Acordeón por Habitación y guardado offline/online
│   │   └── SurveyModule.jsx                  # Flujo guiado de bienvenida, red de apoyo y encuesta
│   ├── services/
│   │   ├── offlineStorage.js                 # Caché local de sesión/borrador y cola de sincronización diferida
│   │   ├── sessionService.js                 # Operaciones Supabase (perfiles, sesiones, telemetría, PDF) y ESP32
│   │   └── supabaseClient.js                 # Inicialización del cliente Supabase
│   ├── styles/
│   │   └── theme.js                          # Sistema de diseño accesible WCAG 2.1 AA
│   ├── utils/
│   │   └── riskStatus.js                     # Clasificación de riesgo y estrellas de protección
│   ├── App.jsx                               # Orquestador de autenticación, roles, vistas y sincronización PWA
│   ├── index.css                             # Estilos base, foco accesible y animaciones CSS
│   └── main.jsx                              # Punto de entrada React
├── index.html                                # Metadatos PWA (theme-color, apple-touch-icon, manifest)
├── package.json
└── vite.config.js                            # Configuración de Vite 8 + VitePWA (Manifest y Workbox)
```

---

## Instalación y Ejecución Local

### Requisitos previos
- **Node.js** v18 o superior y **npm**.
- Un proyecto activo en **Supabase** con las tablas descritas y autenticación por correo habilitada.

### 1. Clonar e instalar dependencias
```bash
git clone <url-del-repositorio>
cd pwa-prevencion-caidas
npm install
```

### 2. Configurar variables de entorno
Crea un archivo `.env` en la raíz del proyecto con las credenciales de tu proyecto en Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_publica_anon
```

> **Nota sobre roles:** Las cuentas creadas desde la pantalla **Crear Cuenta** se registran automáticamente con `is_admin = false`. Para habilitar una cuenta como investigador/administrador, actualiza su columna `is_admin = true` directamente en la tabla `public.usuarios` de Supabase.

### 3. Iniciar servidor de desarrollo
```bash
npm run dev
```
La aplicación estará disponible localmente en `http://localhost:5173`.

### 4. Probar la PWA (Instalabilidad y Modo Offline)
El Service Worker y `manifest.webmanifest` se generan en el build de producción:

```bash
npm run build
npm run preview
```
1. Abre `http://localhost:4173` en Chrome o Edge.
2. Verifica en **DevTools → Application → Manifest / Service Workers** el manifiesto (`display: standalone`, `theme_color: #0F766E`, íconos `192×192` / `512×512`) y el Service Worker activo.
3. Activa la casilla **Offline** en **DevTools → Network** y recarga para comprobar que la encuesta, el plano arquitectónico SVG y las recomendaciones siguen operando sin conexión.

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo local con Vite (HMR). |
| `npm run build` | Genera el bundle optimizado de producción junto con `manifest.webmanifest` y el Service Worker (`sw.js`) en `dist/`. |
| `npm run preview` | Sirve localmente el build de producción para probar instalabilidad PWA y modo sin conexión. |
| `npm run lint` | Ejecuta ESLint sobre el código fuente. |
