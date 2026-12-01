# coop

App familiar para un hogar colaborativo: las tareas de casa suman minutos de cooperación,
los peques desbloquean su ocio al cumplir sus retos y un adulto da el OK con su PIN.

React + TypeScript + Vite + Tailwind, con Supabase como base de datos.

## En local

```bash
npm install
npm run dev
```

Sin configurar nada arranca en **modo demo**: los datos se guardan solo en ese navegador.

## Con Supabase

1. Crear un proyecto en Supabase.
2. En *SQL Editor*, ejecutar `supabase/schema.sql` y después `supabase/seed.sql`.
3. En *Authentication > Users*, crear el usuario de la familia (correo y contraseña, «Auto Confirm User»)
   y, en *Sign In / Providers*, desactivar «Allow new users to sign up».
4. Copiar `.env.example` a `.env.local` con la URL y la clave `anon` del proyecto.

Para publicar en GitHub Pages: guardar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como secretos
del repositorio (*Settings > Secrets and variables > Actions*) y activar Pages con origen «GitHub Actions».
Cada cambio en `main` se publica solo.

## Cómo está hecho

- `supabase/schema.sql`: tablas, seguridad y funciones del PIN. `supabase/seed.sql` se genera con `npm run seed`.
- `src/lib/logic.ts`: las reglas (qué toca hoy, retos de cada peque, minutos de ocio).
- `src/store.tsx`: los datos en memoria y cada cambio, que se ve al momento y se guarda por detrás.
- `src/screens/`: pantallas de adultos, de peques y de configuración.
