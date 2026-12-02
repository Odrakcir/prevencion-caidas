-- ============================================================================
-- Migración: Gestión de cuentas de acceso para participantes (Solo Adulto Mayor)
-- Ejecutar en Supabase -> SQL Editor
-- ============================================================================

-- 1. Agregar columnas para vincular un correo y un usuario de Supabase Auth
--    al registro existente del participante en public.usuarios (conservando todas
--    sus sesiones, telemetría, evaluaciones y recomendaciones previas).
ALTER TABLE public.usuarios
  ADD COLUMN IF NOT EXISTS correo TEXT,
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

-- 2. Índices únicos parciales (ignoran NULL y evitan duplicados de correo/auth)
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_correo_lower_unique_idx
  ON public.usuarios (LOWER(correo))
  WHERE correo IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_auth_user_id_unique_idx
  ON public.usuarios (auth_user_id)
  WHERE auth_user_id IS NOT NULL;

-- 3. Sincronizar automáticamente correo y auth_user_id de usuarios ya registrados
--    antes de esta migración (cuando id_usuario ya coincide con auth.users.id)
UPDATE public.usuarios u
SET
  correo = COALESCE(u.correo, LOWER(TRIM(a.email))),
  auth_user_id = COALESCE(u.auth_user_id, a.id)
FROM auth.users a
WHERE u.id_usuario = a.id
  AND (u.correo IS NULL OR u.auth_user_id IS NULL);

-- 4. Normalizar correos existentes si hubiera espacios/mayúsculas
UPDATE public.usuarios
SET correo = LOWER(TRIM(correo))
WHERE correo IS NOT NULL AND correo <> LOWER(TRIM(correo));

-- ============================================================================
-- 4. FUNCIONES AUXILIARES PARA RLS (evitan recursión infinita en public.usuarios)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.usuarios
    WHERE (id_usuario = auth.uid() OR auth_user_id = auth.uid())
      AND is_admin = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.current_usuario_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id_usuario
  FROM public.usuarios
  WHERE id_usuario = auth.uid()
     OR auth_user_id = auth.uid()
     OR (
       correo IS NOT NULL
       AND LOWER(correo) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
       AND COALESCE(is_admin, FALSE) = FALSE
     )
  LIMIT 1;
$$;

-- ============================================================================
-- 5. POLÍTICAS RLS SEGURAS PARA public.usuarios
--    Reemplaza las políticas abiertas previas ("true") por reglas estrictas:
--    - Admin ve y gestiona todos los participantes.
--    - Adulto mayor solo ve/vincula su propia fila y NUNCA puede cambiar is_admin.
--    (El ESP32 solo escribe en eventos_telemetria, por lo que no se ve afectado.)
-- ============================================================================
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;

-- Eliminar políticas abiertas anteriores (en RLS las políticas permisivas se combinan con OR)
DROP POLICY IF EXISTS "Permitir lectura y escritura usuarios" ON public.usuarios;
DROP POLICY IF EXISTS "Lectura de usuarios" ON public.usuarios;

-- 5a) Lectura: Admin ve todo; adulto mayor solo ve su propia fila (por id, auth_user_id o correo asignado)
DROP POLICY IF EXISTS "usuarios_select_propio_o_admin" ON public.usuarios;
CREATE POLICY "usuarios_select_propio_o_admin"
  ON public.usuarios
  FOR SELECT
  TO authenticated
  USING (
    public.is_current_user_admin()
    OR id_usuario = auth.uid()
    OR auth_user_id = auth.uid()
    OR (
      correo IS NOT NULL
      AND LOWER(correo) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      AND COALESCE(is_admin, FALSE) = FALSE
    )
  );

-- 5b) Inserción: Admin crea participantes; adulto mayor auto-registrado solo crea su propia fila (is_admin = false)
DROP POLICY IF EXISTS "usuarios_insert_propio_o_admin" ON public.usuarios;
CREATE POLICY "usuarios_insert_propio_o_admin"
  ON public.usuarios
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_current_user_admin()
    OR (
      id_usuario = auth.uid()
      AND COALESCE(is_admin, FALSE) = FALSE
    )
  );

-- 5c) Actualización por Admin: puede asignar/desvincular correo y auth_user_id de participantes no-admin
DROP POLICY IF EXISTS "usuarios_update_admin" ON public.usuarios;
CREATE POLICY "usuarios_update_admin"
  ON public.usuarios
  FOR UPDATE
  TO authenticated
  USING (public.is_current_user_admin())
  WITH CHECK (public.is_current_user_admin());

-- 5d) Actualización por Adulto Mayor: puede vincular su auth_user_id o actualizar su nivel de riesgo,
--     pero NUNCA elevarse a is_admin = true
DROP POLICY IF EXISTS "usuarios_update_propio_adulto_mayor" ON public.usuarios;
CREATE POLICY "usuarios_update_propio_adulto_mayor"
  ON public.usuarios
  FOR UPDATE
  TO authenticated
  USING (
    COALESCE(is_admin, FALSE) = FALSE
    AND (
      id_usuario = auth.uid()
      OR auth_user_id = auth.uid()
      OR (
        correo IS NOT NULL
        AND LOWER(correo) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      )
    )
  )
  WITH CHECK (
    COALESCE(is_admin, FALSE) = FALSE
    AND (auth_user_id IS NULL OR auth_user_id = auth.uid())
  );
