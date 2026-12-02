import { supabase, createEphemeralAuthClient } from "./supabaseClient";

function isMissingAccountColumnsError(error) {
  const code = error?.code || "";
  const msg = (error?.message || "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    msg.includes("correo") ||
    msg.includes("auth_user_id")
  );
}

// 1. Iniciar una nueva sesión de prueba
export async function startSession(idUsuario) {
  // 1. Verificar sesión
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    console.error("Error de sesión:", sessionError);
    throw new Error(
      "No hay sesión activa. Por favor, vuelve a iniciar sesión.",
    );
  }

  console.log("Iniciando sesión con token de:", session.user.email);

  // 2. Intentar insertar
  const { data, error } = await supabase
    .from("sesiones_prueba")
    .insert([
      {
        id_usuario: idUsuario,
        estado: "activa",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error al insertar en Supabase:", error);
    throw error;
  }

  return data;
}

// 2. Finalizar la sesión activa
export async function endSession(idSesion) {
  const { data, error } = await supabase
    .from("sesiones_prueba")
    .update({
      estado: "finalizada",
      fecha_fin: new Date().toISOString(),
    })
    .eq("id_sesion", idSesion)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// 3. Traer el historial de sesiones recientes
export async function fetchActiveSessions() {
  const { data, error } = await supabase
    .from("sesiones_prueba")
    .select(
      `
      *,
      usuarios (nombres, apellidos)
    `,
    )
    .order("fecha_inicio", { ascending: false })
    .limit(100);

  if (error) throw error;
  return data;
}

// 4. Traer todos los participantes (excluyendo cuentas con is_admin = true)
export async function fetchAllPatients() {
  const { data, error } = await supabase
    .from("usuarios")
    .select(
      "id_usuario, nombres, apellidos, nivel_riesgo_actual, is_admin, correo, auth_user_id",
    )
    .or("is_admin.is.null,is_admin.eq.false")
    .order("nombres", { ascending: true });

  if (error) {
    if (isMissingAccountColumnsError(error)) {
      const { data: legacyData, error: legacyError } = await supabase
        .from("usuarios")
        .select("id_usuario, nombres, apellidos, nivel_riesgo_actual, is_admin")
        .or("is_admin.is.null,is_admin.eq.false")
        .order("nombres", { ascending: true });
      if (legacyError) throw legacyError;
      return legacyData;
    }
    throw error;
  }

  return data;
}

// 5. Crear un nuevo participante en la tabla usuarios (siempre is_admin = false por defecto)
export async function createPatient(nombres, apellidos, is_admin = false) {
  const { data, error } = await supabase
    .from("usuarios")
    .insert([
      {
        nombres,
        apellidos,
        is_admin: Boolean(is_admin),
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// 5b. Asignar correo y crear/vincular cuenta de acceso exclusivo para Adulto Mayor (is_admin = false)
export async function assignPatientAccount({
  idUsuario,
  nombres = "",
  apellidos = "",
  email,
  password = "",
  onlyLinkEmail = false,
}) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!idUsuario) throw new Error("Participante inválido.");
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Ingresa un correo electrónico válido.");
  }

  let authUserId = null;
  let needsEmailConfirmation = false;

  if (!onlyLinkEmail) {
    if (!password || password.length < 6) {
      throw new Error("La contraseña inicial debe tener al menos 6 caracteres.");
    }

    const ephemeralClient = createEphemeralAuthClient();
    const { data: authData, error: signUpError } =
      await ephemeralClient.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            nombres: nombres.trim(),
            apellidos: apellidos.trim(),
            id_usuario_vinculado: idUsuario,
            rol: "adulto_mayor",
          },
        },
      });

    if (signUpError) {
      const msg = (signUpError.message || "").toLowerCase();
      if (msg.includes("already registered") || msg.includes("already exists")) {
        throw new Error(
          "Ese correo ya tiene una cuenta creada. Usa la opción 'Solo vincular correo existente' para asociarlo a este participante.",
        );
      }
      throw new Error("No se pudo crear la cuenta de acceso: " + signUpError.message);
    }

    authUserId = authData?.user?.id || null;
    needsEmailConfirmation = !authData?.session;
  }

  const updatePayload = {
    correo: cleanEmail,
    is_admin: false, // Garantiza acceso exclusivo a vista de adultos mayores
  };
  if (authUserId) {
    updatePayload.auth_user_id = authUserId;
  } else if (onlyLinkEmail) {
    // Al reasignar correo manualmente limpiamos el vínculo anterior para que se enlace al iniciar sesión
    updatePayload.auth_user_id = null;
  }

  const { data: updatedPatient, error: updateError } = await supabase
    .from("usuarios")
    .update(updatePayload)
    .eq("id_usuario", idUsuario)
    .or("is_admin.is.null,is_admin.eq.false")
    .select(
      "id_usuario, nombres, apellidos, nivel_riesgo_actual, is_admin, correo, auth_user_id",
    )
    .single();

  if (updateError) {
    if (isMissingAccountColumnsError(updateError)) {
      throw new Error(
        "Faltan las columnas 'correo' y 'auth_user_id' en public.usuarios. Ejecuta el archivo supabase_migration_cuentas_participantes.sql en el SQL Editor de Supabase.",
      );
    }
    if (updateError.code === "23505") {
      throw new Error(
        "Ese correo electrónico ya está asignado a otro participante.",
      );
    }
    throw updateError;
  }

  return {
    patient: updatedPatient,
    needsEmailConfirmation,
    authUserId,
  };
}

// 5c. Enviar correo de restablecimiento de contraseña al participante
export async function sendPatientPasswordReset(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) throw new Error("El participante no tiene correo asignado.");

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: window.location.origin,
  });

  if (error) throw error;
  return true;
}

// 5d. Desvincular correo/acceso de un participante (conserva sus sesiones e historial)
export async function unlinkPatientAccount(idUsuario) {
  if (!idUsuario) throw new Error("Participante inválido.");

  const { data, error } = await supabase
    .from("usuarios")
    .update({
      correo: null,
      auth_user_id: null,
      is_admin: false,
    })
    .eq("id_usuario", idUsuario)
    .or("is_admin.is.null,is_admin.eq.false")
    .select(
      "id_usuario, nombres, apellidos, nivel_riesgo_actual, is_admin, correo, auth_user_id",
    )
    .single();

  if (error) {
    if (isMissingAccountColumnsError(error)) {
      throw new Error(
        "Faltan las columnas 'correo' y 'auth_user_id' en public.usuarios. Ejecuta supabase_migration_cuentas_participantes.sql en Supabase.",
      );
    }
    throw error;
  }

  return data;
}

// 6. Enviar comando al ESP32
export async function sendCommandToESP32(ipAddress, action, sessionId = null) {
  // action puede ser 'start' o 'stop'
  const url = `http://${ipAddress}/${action}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id_sesion: sessionId }),
    });
    if (!response.ok) throw new Error("Error al comunicarse con el ESP32");
    return true;
  } catch (error) {
    console.error("Error conectando al ESP32:", error);
    // Retornamos false pero no bloqueamos la sesión en la BD,
    // por si el sensor está desconectado (para pruebas).
    return false;
  }
}

// 7. Guardar evaluación de riesgo (Morse + Peligros)
export async function saveEvaluation(
  idUsuario,
  answers,
  hazards,
  score,
  riskLevel,
  contact,
) {
  //Guardar la evaluación Morse
  const { data: evalData, error: evalError } = await supabase
    .from("evaluaciones_mfs")
    .insert([
      {
        id_usuario: idUsuario,
        caidas_previas: answers.caidas || false,
        diagnostico_secundario: answers.diagnostico || false,
        ayuda_ambulatoria: answers.ayuda ? "Requiere apoyo" : "Ninguna",
        via_intravenosa: answers.medicacion || false,
        marcha: answers.marcha ? "Anormal" : "Normal",
        estado_mental: answers.mental ? "Desorientado" : "Orientado",
        puntaje_total: score,
      },
    ])
    .select()
    .single();

  if (evalError) throw evalError;

  //Mapear los 15 peligros
  const mappedHazards = {
    iluminacion_deficiente: hazards.C1 || hazards.E3 || false,
    alfombras_sueltas: hazards.A1 || hazards.B3 || false,
    ausencia_barras: hazards.D1 || hazards.D2 || false,
    obstaculos_ruta: hazards.A2 || hazards.E1 || hazards.E2 || false,
  };

  //Guardar peligros
  await supabase
    .from("peligros_ambientales")
    .insert([{ id_usuario: idUsuario, ...mappedHazards }]);

  //Guardar contacto de emergencia (solo si escribieron algo)
  if (contact && contact.name && contact.phone) {
    await supabase.from("contactos_emergencia").insert([
      {
        id_usuario: idUsuario,
        nombre: contact.name,
        telefono: contact.phone,
        relacion: "Familiar / Cuidador", // Valor por defecto
      },
    ]);
  }

  // 5. Actualizar el nivel de riesgo en la tabla usuarios
  await supabase
    .from("usuarios")
    .update({ nivel_riesgo_actual: riskLevel.replace("Riesgo ", "") })
    .eq("id_usuario", idUsuario);

  await generateRecommendations(idUsuario, hazards);

  return evalData;
}

// 8. Obtener las últimas evaluaciones
export async function fetchEvaluations() {
  const { data, error } = await supabase
    .from("evaluaciones_mfs")
    .select("*, usuarios(nombres, apellidos)")
    .order("fecha_evaluacion", { ascending: false });

  if (error) throw error;

  // Mapeamos el nivel de riesgo desde la tabla usuarios para mantener la compatibilidad
  return data.map((e) => ({
    ...e,
    nivel_riesgo: e.usuarios?.nivel_riesgo_actual || "Sin evaluar",
  }));
}

// 9. Obtener la última sesión (activa o finalizada) de un participante
export async function fetchLatestSessionByUser(idUsuario) {
  const { data, error } = await supabase
    .from("sesiones_prueba")
    .select("*")
    .eq("id_usuario", idUsuario)
    .order("fecha_inicio", { ascending: false })
    .limit(1)
    .maybeSingle(); // Usamos maybeSingle para que no explote si no hay sesiones

  if (error) throw error;
  return data; // Retorna null si el usuario no tiene sesiones
}

// 10. Obtener TODAS las sesiones de un participante
export async function fetchAllSessionsByUser(idUsuario) {
  const { data, error } = await supabase
    .from("sesiones_prueba")
    .select("*")
    .eq("id_usuario", idUsuario)
    .order("fecha_inicio", { ascending: true }); // Orden cronológico

  if (error) throw error;
  return data;
}

// 11. Obtener la telemetría de un arreglo de IDs de sesiones (CON PAGINACIoN)
export async function fetchTelemetryBySessionIds(sessionIds) {
  if (!sessionIds || sessionIds.length === 0) return [];

  let allData = [];
  let from = 0;
  const limit = 1000; // Supabase devuelve máximo 1000 por defecto
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from("eventos_telemetria")
      .select("*")
      .in("id_sesion", sessionIds)
      .order("fecha_hora", { ascending: true })
      .range(from, from + limit - 1); // Paginación

    if (error) throw error;

    if (data.length > 0) {
      allData = [...allData, ...data];
      from += limit;
    }

    // Si devolvió menos de 1000, ya no hay más datos
    if (data.length < limit) {
      hasMore = false;
    }
  }

  return allData;
}

// 12. Generar y guardar recomendaciones en base a los peligros
export async function generateRecommendations(idUsuario, hazards) {
  const recommendationsToInsert = [];

  // Validamos qué peligros marcó para crear las recomendaciones
  if (hazards.A1 || hazards.B3) {
    recommendationsToInsert.push({
      id_usuario: idUsuario,
      tipo_recomendacion: "Entorno",
      descripcion:
        "Fijar alfombras sueltas con cinta antideslizante o retirarlas.",
      estado_aplicada: false,
    });
  }
  if (hazards.C1 || hazards.E3) {
    recommendationsToInsert.push({
      id_usuario: idUsuario,
      tipo_recomendacion: "Iluminación",
      descripcion:
        "Instalar luces nocturnas automáticas en pasillos y dormitorio.",
      estado_aplicada: false,
    });
  }
  if (hazards.D1) {
    recommendationsToInsert.push({
      id_usuario: idUsuario,
      tipo_recomendacion: "Baño",
      descripcion:
        "Instalar barras de sujeción firmes en la ducha y el inodoro.",
      estado_aplicada: false,
    });
  }
  if (hazards.A2 || hazards.E1) {
    recommendationsToInsert.push({
      id_usuario: idUsuario,
      tipo_recomendacion: "Obstáculos",
      descripcion:
        "Despejar cables y señalizar desniveles con cinta reflectante.",
      estado_aplicada: false,
    });
  }

  // Si hay recomendaciones, las insertamos
  if (recommendationsToInsert.length > 0) {
    const { error } = await supabase
      .from("recomendaciones")
      .insert(recommendationsToInsert);

    if (error) console.error("Error guardando recomendaciones:", error);
  }
}

// 13. Obtener perfil del usuario autenticado desde public.usuarios
// Busca primero por id_usuario o auth_user_id y, como respaldo, por correo asignado por el admin
export async function fetchUserProfile(authUserId, authEmail = null) {
  if (!authUserId) return null;

  const fullSelect =
    "id_usuario, nombres, apellidos, fecha_nacimiento, nivel_riesgo_actual, is_admin, correo, auth_user_id";
  const legacySelect =
    "id_usuario, nombres, apellidos, fecha_nacimiento, nivel_riesgo_actual, is_admin";

  // 1) Buscar por id_usuario o auth_user_id
  const { data, error } = await supabase
    .from("usuarios")
    .select(fullSelect)
    .or(`id_usuario.eq.${authUserId},auth_user_id.eq.${authUserId}`)
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isMissingAccountColumnsError(error)) {
      const { data: legacyData, error: legacyErr } = await supabase
        .from("usuarios")
        .select(legacySelect)
        .eq("id_usuario", authUserId)
        .maybeSingle();
      if (legacyErr) {
        console.error("Error obteniendo perfil de usuario:", legacyErr);
        return null;
      }
      return legacyData;
    }
    console.error("Error obteniendo perfil de usuario:", error);
    return null;
  }

  if (data) return data;

  // 2) Respaldo: buscar participante al que el admin le asignó este correo (solo no-admin)
  const cleanEmail = (authEmail || "").trim().toLowerCase();
  if (!cleanEmail) return null;

  const { data: byEmail, error: emailErr } = await supabase
    .from("usuarios")
    .select(fullSelect)
    .ilike("correo", cleanEmail)
    .or("is_admin.is.null,is_admin.eq.false")
    .limit(1)
    .maybeSingle();

  if (emailErr || !byEmail) return null;

  // Vincular auth_user_id automáticamente en el primer inicio de sesión del participante
  if (byEmail.auth_user_id !== authUserId) {
    try {
      const { data: linked } = await supabase
        .from("usuarios")
        .update({ auth_user_id: authUserId, is_admin: false })
        .eq("id_usuario", byEmail.id_usuario)
        .select(fullSelect)
        .maybeSingle();
      if (linked) return linked;
    } catch {
      // Si RLS impide el update, igual devolvemos el perfil encontrado
    }
  }

  return byEmail;
}

// 14. Garantizar que exista el registro en public.usuarios sincronizado con auth.users.id
export async function ensureUserProfile(authUser, extraData = {}) {
  if (!authUser?.id) return null;

  const existing = await fetchUserProfile(authUser.id, authUser.email);
  if (existing) return existing;

  const meta = authUser.user_metadata || {};
  const nombres = (extraData.nombres ?? meta.nombres ?? "").trim();
  const apellidos = (extraData.apellidos ?? meta.apellidos ?? "").trim();
  const fechaNacimiento =
    extraData.fecha_nacimiento ?? meta.fecha_nacimiento ?? null;
  const cleanEmail = (authUser.email || "").trim().toLowerCase() || null;

  // Solo insertamos si contamos con los campos obligatorios NOT NULL de public.usuarios
  if (!nombres || !apellidos) {
    return null;
  }

  const { data, error } = await supabase
    .from("usuarios")
    .insert([
      {
        id_usuario: authUser.id,
        auth_user_id: authUser.id,
        correo: cleanEmail,
        nombres,
        apellidos,
        fecha_nacimiento: fechaNacimiento || null,
        is_admin: false,
      },
    ])
    .select(
      "id_usuario, nombres, apellidos, fecha_nacimiento, nivel_riesgo_actual, is_admin, correo, auth_user_id",
    )
    .single();

  if (error) {
    if (isMissingAccountColumnsError(error)) {
      const { data: legacyData, error: legacyErr } = await supabase
        .from("usuarios")
        .insert([
          {
            id_usuario: authUser.id,
            nombres,
            apellidos,
            fecha_nacimiento: fechaNacimiento || null,
            is_admin: false,
          },
        ])
        .select(
          "id_usuario, nombres, apellidos, fecha_nacimiento, nivel_riesgo_actual, is_admin",
        )
        .single();
      if (legacyErr) throw legacyErr;
      return legacyData;
    }
    throw error;
  }
  return data;
}

// 15. Cargar sesiones, últimos peligros ambientales y último contacto del usuario autenticado
export async function fetchUserLatestContext(idUsuario) {
  if (!idUsuario) {
    return {
      latestSessionId: null,
      allSessionIds: [],
      savedHazards: null,
      savedContact: null,
    };
  }

  const [sessionsRes, hazardRes, contactRes] = await Promise.all([
    fetchAllSessionsByUser(idUsuario).catch(() => []),
    supabase
      .from("peligros_ambientales")
      .select("*")
      .eq("id_usuario", idUsuario)
      .order("fecha_registro", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("contactos_emergencia")
      .select("*")
      .eq("id_usuario", idUsuario)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const allSessionIds = (sessionsRes || []).map((s) => s.id_sesion);
  const latestSession =
    sessionsRes && sessionsRes.length > 0
      ? sessionsRes[sessionsRes.length - 1]
      : null;
  const latestSessionId = latestSession?.id_sesion || null;
  const isLatestSessionActive = latestSession?.estado === "activa";

  return {
    latestSessionId,
    isLatestSessionActive,
    allSessionIds,
    savedHazards: hazardRes?.data || null,
    savedContact: contactRes?.data
      ? {
          name: contactRes.data.nombre || "",
          phone: contactRes.data.telefono || "",
        }
      : null,
  };
}

// 16. Obtener recomendaciones guardadas de un usuario
export async function fetchUserRecommendations(idUsuario) {
  if (!idUsuario) return [];

  const { data, error } = await supabase
    .from("recomendaciones")
    .select("*")
    .eq("id_usuario", idUsuario)
    .order("fecha_generacion", { ascending: false });

  if (error) {
    console.error("Error cargando recomendaciones del usuario:", error);
    return [];
  }

  return data || [];
}

// 17. Guardar/sincronizar el avance de recomendaciones marcadas por el participante en public.recomendaciones
export async function saveUserRecommendationsProgress(
  idUsuario,
  activeHazards,
  checkedActions,
  recommendationsMap,
) {
  if (!idUsuario || !Array.isArray(activeHazards) || activeHazards.length === 0) {
    return { savedToDb: false };
  }

  const existing = await fetchUserRecommendations(idUsuario);

  // Mapeo de respaldo para actualizar también las recomendaciones legadas generadas por categoría
  const legacyCategoryByHazard = {
    A1: "Entorno",
    B3: "Entorno",
    C1: "Iluminación",
    E3: "Iluminación",
    D1: "Baño",
    A2: "Obstáculos",
    E1: "Obstáculos",
  };

  const toInsert = [];
  const updates = [];

  for (const h of activeHazards) {
    const actionText = recommendationsMap[h.id]?.action;
    if (!actionText) continue;

    const isApplied = Boolean(checkedActions[h.id]);

    // Buscamos si ya existe esta recomendación exacta para este usuario
    const exactMatch = existing.find((row) => row.descripcion === actionText);
    if (exactMatch) {
      if (exactMatch.estado_aplicada !== isApplied) {
        updates.push(
          supabase
            .from("recomendaciones")
            .update({ estado_aplicada: isApplied })
            .eq("id_recomendacion", exactMatch.id_recomendacion),
        );
      }
    } else {
      toInsert.push({
        id_usuario: idUsuario,
        tipo_recomendacion: h.zone,
        descripcion: actionText,
        estado_aplicada: isApplied,
      });
    }

    // Si existe una fila legada con la categoría correspondiente, mantenemos su estado coherente
    const legacyCat = legacyCategoryByHazard[h.id];
    if (legacyCat) {
      const legacyMatch = existing.find(
        (row) =>
          row.tipo_recomendacion === legacyCat &&
          row.descripcion !== actionText,
      );
      if (legacyMatch && legacyMatch.estado_aplicada !== isApplied) {
        updates.push(
          supabase
            .from("recomendaciones")
            .update({ estado_aplicada: isApplied })
            .eq("id_recomendacion", legacyMatch.id_recomendacion),
        );
      }
    }
  }

  if (toInsert.length > 0) {
    const { error: insertErr } = await supabase
      .from("recomendaciones")
      .insert(toInsert);
    if (insertErr) throw insertErr;
  }

  if (updates.length > 0) {
    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }

  return { savedToDb: true };
}
