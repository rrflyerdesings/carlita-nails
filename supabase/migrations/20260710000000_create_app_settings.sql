-- ====================================================
-- DATABASE MIGRATION: CREATE APP_SETTINGS TABLE
-- Description: Creates the unified 'app_settings' table to store application state in a single data JSONB field,
-- and configures row-level security policies (RLS) for public read/write access.
-- Also sets up public access rules for the 'wendy-nail-assets' storage bucket.
-- ====================================================

-- 1. CREAR LA TABLA app_settings CON COLUMNA 'data' JSONB
create table if not exists public.app_settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb
);

-- Habilitar Seguridad a Nivel de Fila (RLS)
alter table public.app_settings enable row level security;

-- Políticas de acceso para la tabla app_settings
drop policy if exists "Permitir lectura pública de app_settings" on public.app_settings;
create policy "Permitir lectura pública de app_settings"
on public.app_settings for select
to public
using ( true );

drop policy if exists "Permitir inserción pública de app_settings" on public.app_settings;
create policy "Permitir inserción pública de app_settings"
on public.app_settings for insert
to public
with check ( true );

drop policy if exists "Permitir actualización pública de app_settings" on public.app_settings;
create policy "Permitir actualización pública de app_settings"
on public.app_settings for update
to public
using ( true );

drop policy if exists "Permitir borrado público de app_settings" on public.app_settings;
create policy "Permitir borrado público de app_settings"
on public.app_settings for delete
to public
using ( true );


-- 2. POLÍTICAS PARA EL STORAGE BUCKET (wendy-nail-assets)
-- Asegura que las subidas de archivos e imágenes se guarden y accedan correctamente.
drop policy if exists "Acceso público de lectura para wendy-nail-assets" on storage.objects;
create policy "Acceso público de lectura para wendy-nail-assets"
on storage.objects for select
to public
using ( bucket_id = 'wendy-nail-assets' );

drop policy if exists "Permitir subida de archivos para wendy-nail-assets" on storage.objects;
create policy "Permitir subida de archivos para wendy-nail-assets"
on storage.objects for insert
to public
with check ( bucket_id = 'wendy-nail-assets' );

drop policy if exists "Permitir actualización para wendy-nail-assets" on storage.objects;
create policy "Permitir actualización para wendy-nail-assets"
on storage.objects for update
to public
using ( bucket_id = 'wendy-nail-assets' );

drop policy if exists "Permitir borrado para wendy-nail-assets" on storage.objects;
create policy "Permitir borrado para wendy-nail-assets"
on storage.objects for delete
to public
using ( bucket_id = 'wendy-nail-assets' );
