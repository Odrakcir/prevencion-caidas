import { getStyles } from "../../styles/theme";
import { useIsDesktop } from "../../hooks/useDesktop";
import Button from "../common/Button";

const WELCOME_ITEMS = [
  {
    id: "mobility",
    title: "Movilidad cotidiana y equilibrio",
    desc: "Responderás breves preguntas paso a paso sobre tu caminar diario y los apoyos que utilizas.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="13" cy="4.5" r="2" />
        <path d="M9 21l2.5-6.5L15 17v4" />
        <path d="M11.5 14.5l1.5-5 3 2.5h3" />
        <path d="M8 11l3-2.5" />
      </svg>
    ),
  },
  {
    id: "home",
    title: "Seguridad de tu hogar",
    desc: "Revisaremos juntos cada habitación mediante un plano ilustrado para detectar tropiezos, poca luz o falta de apoyos.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M9.5 14.5l1.8 1.8 3.7-3.8" />
      </svg>
    ),
  },
  {
    id: "plan",
    title: "Recomendaciones claras y prácticas",
    desc: "Al finalizar recibirás sugerencias simples por habitación para fortalecer tu autonomía y compartirlas con tu familia.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
];

const PRIVACY_ITEMS = [
  {
    id: "no-camera",
    label: "NO utiliza cámaras",
    detail: "No se instalan ni activan cámaras en ningún espacio de tu vivienda.",
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
        <circle cx="12" cy="13" r="3" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    ),
  },
  {
    id: "no-video",
    label: "NO graba video ni fotografías",
    detail: "Nunca captura imágenes tuyas, de tu familia ni del interior del hogar.",
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l1 1L22 8v8" />
        <path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    ),
  },
  {
    id: "no-audio",
    label: "NO graba audio ni conversaciones",
    detail: "Tu micrófono permanece apagado; el 100% de la intimidad familiar está protegida.",
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
        <path d="M5 10v2a7 7 0 0 0 12 5" />
        <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
    ),
  },
];

export default function OnboardingConsent({
  consentAccepted,
  onToggleConsent,
  onStart,
}) {
  const isDesktop = useIsDesktop();
  const styles = getStyles(isDesktop);

  return (
    <section
      aria-labelledby="onboarding-title"
      style={{ maxWidth: "720px", margin: "0 auto" }}
    >
      {/* TARJETA PRINCIPAL DE BIENVENIDA Y CONSENTIMIENTO INFORMADO */}
      <div
        style={{
          ...styles.featuredCard,
          borderRadius: "16px",
          padding: isDesktop ? "28px 30px" : "20px 16px",
          marginBottom: "18px",
        }}
      >
        <span
          style={{
            display: "inline-block",
            fontSize: "13px",
            fontWeight: "800",
            color: "#115E59",
            backgroundColor: "#F0FDFA",
            border: "1px solid #99F6E4",
            padding: "4px 12px",
            borderRadius: "999px",
            textTransform: "uppercase",
            letterSpacing: "0.03em",
            marginBottom: "12px",
          }}
        >
          Bienvenida y Consentimiento Informado
        </span>

        <h2
          id="onboarding-title"
          style={{
            fontSize: isDesktop ? "25px" : "22px",
            fontWeight: "800",
            color: "#0F172A",
            margin: "0 0 10px 0",
            lineHeight: "1.25",
            letterSpacing: "-0.02em",
          }}
        >
          Te acompañamos a hacer tu hogar más seguro
        </h2>

        <p
          style={{
            ...styles.text,
            fontSize: "17px",
            color: "#334155",
            margin: "0 0 20px 0",
          }}
        >
          <strong>Hogar Seguro</strong> evalúa de manera sencilla tu{" "}
          <strong>movilidad cotidiana</strong> y las condiciones de{" "}
          <strong>seguridad de tu vivienda</strong> para ayudarte a prevenir
          caídas y mantener tu independencia diaria.
        </p>

        {/* 1. PUNTOS CLAROS DE BIENVENIDA */}
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: "0 0 22px 0",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {WELCOME_ITEMS.map((item) => (
            <li
              key={item.id}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "14px",
                backgroundColor: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "12px",
                padding: isDesktop ? "14px 16px" : "12px 14px",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  backgroundColor: "#CCFBF1",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  marginTop: "2px",
                }}
              >
                {item.icon}
              </span>
              <div>
                <p
                  style={{
                    margin: "0 0 3px 0",
                    fontSize: "16.5px",
                    fontWeight: "800",
                    color: "#0F172A",
                    lineHeight: "1.35",
                  }}
                >
                  {item.title}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "15.5px",
                    color: "#334155",
                    lineHeight: "1.5",
                  }}
                >
                  {item.desc}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {/* 2. PROTECCIÓN TOTAL DE LA INTIMIDAD FAMILIAR */}
        <div
          role="region"
          aria-labelledby="privacy-guarantee-title"
          style={{
            backgroundColor: "#F0FDFA",
            border: "1.5px solid #5EEAD4",
            borderLeft: "5px solid #0F766E",
            borderRadius: "14px",
            padding: isDesktop ? "18px 20px" : "16px 14px",
            marginBottom: "18px",
          }}
        >
          <h3
            id="privacy-guarantee-title"
            style={{
              margin: "0 0 8px 0",
              fontSize: "18px",
              fontWeight: "800",
              color: "#115E59",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              lineHeight: "1.35",
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0F766E"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Protegemos el 100% de tu intimidad familiar
          </h3>

          <p
            style={{
              margin: "0 0 12px 0",
              fontSize: "15.5px",
              color: "#134E4A",
              lineHeight: "1.5",
            }}
          >
            Para tu total tranquilidad, esta aplicación funciona sin vigilancia
            invasiva:
          </p>

          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {PRIVACY_ITEMS.map((item) => (
              <li
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #99F6E4",
                  borderRadius: "10px",
                  padding: "10px 12px",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "8px",
                    backgroundColor: "#CCFBF1",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: "1px",
                  }}
                >
                  {item.icon}
                </span>
                <span
                  style={{
                    fontSize: "15.5px",
                    color: "#0F172A",
                    lineHeight: "1.45",
                  }}
                >
                  <strong>{item.label}:</strong> {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. TARJETA DE AVISO ÉTICO */}
        <div
          role="note"
          aria-labelledby="ethical-notice-title"
          style={{
            backgroundColor: "#FFFBEB",
            border: "1.5px solid #F59E0B",
            borderLeft: "5px solid #B45309",
            borderRadius: "14px",
            padding: isDesktop ? "18px 20px" : "16px 14px",
            marginBottom: "22px",
          }}
        >
          <h3
            id="ethical-notice-title"
            style={{
              margin: "0 0 6px 0",
              fontSize: "17.5px",
              fontWeight: "800",
              color: "#78350F",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              lineHeight: "1.35",
            }}
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#B45309"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Aviso Ético y Alcance Preventivo
          </h3>
          <p
            style={{
              margin: 0,
              fontSize: "15.5px",
              color: "#78350F",
              lineHeight: "1.55",
            }}
          >
            Esta aplicación es una{" "}
            <strong>herramienta preventiva y educativa</strong> de apoyo
            domiciliario.{" "}
            <strong>
              No entrega diagnósticos médicos, pronósticos de salud ni
              indicaciones farmacológicas
            </strong>
            , y <strong>no reemplaza la atención de médicos</strong>,
            kinesiólogos u otros especialistas de la salud.
          </p>
        </div>

        {/* 4. CHECKBOX DE CONSENTIMIENTO VOLUNTARIO ACCESIBLE (≥ 44x44px) */}
        <label
          htmlFor="informed-consent-checkbox"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            padding: isDesktop ? "16px 18px" : "14px",
            minHeight: "68px",
            borderRadius: "12px",
            border: consentAccepted
              ? "2px solid #0F766E"
              : "2px solid #64748B",
            backgroundColor: consentAccepted ? "#F0FDFA" : "#FFFFFF",
            cursor: "pointer",
            transition: "border-color 0.15s ease, background-color 0.15s ease",
            userSelect: "none",
          }}
        >
          {/* Área táctil dedicada mínima de 44×44px (WCAG 2.1 / 2.5.5) */}
          <span
            style={{
              minWidth: "44px",
              minHeight: "44px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              marginTop: "-4px",
              marginLeft: "-6px",
            }}
          >
            <input
              id="informed-consent-checkbox"
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => onToggleConsent(e.target.checked)}
              style={{
                width: "28px",
                height: "28px",
                margin: 0,
                accentColor: "#0F766E",
                cursor: "pointer",
              }}
            />
          </span>

          <span
            style={{
              fontSize: "16.5px",
              fontWeight: "700",
              color: "#0F172A",
              lineHeight: "1.5",
              paddingTop: "4px",
            }}
          >
            He leído la información anterior y otorgo mi{" "}
            <strong>consentimiento voluntario</strong> para realizar esta
            evaluación preventiva, entendiendo que el sistema no utiliza cámaras
            ni grabaciones y no reemplaza una atención médica.
          </span>
        </label>

        <p
          role="status"
          aria-live="polite"
          style={{
            margin: "10px 0 0 0",
            fontSize: "14.5px",
            fontWeight: "600",
            color: consentAccepted ? "#065F46" : "#475569",
            lineHeight: "1.45",
          }}
        >
          {consentAccepted
            ? "✓ Consentimiento voluntario confirmado. Ya puedes comenzar tu evaluación."
            : "Marca la casilla de consentimiento voluntario para habilitar el botón «Comenzar Evaluación»."}
        </p>
      </div>

      {/* 5. BOTÓN COMENZAR EVALUACIÓN (DESHABILITADO HASTA MARCAR CHECKBOX) */}
      <Button
        variant="primary"
        disabled={!consentAccepted}
        aria-disabled={!consentAccepted}
        onClick={onStart}
        style={{
          minHeight: "58px",
          fontSize: "19px",
          opacity: consentAccepted ? 1 : 0.45,
          cursor: consentAccepted ? "pointer" : "not-allowed",
        }}
      >
        Comenzar Evaluación
      </Button>
    </section>
  );
}
