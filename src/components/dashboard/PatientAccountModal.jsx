import { useState } from "react";
import { useIsDesktop } from "../../hooks/useDesktop";
import Button from "../common/Button";
import {
  assignPatientAccount,
  sendPatientPasswordReset,
  unlinkPatientAccount,
} from "../../services/sessionService";

function generateFriendlyPassword() {
  const words = ["Hogar", "Seguro", "Salud", "Paso", "Sol", "Paz"];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}${num}`;
}

export default function PatientAccountModal({
  patient,
  onClose,
  onUpdated,
}) {
  const isDesktop = useIsDesktop();
  const [mode, setMode] = useState(patient?.correo ? "link" : "create"); // "create" | "link"
  const [email, setEmail] = useState(patient?.correo || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  if (!patient) return null;

  const fullName = `${patient.nombres || ""} ${patient.apellidos || ""}`.trim();
  const hasAssignedEmail = Boolean(patient.correo);
  const isAuthLinked = Boolean(patient.auth_user_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setCopiedCreds(false);
    setSaving(true);

    try {
      const result = await assignPatientAccount({
        idUsuario: patient.id_usuario,
        nombres: patient.nombres || "",
        apellidos: patient.apellidos || "",
        email,
        password,
        onlyLinkEmail: mode === "link",
      });

      if (onUpdated && result.patient) {
        onUpdated(result.patient);
      }

      if (mode === "create") {
        setSuccessMessage(
          result.needsEmailConfirmation
            ? `Cuenta creada y vinculada para ${email.trim().toLowerCase()}. Si tu proyecto tiene confirmación por correo activa, el participante deberá confirmar el enlace enviado a su correo antes de ingresar.`
            : `Cuenta creada y lista para usar. ${fullName} ya puede iniciar sesión con ${email.trim().toLowerCase()} en la vista para adultos mayores.`,
        );
      } else {
        setSuccessMessage(
          `Correo ${email.trim().toLowerCase()} vinculado a ${fullName}. Cuando inicie sesión o cree cuenta con ese correo, accederá automáticamente a su historial en la vista para adultos mayores.`,
        );
      }
    } catch (err) {
      setError(err.message || "No se pudo actualizar la cuenta del participante.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendReset = async () => {
    if (!patient.correo) return;
    setError(null);
    setSuccessMessage(null);
    setSaving(true);
    try {
      await sendPatientPasswordReset(patient.correo);
      setSuccessMessage(
        `Se envió un correo de restablecimiento de contraseña a ${patient.correo}.`,
      );
    } catch (err) {
      setError("No se pudo enviar el correo de recuperación: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUnlink = async () => {
    setError(null);
    setSuccessMessage(null);
    setSaving(true);
    try {
      const updated = await unlinkPatientAccount(patient.id_usuario);
      setEmail("");
      setPassword("");
      setConfirmUnlink(false);
      if (onUpdated && updated) onUpdated(updated);
      setSuccessMessage(
        "Correo desvinculado del perfil. Sus sesiones e historial clínico se mantienen intactos.",
      );
    } catch (err) {
      setError("No se pudo desvincular la cuenta: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCredentials = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return;
    const text = `Acceso Hogar Seguro (${fullName})\nCorreo: ${cleanEmail}\nContraseña: ${password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
    } catch {
      // Ignorar si el portapapeles no está disponible
    }
  };

  const inputStyle = {
    width: "100%",
    minHeight: "44px",
    padding: "10px 12px",
    fontSize: "14.5px",
    borderRadius: "8px",
    border: "1.5px solid #CBD5E1",
    backgroundColor: "#FFFFFF",
    color: "#0F172A",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontSize: "13.5px",
    fontWeight: "700",
    color: "#334155",
    marginBottom: "6px",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Administrar cuenta de ${fullName}`}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.6)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1050,
        padding: isDesktop ? "24px" : "12px",
      }}
    >
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "14px",
          padding: isDesktop ? "24px 28px" : "18px 16px",
          maxWidth: "540px",
          width: "100%",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 20px 40px rgba(15, 23, 42, 0.25)",
          color: "#0F172A",
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
            borderBottom: "1px solid #E2E8F0",
            paddingBottom: "12px",
            marginBottom: "14px",
          }}
        >
          <div>
            <h3
              style={{
                margin: "0 0 4px 0",
                fontSize: "18.5px",
                fontWeight: "800",
                color: "#0F172A",
              }}
            >
              Administrar Cuenta de Acceso
            </h3>
            <p style={{ margin: 0, fontSize: "14px", color: "#475569" }}>
              Participante: <strong>{fullName}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            style={{
              background: "#F1F5F9",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              width: "34px",
              height: "34px",
              fontSize: "16px",
              fontWeight: "700",
              color: "#334155",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Garantía de rol exclusivo adulto mayor */}
        <div
          style={{
            backgroundColor: "#F0FDFA",
            border: "1px solid #99F6E4",
            borderLeft: "4px solid #0F766E",
            borderRadius: "8px",
            padding: "10px 12px",
            fontSize: "13px",
            color: "#115E59",
            marginBottom: "14px",
            lineHeight: "1.45",
          }}
        >
          <strong>Acceso exclusivo para Adulto Mayor:</strong> esta cuenta queda
          fijada con rol de participante (sin acceso al Panel de Investigador) y
          verá automáticamente sus sesiones, equilibrio y recomendaciones.
        </div>

        {/* Estado actual de la cuenta si ya tiene correo */}
        {hasAssignedEmail && (
          <div
            style={{
              backgroundColor: "#F8FAFC",
              border: "1px solid #CBD5E1",
              borderRadius: "10px",
              padding: "12px 14px",
              marginBottom: "14px",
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
                <div
                  style={{
                    fontSize: "11.5px",
                    fontWeight: "700",
                    color: "#64748B",
                    textTransform: "uppercase",
                  }}
                >
                  Correo asignado actualmente
                </div>
                <div
                  style={{
                    fontSize: "14.5px",
                    fontWeight: "800",
                    color: "#0F172A",
                  }}
                >
                  {patient.correo}
                </div>
              </div>
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: "700",
                  padding: "3px 9px",
                  borderRadius: "999px",
                  backgroundColor: isAuthLinked ? "#ECFDF5" : "#FFFBEB",
                  color: isAuthLinked ? "#047857" : "#92400E",
                  border: `1px solid ${isAuthLinked ? "#A7F3D0" : "#FDE68A"}`,
                }}
              >
                {isAuthLinked ? "Cuenta activa" : "Pendiente primer ingreso"}
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                disabled={saving}
                onClick={handleSendReset}
                style={{
                  padding: "6px 11px",
                  fontSize: "12.5px",
                  fontWeight: "700",
                  borderRadius: "7px",
                  border: "1px solid #0F766E",
                  backgroundColor: "#FFFFFF",
                  color: "#0F766E",
                  cursor: saving ? "not-allowed" : "pointer",
                }}
              >
                Enviar cambio de contraseña
              </button>

              {!confirmUnlink ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmUnlink(true)}
                  style={{
                    padding: "6px 11px",
                    fontSize: "12.5px",
                    fontWeight: "700",
                    borderRadius: "7px",
                    border: "1px solid #FECACA",
                    backgroundColor: "#FEF2F2",
                    color: "#B91C1C",
                    cursor: saving ? "not-allowed" : "pointer",
                  }}
                >
                  Desvincular correo
                </button>
              ) : (
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleUnlink}
                    style={{
                      padding: "6px 11px",
                      fontSize: "12.5px",
                      fontWeight: "700",
                      borderRadius: "7px",
                      border: "none",
                      backgroundColor: "#DC2626",
                      color: "#FFFFFF",
                      cursor: saving ? "not-allowed" : "pointer",
                    }}
                  >
                    Confirmar desvinculación
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmUnlink(false)}
                    style={{
                      padding: "6px 10px",
                      fontSize: "12.5px",
                      fontWeight: "600",
                      borderRadius: "7px",
                      border: "1px solid #CBD5E1",
                      backgroundColor: "#FFFFFF",
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Selector de acción */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "6px",
            backgroundColor: "#F1F5F9",
            padding: "4px",
            borderRadius: "10px",
            border: "1px solid #E2E8F0",
            marginBottom: "14px",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setError(null);
              setSuccessMessage(null);
            }}
            style={{
              padding: "8px 10px",
              fontSize: "13px",
              fontWeight: "700",
              borderRadius: "7px",
              border: "none",
              cursor: "pointer",
              backgroundColor: mode === "create" ? "#0F766E" : "transparent",
              color: mode === "create" ? "#FFFFFF" : "#334155",
            }}
          >
            Crear acceso (Correo + Clave)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("link");
              setError(null);
              setSuccessMessage(null);
            }}
            style={{
              padding: "8px 10px",
              fontSize: "13px",
              fontWeight: "700",
              borderRadius: "7px",
              border: "none",
              cursor: "pointer",
              backgroundColor: mode === "link" ? "#0F766E" : "transparent",
              color: mode === "link" ? "#FFFFFF" : "#334155",
            }}
          >
            Solo vincular correo
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              backgroundColor: "#FEF2F2",
              border: "1px solid #FECACA",
              color: "#991B1B",
              padding: "10px 12px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: "600",
              marginBottom: "12px",
              lineHeight: "1.45",
            }}
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            style={{
              backgroundColor: "#ECFDF5",
              border: "1px solid #A7F3D0",
              color: "#065F46",
              padding: "10px 12px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: "600",
              marginBottom: "12px",
              lineHeight: "1.45",
            }}
          >
            <div>{successMessage}</div>
            {mode === "create" && password && (
              <button
                type="button"
                onClick={handleCopyCredentials}
                style={{
                  marginTop: "8px",
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: "700",
                  borderRadius: "6px",
                  border: "1px solid #059669",
                  backgroundColor: "#FFFFFF",
                  color: "#047857",
                  cursor: "pointer",
                }}
              >
                {copiedCreds
                  ? "✓ Credenciales copiadas"
                  : "Copiar correo y contraseña para entregar"}
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div>
            <label htmlFor="patient-account-email" style={labelStyle}>
              Correo electrónico del participante
            </label>
            <input
              id="patient-account-email"
              type="email"
              required
              placeholder="ejemplo@correo.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>

          {mode === "create" ? (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px",
                }}
              >
                <label
                  htmlFor="patient-account-password"
                  style={{ ...labelStyle, marginBottom: 0 }}
                >
                  Contraseña inicial (mín. 6 caracteres)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateFriendlyPassword());
                    setShowPassword(true);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#0F766E",
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Sugerir clave fácil
                </button>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  id="patient-account-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Ej: Hogar2026"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    minHeight: "44px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "1.5px solid #CBD5E1",
                    backgroundColor: "#F8FAFC",
                    color: "#334155",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
              <p
                style={{
                  margin: "5px 0 0 0",
                  fontSize: "12px",
                  color: "#64748B",
                }}
              >
                Esta acción crea la cuenta en Supabase Auth sin cerrar tu sesión
                de investigador.
              </p>
            </div>
          ) : (
            <p
              style={{
                margin: 0,
                fontSize: "12.5px",
                color: "#475569",
                backgroundColor: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                padding: "9px 11px",
                lineHeight: "1.45",
              }}
            >
              Guarda este correo en el perfil del participante. Si la persona ya
              tiene cuenta o se registra luego con este mismo correo, verá
              automáticamente su historial en la vista para adultos mayores.
            </p>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: isDesktop ? "row" : "column-reverse",
              justifyContent: "flex-end",
              gap: "10px",
              marginTop: "6px",
            }}
          >
            <Button
              variant="back"
              type="button"
              onClick={onClose}
              style={{ width: isDesktop ? "auto" : "100%", minHeight: "42px" }}
            >
              Cerrar
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={saving}
              style={{ width: isDesktop ? "auto" : "100%", minHeight: "42px" }}
            >
              {saving
                ? "Guardando..."
                : mode === "create"
                  ? "Crear y Vincular Cuenta"
                  : "Guardar Correo"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
