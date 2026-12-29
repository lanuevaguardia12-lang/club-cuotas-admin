# Club Cuotas Admin

Aplicacion web productiva para administrar cuotas, jugadores, cobranzas y cash
flow de un club deportivo.

La app es mobile first, responsive para escritorio y consume datos mediante
`IDataService`. PostgreSQL es la única fuente del runtime; Sheets queda limitado
a las herramientas de importación histórica.

> **Migración completada:** directorio, cuotas, pagos, finanzas, partidos,
> asistencias y datos operativos ya están en PostgreSQL. No configurar
> `DATA_SOURCE=google-sheets`, variables `GOOGLE_SHEETS_*` ni variables
> `GOOGLE_FORMS_*` en el runtime. Las secciones antiguas de migración describen
> el proceso histórico; la app ya no lee ni escribe hojas.

## Stack

- Next.js 15 con App Router
- React 19
- TypeScript
- TailwindCSS 4
- shadcn/ui
- React Hook Form
- Zod
- Lucide React
- TanStack Table
- next-themes para modo claro y oscuro
- JWT con cookie `httpOnly` para autenticacion
- ESLint
- Prettier
- GitHub Actions
- Vercel
- PWA con manifest, service worker, iconos y favicons

## Identidad visual

- Logo institucional: `public/brand/escudo-la-nueva-guardia.png`.
- Color primario: `#012F77`.
- Color secundario: `#0094DC`.
- Color de alerta: `#C10202`.
- Color destacado: `#F4CE0F`.

El escudo se usa como logo por defecto en la interfaz, metadata social, favicon
y PWA. Si la configuración de la aplicación no define `logo_url`, se usa este
logo institucional como fallback.

## Estructura

```text
app/
  (dashboard)/
    cash-flow/
    fee-calculator/
    layout.tsx
    page.tsx
    players/
      [playerId]/
    reports/
    settings/
    users/
  api/
    auth/
      logout/
  globals.css
  layout.tsx
  login/
  manifest.ts
  robots.ts
  sitemap.ts
components/
  auth/
  cash-flow/
  fee-calculator/
  layout/
  providers/
  reminders/
  settings/
  ui/
hooks/
lib/
  auth/
public/
  brand/
  favicon.svg
  icons/
  sw.js
services/
  auth/
  DatabaseService.ts
  database/
    club-operations.ts
    record-codecs.ts
    records/
  IDataService.ts
  data-service.ts
types/
utils/
.github/
  workflows/
    ci.yml
    vercel.yml
```

### Operaciones del club

`services/database/club-operations.ts` mantiene la interfaz que usa `DatabaseService`.
Agregá las reglas y validaciones de cada operación en el módulo de su área.

- `accounts/` gestiona usuarios, perfiles y autenticación. Si falla la consulta de
  duplicados, se registra el error y se cancela el alta.
- `dashboard/read-periods.ts` prepara el plantel y los datos de cuotas una vez por
  consulta. El tablero y los perfiles reutilizan ese cálculo para todos los meses
  solicitados. `fee-calculator/read-inputs.ts` define las dependencias de lectura.
- `finance-mutation.ts` agrupa las escrituras de cuotas, caja, beneficios y pagos.
  Las operaciones anidadas usan la misma transacción. Solo la operación exterior
  invalida las vistas después de confirmar los cambios. Los gastos de jugadores
  conservan su transacción propia en `PlayerExpenseStore`.
- `matches/` contiene los registros del DT y los cambios del fixture.
  `equipment/` administra las asignaciones de indumentaria.

Las pruebas de `tests/club-operations.test.mjs` usan datos en memoria y verifican
las lecturas, los permisos de alta y la reversión de escrituras.

### Conversión de registros

Los servicios de la app importan directamente desde `services/database/records/`.
Para cambiar un formato, buscá el módulo del área que lo utiliza.

- `accounts/`, `players/` y `matches/` resuelven perfiles, historial de cuotas y asistencias.
  El fixture y las votaciones comparten `lib/league/apply-match-override.ts` para respetar
  el marcador oficial y aplicar cambios de horario y goles.
- `fees/`, `payments/` y `cash-flow/` separan los formatos de las cuotas, los pagos del
  proveedor y los movimientos de caja. La importación conserva los registros inactivos.
- `dashboard/`, `coach/` y `exports/` preparan indicadores, informes del DT y exportaciones.
  El resumen agrupa las cuotas por jugador en una pasada y conserva el primer registro
  cuando se repite un período.
- `shared/` contiene las reglas comunes de fechas, períodos, identificadores y caché.
  Las escrituras dentro de una transacción difieren la invalidación hasta confirmar.
  El evento `database.cache_invalidation_failed` identifica un fallo al refrescar la caché.

`services/database/record-codecs.ts` conserva las exportaciones para las herramientas
de importación y las pruebas. Podés verificar las conversiones con datos simulados
mediante `node --test tests/record-codecs.test.mjs`.

## Funcionalidades incluidas

- Layout responsive mobile first.
- Navbar superior.
- Sidebar fijo en escritorio.
- Sidebar mobile con panel lateral.
- Modo claro y oscuro.
- Login con usuario administrador.
- Credenciales tomadas desde variables de entorno.
- JWT firmado con `AUTH_SECRET`.
- Cookie de sesion `httpOnly`, `sameSite=lax` y `secure` en produccion.
- Proteccion server-side de rutas privadas con redireccion a `/login`.
- Roles `Administrador`, `Tesorero` y `Profesor` con permisos RBAC.
- Capa `UserStore` preparada para multiples usuarios por `AUTH_USERS_JSON`.
- Dashboard avanzado consumiendo datos desde `IDataService`.
- Indicadores de jugadores, morosidad, ingresos, comparativa anual, altas y bajas.
- Graficos interactivos con Recharts.
- Seccion Cash Flow con ingresos, gastos, balance, saldo y graficos.
- Seccion Calculador de cuota con costos por vigencia, costos fijos, canchas
  reales, politica de devoluciones, partidos jugados y cuota final por jugador.
- Exportacion de jugadores, cuotas, ingresos y cash flow.
- Formatos de exportacion: Excel, CSV y PDF.
- Tabla profesional de jugadores con TanStack Table.
- Busqueda, filtros, ordenamiento, paginacion y vista mobile responsive.
- Badges de estado: `Pagó`, `Debe`, `Pendiente`.
- Ficha de jugador con historial completo y los 12 meses del año.
- Actualizacion de estado mensual `Pagado` / `Impago` desde server actions.
- Boton `Enviar recordatorio` con WhatsApp y mensaje configurable.
- Panel de configuracion para nombre del club, logo, WhatsApp, cuota, color y
  modo oscuro.
- Configuracion validada con React Hook Form y Zod.
- Historial de cambios y logs mediante panel de auditoria.
- Campana global con historial de notificaciones y estado leido/no leido.
- Recordatorios automaticos en cola mediante Vercel Cron.
- Integracion preparada con Mercado Pago Checkout Pro.
- Integracion preparada con Stripe Checkout.
- API REST protegida con sesion o `API_SECRET`.
- Webhooks para Mercado Pago y Stripe con validacion de firma.
- `DatabaseService` con PostgreSQL como fuente del runtime.
- Capa abstracta `IDataService` para las operaciones de datos de la app.
- Ruta placeholder para administracion futura de usuarios.
- Componentes base shadcn/ui: `Button`, `Card`, `Sheet`.
- Alias `@/*` apuntando a la raiz del proyecto.
- Lazy loading y code splitting para graficos y tablas pesadas.
- SEO tecnico con metadata, Open Graph, Twitter Card, robots y sitemap.
- PWA con `manifest.webmanifest`, service worker, iconos y favicons.
- Push notifications Web Push con VAPID para cuotas impagas y votacion MVP.
- Headers de seguridad y cache para assets estaticos.
- Configuracion lista para Vercel.
- CI de GitHub con formato, lint, typecheck, auditoria y build.
- Deploy automatico a Vercel desde GitHub Actions.
- Dependabot para npm y GitHub Actions.

## Requisitos

- Node.js 22 (igual que producción y CI)
- npm

La version recomendada esta fijada en `.nvmrc`.

## Instalacion

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abrir:

```text
http://localhost:3000
```

## Variables de entorno

```bash
NEXT_PUBLIC_APP_NAME="La Nueva Guardia"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_SITE_INDEXABLE=false
NEXT_PUBLIC_PWA_ENABLED=true
NEXT_PUBLIC_REMINDER_TEMPLATE="Buenas {nombre}, ¿cómo estás? Porfa acordate de pagar la cuota de {mes}.\nEl monto es {monto}.\nRegistrá el pago en /pagar-cuota"
NEXT_PUBLIC_DEFAULT_MONTHLY_FEE=0
NEXT_PUBLIC_PRIMARY_COLOR="#012f77"
DIRECTORY_DATA_SOURCE=postgresql
FINANCE_DATA_SOURCE=postgresql
MATCHES_DATA_SOURCE=postgresql
DATABASE_URL="replace-with-supabase-transaction-pooler-uri"
DIRECT_URL="replace-with-supabase-session-uri"
SUPABASE_URL="replace-with-supabase-url"
SUPABASE_SECRET_KEY="replace-with-server-secret-key"

AUTH_SECRET="replace-with-a-long-random-secret"
AUTH_SESSION_MAX_AGE_SECONDS=28800
ADMIN_USERNAME="replace-with-admin-username"
ADMIN_PASSWORD="replace-with-a-strong-password"
ADMIN_NAME="replace-with-admin-display-name"
AUTH_USERS_JSON='[{"id":"admin","username":"admin","password":"replace-with-a-strong-password","name":"Administrador","role":"admin"},{"id":"tesorero","username":"tesorero","password":"replace-with-a-strong-password","name":"Tesorero","role":"treasurer"},{"id":"profesor","username":"profesor","password":"replace-with-a-strong-password","name":"Profesor","role":"coach"},{"id":"ivo-unzaga","username":"ivo","password":"replace-with-a-strong-password","name":"Ivo Unzaga","role":"player","playerId":"ivo-unzaga"}]'

API_SECRET="replace-with-a-long-random-api-secret"
CRON_SECRET="replace-with-a-long-random-cron-secret"
WHATSAPP_BOT_WEBHOOK_URL=""
WHATSAPP_BOT_WEBHOOK_SECRET=""
WHATSAPP_BOT_RUNNER_SECRET=""

NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
VAPID_SUBJECT="mailto:lanuevaguardia12@gmail.com"

MERCADO_PAGO_ACCESS_TOKEN="replace-with-mercado-pago-access-token"
MERCADO_PAGO_WEBHOOK_SECRET="replace-with-mercado-pago-webhook-secret"
MERCADO_PAGO_CURRENCY="ARS"
STRIPE_SECRET_KEY="replace-with-stripe-secret-key"
STRIPE_WEBHOOK_SECRET="replace-with-stripe-webhook-secret"
STRIPE_AMOUNT_MULTIPLIER=100


```

No subir archivos `.env.local` ni credenciales al repositorio.

Para generar `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

### Entornos

- Desarrollo local: copiar `.env.example` a `.env.local`.
- Produccion: usar `.env.production.example` como referencia y cargar las
  variables reales en Vercel.
- GitHub Actions: las credenciales de Vercel se cargan como secrets del
  repositorio, no como variables `.env`.

Variables publicas:

- `NEXT_PUBLIC_APP_NAME`: nombre visible de la app.
- `NEXT_PUBLIC_APP_URL`: URL canonica usada por metadata, sitemap y robots.
- `NEXT_PUBLIC_SITE_INDEXABLE`: `false` por defecto para un panel privado.
  Cambiar a `true` solo si se desea permitir indexacion publica.
- `NEXT_PUBLIC_PWA_ENABLED`: activa o desactiva el registro del service worker.
- `NEXT_PUBLIC_REMINDER_TEMPLATE`: plantilla inicial para WhatsApp.
- `NEXT_PUBLIC_DEFAULT_MONTHLY_FEE`: valor de cuota por defecto.
- `NEXT_PUBLIC_PRIMARY_COLOR`: color principal usado por metadata y manifest.

Variables privadas:

- `AUTH_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_NAME`,
  `AUTH_USERS_JSON`.
- `API_SECRET`, `CRON_SECRET`.
- `WHATSAPP_BOT_RUNNER_SECRET` si se usa el bot local de WhatsApp.
- `WHATSAPP_BOT_WEBHOOK_URL`, `WHATSAPP_BOT_WEBHOOK_SECRET` si se usa un bot
  externo de WhatsApp.
- `MERCADO_PAGO_*`, `STRIPE_*`.
- `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`.
- `DIRECTORY_DATA_SOURCE=postgresql`, `FINANCE_DATA_SOURCE=postgresql`,
  `MATCHES_DATA_SOURCE=postgresql`.
- `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` sólo para Google OAuth.

Las credenciales `GOOGLE_SHEETS_*` sólo se usan para la importación histórica;
no se cargan en el runtime. La referencia está en `.env.migration.example`.

## Autenticacion

La autenticacion usa JWT firmado con `jose` y guardado en una cookie `httpOnly`.

Flujo:

1. El usuario entra a `/login`.
2. El server action valida `AUTH_USERS_JSON` y/o `ADMIN_USERNAME` +
   `ADMIN_PASSWORD`.
3. Si las credenciales son correctas, se crea un JWT.
4. El JWT se guarda en `dashboard_session`.
5. El layout server-side protege todas las rutas privadas.
6. Si no hay sesion valida, redirige a `/login?redirectTo=...`.

Roles soportados:

- `admin`: Administrador, acceso total.
- `treasurer`: Tesorero, acceso financiero, pagos, reportes y auditoria.
- `coach`: Profesor, acceso operativo a jugadores, cuotas y recordatorios.
- `player`: Jugador, acceso a `/mi-cuota` y sus notificaciones.

Los permisos se definen en `lib/auth/roles.ts` y se usan en navegacion, paginas y
API REST. `AUTH_USERS_JSON` permite declarar multiples usuarios sin hardcodear
credenciales:

```json
[
  {
    "id": "tesorero",
    "username": "tesorero",
    "password": "usar-un-secreto-real",
    "name": "Tesorero",
    "role": "treasurer"
  },
  {
    "id": "ivo-unzaga",
    "username": "ivo",
    "password": "usar-un-secreto-real",
    "name": "Ivo Unzaga",
    "role": "player",
    "playerId": "ivo-unzaga"
  }
]
```

Archivos principales:

- `app/login/page.tsx`
- `app/login/actions.ts`
- `app/(dashboard)/layout.tsx`
- `lib/auth/jwt.ts`
- `lib/auth/session.ts`
- `services/auth/user-store.ts`
- `services/auth/env-admin-user-store.ts`

Para una etapa con PostgreSQL, reemplazar `EnvAdminUserStore` por un store
respaldado por base de datos, API interna o proveedor externo manteniendo el
contrato `UserStore`.

## Historial de Google Sheets

Esta sección conserva detalles de las fuentes antiguas y del formato usado por
los importadores. No describe el runtime actual: `getDataService()` siempre
devuelve `DatabaseService`, y el cliente de Sheets fue eliminado del runtime. La
app no necesita `GOOGLE_SHEETS_*` ni
variables de Google Forms.

Las operaciones de la app leen y escriben en PostgreSQL mediante stores privados.
Las herramientas `db:archive-sheets` e `import-*` sirven sólo para copiar y
cotejar datos históricos antes de retirar las credenciales de migración.

Flujo:

1. Las páginas protegidas llaman a `getDataService()`.
2. El factory devuelve `DatabaseService`.
3. PostgreSQL autentica y guarda los datos desde el servidor.
4. Los importadores históricos se conservan para auditoría y no forman parte de
   las peticiones de la aplicación.

Archivos principales:

- `services/IDataService.ts`
- `services/database/club-operations.ts`
- `services/DatabaseService.ts`
- `services/data-service.ts`
- `types/dashboard.ts`

### Cuenta de servicio para importación histórica

La cuenta de servicio sólo hace falta mientras se archivan las fuentes antiguas.
No configurar sus variables en Vercel. Copiar temporalmente las variables de
`.env.migration.example` al entorno local de migración y quitarlas al terminar.

La clave privada de importación conserva los saltos de línea escapados como `\n`.

### Formato de las hojas

Rangos por defecto:

- `Jugadores!A:Z` como persistencia del ABM de jugadores
- `CuentasUsuario!A:Z` para datos de cuenta, foto de perfil y contraseña
  actualizada
- `AsistenciasJugadores!A:Z` para snapshots historicos de asistencia anual,
  racha y ultima asistencia por jugador
- `Cuotas!A:Z` para estados de pago heredados, opcional para el calculador
- `CashFlow!A:Z`
- `Configuracion!A:B`
- `CalculadoraJugadores!A:Z` para estado activo/inactivo por periodo
- `Auditoria!A:Z`
- `Logs!A:Z`
- `Notificaciones!A:Z`
- `Recordatorios!A:Z`
- `Pagos!A:Z`
- `JugadorPartidoVotos!A:Z`
- `CalculadoraCostos!A:Z`
- `CalculadoraReales!A:Z`
- `Politica devoluciones!A:C`
- `Partidos jugados formulario!A:Z` en el Sheet definido por
  `GOOGLE_SHEETS_MATCHES_SPREADSHEET_ID`.
- `Respuestas de formulario!A:Z` y `Gastos nueva guardia!A:Z` en el Sheet
  definido por `GOOGLE_SHEETS_CLUB_SPREADSHEET_ID`.

### Archivo histórico de la planilla operativa (solo referencia)

La fuente oficial del padrón es el ABM `/players`, persistido en PostgreSQL. La
aplicación no lee hojas antiguas de jugadores, cuotas o formularios.

Los telefonos locales como `1154012398` se normalizan internamente a formato
WhatsApp Argentina (`549...`).

- Los ingresos de Cash Flow salen de cuotas pagadas y los gastos de
  `Gastos nueva guardia`.
- El calculador resta al jugador los gastos que haya pagado en el mes anterior,
  matcheando la columna `Pagado por` contra el nombre del jugador.
- El estado `Pagó` del dashboard sale de `Respuestas de formulario`: se busca el
  jugador, el `Año` y el `Mes` vigente. Si coinciden con el periodo, figura pago.
- Si no existe `Configuracion`, la app usa configuracion por defecto y no rompe
  la pantalla.

Las tablas siguientes documentan el formato original de la planilla archivada;
no se necesita configurar un Service Account para usar la aplicación.

Hoja `Jugadores`:

| id              | nombre          | telefono       | email            | categoria | observaciones | estado | fecha_alta | fecha_baja | creado_en            | actualizado_en       |
| --------------- | --------------- | -------------- | ---------------- | --------- | ------------- | ------ | ---------- | ---------- | -------------------- | -------------------- |
| martina-alvarez | Martina Alvarez | +5491111111111 | martina@mail.com | Plantel   | Becada 50%    | activo | 2026-07-19 |            | 2026-07-19T12:00:00Z | 2026-07-19T12:00:00Z |
| tomas-fernandez | Tomas Fernandez | +5491122222222 |                  | Plantel   |               | activo | 2026-07-19 |            | 2026-07-19T12:00:00Z | 2026-07-19T12:00:00Z |

Hoja `Cuotas`:

| id      | jugador_id | periodo | monto | estado    | vencimiento | fecha_pago |
| ------- | ---------- | ------- | ----- | --------- | ----------- | ---------- |
| CUO-001 | JUG-001    | 2026-07 | 25000 | pagada    | 2026-07-10  | 2026-07-05 |
| CUO-002 | JUG-002    | 2026-07 | 25000 | pendiente | 2026-07-10  |            |

Hoja `CashFlow`:

| id      | fecha      | periodo | tipo    | concepto        | monto | repite_mensual | vigencia_desde | vigencia_hasta | notas        | activo |
| ------- | ---------- | ------- | ------- | --------------- | ----- | -------------- | -------------- | -------------- | ------------ | ------ |
| MOV-001 | 2026-07-05 | 2026-07 | ingreso | Sponsor         | 80000 | false          | 2026-07        | 2026-07        | Pago puntual | true   |
| MOV-002 | 2026-07-12 | 2026-07 | gasto   | Alquiler cancha | 25000 | true           | 2026-07        | 2026-12        | Mensual      | true   |

Hoja `Configuracion`:

| clave                     | valor                                                                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| club_name                 | La Nueva Guardia                                                                                                                                               |
| logo_url                  | https://example.com/logo.png                                                                                                                                   |
| whatsapp_message_template | Buenas {nombre}, ¿cómo estás? Porfa acordate de pagar la cuota de {mes}.\nEl monto es {monto}.\nY completar el formulario! https://forms.gle/FFmGxDKRM4UNhM5h6 |
| monthly_fee               | 25000                                                                                                                                                          |
| primary_color             | #012f77                                                                                                                                                        |
| dark_mode                 | false                                                                                                                                                          |

Hoja `Auditoria`:

| id      | timestamp            | actor_id | actor_name    | actor_role | action                   | entity_type | entity_id    | summary                    | metadata |
| ------- | -------------------- | -------- | ------------- | ---------- | ------------------------ | ----------- | ------------ | -------------------------- | -------- |
| AUD-001 | 2026-07-16T12:00:00Z | admin    | Administrador | admin      | settings.updated         | settings    | app-settings | Configuracion actualizada. | {}       |
| AUD-002 | 2026-07-16T12:05:00Z | system   | Sistema       | system     | payment.webhook_received | payment     | 123456       | Webhook recibido.          | {}       |

Hoja `Logs`:

| id      | timestamp            | level   | source         | message                  | context |
| ------- | -------------------- | ------- | -------------- | ------------------------ | ------- |
| LOG-001 | 2026-07-16T12:00:00Z | warning | ClubOperations | Rango premium sin datos. | {}      |

Hoja `Notificaciones`:

| id      | created_at           | title           | message              | type | status | target_role | target_user_id | target_player_id | reference_id          | url       | read_at |
| ------- | -------------------- | --------------- | -------------------- | ---- | ------ | ----------- | -------------- | ---------------- | --------------------- | --------- | ------- |
| NOT-001 | 2026-07-16T12:00:00Z | Pago confirmado | Se registro un pago. | info | unread | treasurer   |                |                  | payment:2026-07:JUG-1 | /payments |         |

Hoja `Recordatorios`:

| id      | created_at           | scheduled_for        | period  | player_id | player_name | phone          | payment_status | message    | status | sent_at | error |
| ------- | -------------------- | -------------------- | ------- | --------- | ----------- | -------------- | -------------- | ---------- | ------ | ------- | ----- |
| REM-001 | 2026-07-16T12:00:00Z | 2026-07-16T12:00:00Z | 2026-07 | JUG-001   | Juan Perez  | +5491111111111 | pending        | Hola Juan. | queued |         |       |

Hoja `Pagos`:

| id      | provider     | external_id | player_id | player_name | period  | amount | currency | status  | checkout_url | created_at           | updated_at           | raw_event_type   |
| ------- | ------------ | ----------- | --------- | ----------- | ------- | ------ | -------- | ------- | ------------ | -------------------- | -------------------- | ---------------- |
| PAY-001 | mercado-pago | 123456      | JUG-001   | Juan Perez  | 2026-07 | 25000  | ARS      | pending | https://...  | 2026-07-16T12:00:00Z | 2026-07-16T12:00:00Z | checkout.created |

Hoja `CalculadoraCostos`:

| id     | nombre | tipo  | vigencia_desde | vigencia_hasta | monto | repite_mensual | dividir_entre | cantidad_estimada | notas | activo |
| ------ | ------ | ----- | -------------- | -------------- | ----- | -------------- | ------------- | ----------------- | ----- | ------ |
| cost-1 | Cancha | court | 2026-07        | 2026-12        | 50000 | true           | 20            | 4                 |       | true   |
| cost-2 | DT     | fixed | 2026-07        | 2026-12        | 23000 | true           | 20            | 1                 |       | true   |

Hoja `CalculadoraReales`:

| id       | costo_id | periodo | cantidad_real | notas | actualizado_en       |
| -------- | -------- | ------- | ------------- | ----- | -------------------- |
| real-001 | cost-1   | 2026-07 | 5             |       | 2026-07-17T12:00:00Z |

Hoja externa `Partidos jugados formulario`:

| Marca temporal    | Rival       | Fecha    | Jugadores que ingresaron |
| ----------------- | ----------- | -------- | ------------------------ |
| 7/6/2026 16:25:19 | Green Ville | 6/6/2026 | Juan Perez, Pedro Gomez  |

Si la hoja trae la columna `Competencia`, los valores soportados son `Torneo`,
`Copa` y `Amistoso`. Torneo y Copa se cruzan con el fixture oficial por fecha,
rival y competencia. Amistoso genera una card propia sin resultado oficial.

Hoja `JugadorPartidoVotos`:

| id      | partido_id                | fecha_partido | rival       | votante_user_id | votante_player_id | votante_nombre | primer_voto_jugador | segundo_voto_jugador | creado_en            |
| ------- | ------------------------- | ------------- | ----------- | --------------- | ----------------- | -------------- | ------------------- | -------------------- | -------------------- |
| vote-01 | match-2026-06-06-green... | 2026-06-06    | Green Ville | ivo             | ivo-unzaga        | Ivo Unzaga     | Juan Perez          | Pedro Gomez          | 2026-06-07T10:00:00Z |

Hoja `JugadorPartidoAjustes`:

| partido_id | fecha      | rival       | competencia | jugadores               | actualizado_por_user_id | actualizado_por | actualizado_en       |
| ---------- | ---------- | ----------- | ----------- | ----------------------- | ----------------------- | --------------- | -------------------- |
| match-...  | 2026-08-07 | Rival Libre | Amistoso    | Juan Perez, Pedro Gomez | admin                   | Administrador   | 2026-08-07T10:00:00Z |

Esta hoja guarda correcciones admin de amistosos. No modifica las respuestas
crudas del formulario.

Reglas de votación:

- Cada usuario puede votar una sola vez por partido.
- Cada voto exige dos jugadores distintos.
- Las opciones salen únicamente de `Jugadores que ingresaron` del partido.
- La votacion abre cuando el partido queda cargado en el formulario y dura 7
  dias. Si no hay marca temporal, se usa la fecha del partido como fallback.
- `Ver resultados` muestra un podio visual con los 3 jugadores mas votados,
  usando la foto de perfil de `CuentasUsuario` cuando existe y un avatar de
  iniciales como fallback.
- La seccion visible se llama `MVP y ranking` y se divide en tabs: `MVP` para
  votaciones pendientes e historial compacto, `Ranking` para primeros, segundos
  y terceros puestos acumulados, y `Rachas` para racha actual y asistencia desde
  el inicio de temporada configurado.
- La pantalla muestra cada partido como `La Nueva Guardia vs Rival` y la fecha
  del encuentro.
- Solo el rol Administrador puede editar cards de `Amistoso`. Los partidos
  oficiales de Torneo/Copa se consideran fuente de fixture y no se editan desde
  la app.

Hoja `CuentasUsuario`:

| user_id    | username | rol    | nombre     | email           | telefono   | foto_perfil | password_hash | password_actualizado_en | actualizado_en       |
| ---------- | -------- | ------ | ---------- | --------------- | ---------- | ----------- | ------------- | ----------------------- | -------------------- |
| ivo-unzaga | ivo      | player | Ivo Unzaga | ivo@example.com | 1159556277 | data:image… | pbkdf2…       | 2026-08-03T12:00:00Z    | 2026-08-03T12:00:00Z |

- `foto_perfil` guarda una imagen comprimida como data URL chica.
- `password_hash` nunca guarda la contraseña plana; usa PBKDF2 con sal aleatoria.
- Si `password_hash` está vacío, el login usa la contraseña definida en Vercel por
  `AUTH_USERS_JSON` o `ADMIN_PASSWORD`.

Hoja `AsistenciasJugadores`:

| id                         | jugador_id | jugador    | temporada | fecha_inicio | partidos_totales | partidos_asistidos | porcentaje_asistencia | racha_actual | ultima_asistencia_fecha | ultima_asistencia_rival | calculado_en         | actualizado_en       |
| -------------------------- | ---------- | ---------- | --------- | ------------ | ---------------- | ------------------ | --------------------- | ------------ | ----------------------- | ----------------------- | -------------------- | -------------------- |
| attendance-2026-ivo-unzaga | ivo-unzaga | Ivo Unzaga | 2026      | 2026-08-11   | 10               | 8                  | 0.8                   | 5            | 2026-09-12              | Haras del Sur           | 2026-09-12T12:00:00Z | 2026-09-12T12:00:00Z |

La asistencia del perfil se calcula desde `Partidos jugados formulario` tomando
todos los partidos desde `2026-08-11`. La app actualiza el snapshot cuando cambia
la cantidad de partidos, asistencias, racha o ultima asistencia.

Encabezados equivalentes soportados:

- Jugadores: `id`, `jugador_id`, `id_jugador`, `player_id`, `nombre`, `name`,
  `jugador`, `categoria`, `category`, `division`, `equipo`, `telefono`, `phone`,
  `whatsapp`, `celular`, `email`, `correo`, `mail`, `correo_electronico`,
  `dni`, `documento`, `fecha_nacimiento`, `nacimiento`, `birth_date`,
  `cuota`, `monto_mensual`, `monthly_fee`, `posicion`, `position`,
  `segunda_posicion`, `posicion_secundaria`, `second_position`,
  `observaciones`, `observacion`, `notas`, `notes`, `estado`, `status`,
  `fecha_alta`, `alta`, `fecha_ingreso`, `ingreso`, `joined_at`, `created_at`,
  `fecha_registro`, `fecha_baja`, `baja`, `fecha_egreso`, `egreso`, `left_at`,
  `deleted_at`.
- Cuotas: `id`, `cuota_id`, `fee_id`, `jugador_id`, `id_jugador`, `player_id`,
  `periodo`, `period`, `mes`, `monto`, `importe`, `amount`, `estado`, `status`,
  `vencimiento`, `fecha_vencimiento`, `due_date`, `fecha_pago`, `paid_at`.
- Cash Flow: `id`, `movimiento_id`, `transaction_id`, `cash_flow_id`, `fecha`,
  `date`, `dia`, `periodo`, `period`, `mes`, `tipo`, `type`, `movimiento`,
  `clase`, `concepto`, `descripcion`, `description`, `detalle`, `categoria`,
  `category`, `monto`, `importe`, `amount`, `valor`, `total`.
- Configuracion: `club_name`, `nombre_club`, `logo_url`, `logo`,
  `whatsapp_message_template`, `mensaje_whatsapp`, `monthly_fee`,
  `valor_cuota`, `primary_color`, `color_principal`, `dark_mode`,
  `modo_oscuro`.
- Premium: las hojas `Auditoria`, `Logs`, `Notificaciones`, `Recordatorios` y
  `Pagos` soportan los encabezados mostrados arriba y aliases equivalentes en
  espanol/ingles para las columnas principales.

### Calculador de cuota

La pantalla `/fee-calculator` toma de PostgreSQL el padrón, los estados
mensuales, los partidos, los costos, los gastos y los beneficios. Calcula la
cuota de cada jugador activo en tres pasos.

```text
base = máximo(0, base prevista + ajuste de costos base del mes anterior)
subtotal = máximo(0, base - devolución por asistencia + adicionales con ajustes)
cuota final = máximo(0, subtotal - gastos a favor - beneficios del mes)
```

El estado mensual es independiente de la baja en el padrón. Sin un estado
específico del mes, el calculador considera al jugador activo. Si estuvo
inactivo el mes anterior, vuelve sin ajustes, devoluciones ni gastos a favor
de ese período. Los beneficios del mes actual siguen aplicando.

Cada costo corresponde a un mes. Al repetir la estructura se crea o actualiza
el costo de cada mes elegido. El importe estimado por persona es
`monto × cantidad estimada / divisor`. La lista de jugadores asignados limita
quiénes pagan ese costo y conserva el divisor configurado. Los costos de tipo
`custom` se suman como adicionales.

El calculador acepta decimales como `1473.684211`. Los gastos personales se
descuentan a mes vencido. Por ejemplo, un gasto pagado en julio se descuenta
de la cuota de agosto.

Para ajustar la cuota de agosto se comparan las cantidades estimadas de julio
con las reales de julio.

- En cancha (`court`), cada partido como local suma una jornada.
- Para el director técnico (`coach`), cada partido con asistencia del DT suma
  tres horas.

Una corrección manual tiene prioridad sobre el cálculo automático. Un monto
real explícito de cero también es válido. La diferencia con lo estimado se
suma o resta en la cuota siguiente.

La diferencia se muestra como concepto calculado en la pantalla, por ejemplo
`Ajuste cancha real` o `Ajuste horas DT`. Si en julio se pronostico 1 cancha de
`240000 / 19` y realmente se jugaron 2 canchas locales, agosto recibe un ajuste
positivo de `240000 / 19`. Si se jugaron menos canchas u horas que las
pronosticadas, el concepto aparece negativo y descuenta de la cuota siguiente.

Si una estructura de costos se copia a otros meses y cambia el `id` interno de
la fila, la app igualmente intenta vincular correcciones manuales por tipo y
nombre del costo para `court` y `coach`. Esto evita que una correccion quede
atada al mes en que se creo originalmente el gasto.

La devolución por asistencia se calcula sobre la base del mes anterior con
sus ajustes de costos base. Los adicionales, las devoluciones previas, los
gastos personales y los beneficios quedan fuera de esa base. Cada jugador
cuenta una sola vez por partido, incluso si su nombre aparece repetido.

La política de devoluciones es editable desde la app. Los valores iniciales
son los siguientes.

| Desde  | Hasta | Devolucion |
| ------ | ----- | ---------- |
| 0%     | 0%    | 38%        |
| 0.01%  | 50%   | 23%        |
| 50.01% | 100%  | 0%         |

El panel de asistencia permite consultar partidos, rivales, presencias,
ausencias, porcentaje de asistencia y devolución aplicada.

#### Dónde modificar el calculador

| Responsabilidad                                       | Archivo o directorio                                                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Lectura y coordinación de períodos                    | [build-periods.ts](services/database/fee-calculator/build-periods.ts)                                                |
| Cálculo de un mes y resumen del plantel               | [build-calculator-data.ts](services/database/fee-calculator/build-calculator-data.ts)                                |
| Devolución, adicionales y cuota final de cada jugador | [player-calculation.ts](services/database/fee-calculator/player-calculation.ts)                                      |
| Distribución y descuentos por recaudación             | [fundraising.ts](lib/fundraising.ts) y [benefit-discounts.ts](services/database/fee-calculator/benefit-discounts.ts) |
| Validaciones, montos y plantillas                     | [lib/fee-calculator](lib/fee-calculator)                                                                             |
| Formularios y paneles                                 | [components/fee-calculator](components/fee-calculator)                                                               |
| Permisos, guardado y auditoría                        | [actions.ts](<app/(dashboard)/fee-calculator/actions.ts>)                                                            |

Para probar las reglas con datos en memoria, ejecutá
`node --test tests/fee-*.test.mjs tests/fundraising-*.test.mjs`.

El usuario con rol `coach` ve el botón `Registrar jugadores` en cada partido.
Abre el formulario interno de la aplicación, que registra la asistencia en
PostgreSQL.

Estados de cuota soportados:

- Cobradas: `pagada`, `pagado`, `cobrada`, `cobrado`, `paid`, `pago`.
- Morosas: `vencida`, `vencido`, `morosa`, `moroso`, `overdue`.
- El resto se considera pendiente. Si una cuota no esta pagada y su vencimiento
  ya paso, se considera morosa.

La app lee el padrón y el estado de cuotas de PostgreSQL. Las hojas mencionadas
en las secciones de formatos son solo parte del archivo histórico.

### Dashboard avanzado

La pantalla principal muestra:

- Cantidad de jugadores activos.
- Morosidad en porcentaje.
- Ingresos del mes.
- Ingresos del año para comparativa anual.
- Jugadores nuevos del mes.
- Jugadores dados de baja.

Los graficos interactivos permiten alternar entre ingresos y cuotas, comparar
años, revisar tendencia de morosidad y visualizar altas/bajas. Para calcular
altas y bajas se usan las columnas opcionales `fecha_alta` y `fecha_baja`; si no
existen, el sistema usa los estados `baja`, `dado de baja`, `inactivo` o
equivalentes como baja actual.

### Exportaciones

La pantalla `/reports` permite exportar:

- Jugadores
- Cuotas
- Ingresos
- Cash Flow

Formatos disponibles:

- Excel `.xlsx`
- CSV `.csv`
- PDF `.pdf`

Las descargas se generan desde `/api/exports`, una ruta protegida por la misma
autenticacion del sistema. La ruta consume datos desde `IDataService`;
los componentes no acceden a Google Sheets directamente.

Los datasets se preparan asi:

- `Jugadores`: listado completo con categoria, telefono, cuota, estado, alta,
  baja y observaciones.
- `Cuotas`: detalle de cuotas con jugador, periodo, monto, estado, vencimiento y
  fecha de pago.
- `Ingresos`: cuotas pagadas como ingresos cobrados.
- `Cash Flow`: movimientos financieros de ingresos y gastos.

### Cash Flow

La vista de caja proyecta ingresos a partir de las cuotas finales de jugadores
activos. Suma cada cuota redondeada a centavos. El estado de cobro de cada
jugador se consulta en el seguimiento de cuotas.

- Los escenarios real y borrador comparten las cuotas y los gastos operativos.
  Cada uno incluye solo sus propios movimientos manuales.
- La cancha se imputa al mes del partido y las horas del DT al siguiente.
  Los adelantos de jugadores se muestran por separado porque ya se descuentan
  de la cuota.
- El balance mensual es la diferencia entre ingresos y gastos. El saldo final
  arrastra el saldo inicial. La vista mensual incluye los últimos doce meses
  y el período seleccionado. La anual cubre de enero a diciembre del año elegido.
- Al modificar un costo con beneficios, se revierten sus asignaciones y se vuelve
  a aplicar como máximo la nueva parte correspondiente a cada jugador. Una
  recaudación con beneficios vigentes queda protegida contra edición y borrado.

[La lectura de caja](services/database/cash-flow/from-snapshot.ts) usa una
única lectura de PostgreSQL para todos los meses. [El cálculo de cada
escenario](services/database/cash-flow/scenario.ts) construye los saldos,
gráficos y desgloses en memoria. [Las escrituras](services/database/cash-flow/mutations.ts)
se ejecutan dentro de la transacción financiera de `ClubOperations`.

Para probar proyecciones, permisos y repartos en memoria, ejecutá
`node --test tests/cash-flow-projections.test.mjs tests/cash-flow-income.test.mjs tests/cash-fundraising-actions.test.mjs tests/fundraising-*.test.mjs`.

Tipos soportados:

- Ingresos: `ingreso`, `ingresos`, `income`, `entrada`, `cobro`, `cobranza`,
  `venta`.
- Gastos: `gasto`, `gastos`, `expense`, `expenses`, `egreso`, `egresos`,
  `salida`, `pago`, `compra`.

Si el tipo no esta informado, un monto negativo se toma como gasto y un monto
positivo como ingreso.

### Tabla de jugadores

La tabla principal muestra:

- Nombre
- Categoría
- Teléfono
- Cuota
- Estado
- Último pago
- Observaciones
- Acciones

El estado se calcula con las cuotas guardadas en PostgreSQL:

- `Pagó`: cuota actual pagada o ultima cuota pagada cuando no hay cuota del mes.
- `Debe`: al menos una cuota vencida.
- `Pendiente`: cuotas no pagadas sin vencimiento moroso.

### Ficha de jugador

Al hacer click en un jugador desde la tabla se abre `/players/[playerId]`.

La ficha muestra:

- Nombre, categoria, telefono y observaciones.
- Historial completo de cuotas cargadas.
- Todos los meses del año seleccionado.
- Estado mensual `Pagado` o `Impago`.
- Accion para alternar el estado de cada mes.
- Boton `Enviar recordatorio`.

### Recordatorios por WhatsApp

El boton `Enviar recordatorio` abre:

```text
https://wa.me/<telefono>?text=<mensaje>
```

El telefono se toma del jugador y se sanitiza dejando solo digitos. El mensaje
se genera con la plantilla configurada en `Configuración`.

Plantilla predeterminada:

```text
Buenas {nombre}, ¿cómo estás? Porfa acordate de pagar la cuota de {mes}.
El monto es {monto}.
Y completar el formulario! https://forms.gle/FFmGxDKRM4UNhM5h6
```

Variables disponibles:

- `{nombre}`: nombre del jugador.
- `{mes}`: mes actual.
- `{club}`: nombre del club.

La plantilla inicial puede definirse con `NEXT_PUBLIC_REMINDER_TEMPLATE`. Desde
la pantalla de Configuracion el administrador puede cambiarla y se guarda en la
fuente de datos activa.

### Panel de configuracion

La pantalla `/settings` permite modificar:

- Nombre del club.
- Logo mediante URL.
- Mensaje de WhatsApp.
- Valor de cuota.
- Color principal.
- Modo oscuro.

Estos valores se leen y guardan en PostgreSQL. El color principal y el modo
oscuro se aplican al layout protegido, y el mensaje de WhatsApp alimenta el botón
`Enviar recordatorio`.

## Arquitectura premium

### Capas

- UI: paginas App Router bajo `app/(dashboard)` y componentes en `components`.
- Dominio/tipos: `types/dashboard.ts`, `types/premium.ts`, `types/auth.ts`.
- Autenticacion y RBAC: `lib/auth/*` y `services/auth/*`.
- Datos: `services/IDataService.ts` y `DatabaseService` (PostgreSQL).
- Pagos: `services/payments/*`.
- Webhooks: `app/api/webhooks/*` y `lib/webhooks/signatures.ts`.
- API REST: `app/api/v1/*`.
- Automatizaciones: `app/api/cron/*`.

Los componentes no consumen Google Sheets, Stripe ni Mercado Pago directamente.
Todo pasa por servicios, contratos y route handlers.

### Auditoria y logs

El panel `/audit` muestra:

- historial de cambios;
- eventos de login/logout;
- cambios de configuracion;
- cambios de estado de cuotas;
- checkouts creados;
- webhooks recibidos;
- logs operativos.

Las acciones criticas registran auditoria con `recordAuditEvent`. Si la hoja de
auditoria no esta disponible, la operacion principal no se bloquea.

### Notificaciones y recordatorios automaticos

El panel `/notifications` muestra avisos internos y la cola de recordatorios. La
campana superior muestra el historial filtrado del usuario logueado y permite
habilitar push notifications desde cualquier seccion.

#### Organización de los avisos

- Los módulos `lib/*-notifications.ts` coordinan cada envío. Las reglas de cuotas,
  MVP, partidos, carga de jugadores y cumpleaños están en `lib/notifications/`.
  La ruta de cuotas vencidas valida la autorización y delega en `fees/send-pending.ts`.
- `subscriptions.ts` agrupa dispositivos activos por cuenta o jugador durante una
  ejecución. Los avisos de votación usan la cuenta para evitar avisar a otra
  persona que comparte la ficha. Las cuotas usan el jugador.
- `deliver-push.ts` intenta cada dispositivo una vez por aviso. Sólo descarta
  suscripciones con respuesta 404 o 410 y verifica a qué cuenta pertenecen.
  `record-delivery.ts` registra los resultados deportivos y de cumpleaños.
  `account-inbox.ts` guarda primero los avisos manuales y de MVP anual.
- Si falla la consulta del historial, se detienen los envíos que dependen de él
  y se registra `notification.history_failed`. Al recuperar la conexión se puede
  repetir la ejecución. Los recordatorios automáticos de deuda respetan 72 horas
  desde el último envío exitoso del período.
- En `components/notifications/`, `use-notification-inbox.ts` maneja la lectura
  del historial y `use-device-push.ts` maneja la suscripción del navegador.
  Los filtros e indicadores del panel administrativo se calculan en `audit/`
  dentro de `lib/notifications/`.

Para probar con datos simulados, ejecutá
`node --test tests/notification-reminders.test.mjs tests/manual-notifications.test.mjs`.

#### Programación

Los cron jobs se configuran en `vercel.json`:

```json
[
  {
    "path": "/api/cron/player-fee-reminders",
    "schedule": "0 21 3,7,11,15,19,23,27,31 * *"
  },
  {
    "path": "/api/cron/player-fee-defined",
    "schedule": "0 21 1 * *"
  },
  {
    "path": "/api/cron/player-of-match-reminders",
    "schedule": "0 1 * * *"
  },
  {
    "path": "/api/cron/upcoming-match-reminders",
    "schedule": "0 22 * * *"
  },
  {
    "path": "/api/cron/birthday-reminders",
    "schedule": "0 12 * * *"
  }
]
```

La ruta valida `Authorization: Bearer <CRON_SECRET>`. En Vercel, los cron jobs
solo corren en produccion y la autenticacion debe configurarse con
`CRON_SECRET`.

El cron no envia WhatsApp directamente. Genera recordatorios auditables en cola,
preparados para conectar luego WhatsApp Business API, Twilio, Zenvia, QStash,
Inngest u otro worker.

El dashboard de administrador incluye el boton `Abrir WhatsApp y correr bot`.
Ese boton intenta abrir el launcher local de WhatsApp y toma solamente el periodo
visible en Home, busca jugadores impagos de ese mes y arma el mensaje con la
plantilla vigente de Configuracion.

Hay dos modos:

- Bot local gratis: si `WHATSAPP_BOT_WEBHOOK_URL` esta vacio, el boton deja los
  mensajes en cola en la hoja `Recordatorios`. El bot local de tu Mac consulta
  `/api/bot/whatsapp-reminders/jobs`, manda por WhatsApp Web y marca cada
  recordatorio como `sent` o `failed`.
- Bot externo/VM: si `WHATSAPP_BOT_WEBHOOK_URL` esta definido, la app envia el
  lote a ese webhook. Si `WHATSAPP_BOT_WEBHOOK_SECRET` esta definido, la app
  envia `Authorization: Bearer <WHATSAPP_BOT_WEBHOOK_SECRET>` al webhook.

El bot local vive en `bot/whatsapp` y usa una sesion persistente de WhatsApp Web
en `.wwebjs_auth`. La primera vez muestra QR. Luego manda desde ese mismo
WhatsApp mientras la Mac este prendida, conectada a internet y sin entrar en
reposo.

Configuracion del bot local:

```bash
cd bot/whatsapp
cp .env.example .env
npm install
npm start
```

Tambien se puede correr desde la raiz del repo con:

```bash
npm run bot:whatsapp
```

En Windows, el administrador puede usar el boton `Instalar bot Windows` desde el
dashboard. Descarga un instalador `.cmd` que prepara Node.js, Chrome, el bot
local, el `.env` y el protocolo `lng-whatsapp-bot://start` en esa computadora.
Despues de esa instalacion inicial, en esa PC alcanza con tocar
`Abrir WhatsApp y correr bot`.

Variables de `bot/whatsapp/.env`:

```bash
CLUB_APP_URL="https://club-cuotas-admin.vercel.app"
WHATSAPP_BOT_RUNNER_SECRET="mismo_valor_que_en_vercel"
WHATSAPP_BOT_POLL_INTERVAL_MS=10000
WHATSAPP_BOT_BATCH_LIMIT=5
WHATSAPP_BOT_SEND_DELAY_MS=90000
WHATSAPP_BOT_READY_TIMEOUT_MS=3600000
WHATSAPP_BOT_SEND_READY_TIMEOUT_MS=3600000
WHATSAPP_BOT_STARTUP_STABLE_DELAY_MS=15000
WHATSAPP_BOT_PROTOCOL_TIMEOUT_MS=3600000
WHATSAPP_BOT_DEFAULT_COUNTRY_CODE=549
WHATSAPP_BOT_DRY_RUN=false
WHATSAPP_BOT_HEADLESS=false
WHATSAPP_BOT_BROWSER_PATH=""
WHATSAPP_SESSION_PATH="./.wwebjs_auth"
```

En Vercel tambien debe existir `WHATSAPP_BOT_RUNNER_SECRET` con el mismo valor.
La ruta del bot local valida `Authorization: Bearer <WHATSAPP_BOT_RUNNER_SECRET>`.

En macOS se puede iniciar sin escribir comandos abriendo
`bot/whatsapp/Iniciar Bot WhatsApp.app`. Ese lanzador abre Google Chrome con
WhatsApp Web visible y deja 1 minuto entre chat y chat.

Payload enviado al bot:

```json
{
  "source": "club-cuotas-admin",
  "period": "2026-08",
  "periodLabel": "agosto de 2026",
  "currentOnly": true,
  "messages": [
    {
      "playerId": "ivo-unzaga",
      "playerName": "Ivo Unzaga",
      "rawPhone": "1159556277",
      "phone": "1159556277",
      "fee": "$ 64.132",
      "amount": 64132,
      "paymentStatus": "pending",
      "message": "Buenas Ivo Unzaga..."
    }
  ]
}
```

Vercel interpreta los cron en UTC. El cron `/api/cron/player-fee-defined` corre
el primer dia de cada mes a las 20:00 UTC (17:00 de Argentina). Envia a los
jugadores activos la notificacion `Nueva cuota definida` solo si la cuota del
mes esta definida y usa
`reference_id` por jugador/mes para no reenviar por cambios posteriores del
calculador.

El cron `/api/cron/player-fee-reminders` empieza dos dias despues, el dia 3, y
repite cada tres dias (3, 6, 9, 12, etc.) a las 21:00 UTC (18:00 de Argentina). Envia el push
`Cuota vencida` solo a jugadores impagos y usa notificaciones entregadas para
evitar duplicados dentro de ese intervalo. El envio
manual desde el dashboard sigue disponible para pruebas administrativas.

El cron `/api/cron/player-of-match-reminders` corre una vez por dia a las 01:00
UTC (22:00 de Argentina). La votacion MVP se abre automaticamente cuando el
partido tiene al menos dos jugadores cargados, sin depender de que la liga
publique el resultado. Al registrar jugadores desde la app, el envío inicial se
intenta inmediatamente. El cron queda como
respaldo y tambien envia el recordatorio `Aún no votaste al MVP` a mitad de la
ventana de cuatro días (solo a quienes aún no votaron), además de un aviso final
dos horas antes del cierre. Usa
`reference_id` en `Notificaciones` para mandar una sola notificacion por
usuario, partido y etapa.

El cron `/api/cron/match-registration-reminders` corre todos los dias a las
13:00 UTC (10:00 de Argentina). Busca el ultimo partido jugado del club y, si
todavia no tiene jugadores cargados, avisa al DT con el push `Cargar jugadores`.
Usa `reference_id` por DT/partido/dia para no repetir dentro del mismo dia.

El cron `/api/cron/upcoming-match-reminders` corre diariamente a las 22:00 UTC
(19:00 de Argentina). Dos días antes de cada partido de liga o copa del fixture,
excluye amistosos y lo anuncia a los jugadores y DT con push habilitado. Usa
`reference_id` en `Notificaciones` para no repetir el aviso por usuario/partido.

El cron `/api/cron/birthday-reminders` corre todos los dias a las 12:00 UTC
(09:00 de Argentina). Busca cumpleaños en `CuentasUsuario` y en el ABM
`Jugadores`, envia un saludo personal a quien cumple años y un aviso al resto de
los usuarios con suscripcion push activa. Usa `reference_id` por fecha, persona
cumpleañera y destinatario para no repetir el aviso durante el mismo dia.

Para probar el aviso con un solo jugador, un admin o integracion con
`CRON_SECRET` puede ejecutar:

```bash
curl -X POST "https://TU_URL_DE_VERCEL/api/cron/upcoming-match-reminders" \
  -H "Authorization: Bearer TU_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"playerId":"gonzalo-ladona","ignoreAlreadyNotified":true}'
```

Ese envio toma el siguiente partido pendiente, aunque no caiga manana o pasado
manana, y queda registrado en `Notificaciones` para el jugador indicado.

Para probar cumpleaños en una fecha puntual:

```bash
curl -X POST "https://TU_URL_DE_VERCEL/api/cron/birthday-reminders" \
  -H "Authorization: Bearer TU_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-08-24","ignoreAlreadyNotified":true}'
```

### Push notifications

La app soporta Web Push. El usuario abre la campana superior, habilita
notificaciones en su dispositivo y la suscripcion queda guardada en
`PushSubscriptions`. El historial visible en la campana se lee desde
`Notificaciones` y se filtra por `target_user_id`, `target_player_id` o rol.

Variables requeridas:

```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY="clave-publica"
VAPID_PRIVATE_KEY="clave-privada"
VAPID_SUBJECT="mailto:lanuevaguardia12@gmail.com"
```

Generar claves VAPID:

```bash
npx web-push generate-vapid-keys
```

Rutas principales:

- `GET /api/push/subscriptions`: estado de configuracion push.
- `POST /api/push/subscriptions`: guarda la suscripcion del dispositivo logueado.
- `DELETE /api/push/subscriptions`: desactiva una suscripcion.
- `POST /api/push/test`: envia una prueba al usuario logueado.
- `GET /api/notifications`: historial de la campana del usuario logueado.
- `PATCH /api/notifications`: marca una notificacion visible como leida.
- `GET /api/cron/player-fee-defined`: envia push de cuota definida el primer dia del mes a las 17:00 de Argentina.
- `GET /api/cron/player-fee-reminders`: envia push de cuota vencida desde el dia 3, cada 3 dias, a las 18:00 de Argentina.
- `GET /api/cron/player-of-match-reminders`: envia push de apertura, mitad o
  cierre de votacion MVP.
- `POST /api/cron/player-of-match-reminders`: prueba manual de push MVP para un
  `playerId` o `userId`.
- `GET /api/cron/match-registration-reminders`: envia push diario al DT si falta
  cargar jugadores del ultimo partido jugado.
- `GET /api/cron/upcoming-match-reminders`: avisa dos dias antes de los partidos de liga o copa.
- `GET /api/cron/birthday-reminders`: envia saludos y avisos de cumpleaños del dia.
- `POST /api/cron/birthday-reminders`: prueba manual de cumpleaños para fecha,
  `playerId` o `userId`.

Limitaciones:

- En iPhone requiere instalar la PWA en pantalla de inicio.
- En Android y escritorio funciona desde navegadores compatibles.
- El usuario debe aceptar permisos del navegador.
- Requiere HTTPS; Vercel lo provee en produccion.

### Avisos automáticos de MVP

Al registrar jugadores desde la aplicación, el aviso de MVP se procesa desde el
servidor. El cron queda como respaldo y también envía avisos de mitad de votación
y cierre. Busca partidos con al menos dos jugadores cargados para enviar:

`Ya podés votar al MVP del partido vs Rival. Hacé clic y votá.`

Para probar sin esperar al cron diario:

```bash
curl -X POST "https://TU_URL_DE_VERCEL/api/cron/player-of-match-reminders" \
  -H "Authorization: Bearer TU_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"playerId":"id-del-jugador","stage":"opening","ignoreAlreadyNotified":true}'
```

La respuesta incluye `users`, `matches`, `sent`, `failed`,
`skippedNoPendingMatches`, `skippedAlreadyNotified` y `userDataFailed` para
diagnosticar si faltan suscripciones push, partidos abiertos, permisos o datos.

### Pagos

El panel `/payments` permite crear links de pago para:

- Mercado Pago Checkout Pro.
- Stripe Checkout.

Los adapters estan en:

- `services/payments/MercadoPagoGateway.ts`
- `services/payments/StripeGateway.ts`

Ambos usan variables de entorno y `fetch`. No hay credenciales hardcodeadas.

Webhooks:

- `POST /api/webhooks/mercado-pago`
- `POST /api/webhooks/stripe`

Stripe valida `Stripe-Signature` contra el cuerpo raw y `STRIPE_WEBHOOK_SECRET`.
Mercado Pago valida `x-signature`, `x-request-id`, `data.id` y
`MERCADO_PAGO_WEBHOOK_SECRET`. Luego registra el evento en `Pagos` y en
`Auditoria`.

### API REST

Las rutas REST estan bajo `/api/v1` y aceptan:

- sesion web existente; o
- `Authorization: Bearer <API_SECRET>` para integraciones servidor a servidor.

Endpoints:

- `GET /api/v1/dashboard`
- `GET /api/v1/cash-flow`
- `GET /api/v1/players`
- `GET /api/v1/players/{playerId}`
- `GET /api/v1/audit`
- `POST /api/v1/payments/checkout`
- `POST /api/v1/reminders`

Los endpoints mutables validan permisos RBAC y registran auditoria.

### Ascensos, descensos y fases de definicion

Reglas confirmadas para Primera (A, B y C):

- Primera B y C: 1.º y 2.º tienen ascenso directo; 3.º y 4.º juegan promocion.
- Primera A y B: los ultimos dos tienen descenso directo; los dos anteriores
  (3.º y 4.º contando desde abajo) juegan promocion contra la categoria inferior.
- Las plazas de playoffs de Primera A quedan pendientes de definicion. No marcar
  campeon, ascensos o plazas de playoffs en esa zona sin confirmar el reglamento.
- Las mismas zonas y leyendas se usan en la tabla de la app y en las placas.

Apertura y Clausura pueden generar fases nuevas dentro del mismo torneo. Hay que
leer tambien sus categorias de promocion y playoffs de Primera, sin limitarse
a las tablas regulares A/B/C. Por ejemplo, Clausura 2026 (`329`) publica
`Primera Promocion A - B` (`4360`) y `Primera Promocion B - C` (`4361`).
Los cruces, horarios y resultados se leen de la liga; no se generan enfrentamientos
suponiendo emparejamientos a partir de las posiciones. La tabla principal sigue
siendo la liga regular del club y las definiciones se incorporan al proximo/ultimo
partido, las estadisticas y el fixture de su fase. Las tablas de una promocion
no repiten marcas de ascenso o descenso de la fase regular.

#### Módulos del fixture

- `lib/league-fixture.ts` expone la API del servidor. Dentro de `lib/league`, `snapshot-cache.ts` controla la vigencia de cada copia y `load-snapshot.ts` actualiza las competencias. El resumen y los partidos del año usan la misma copia.
- `components/fixture` contiene las pestañas y los controles. `lib/fixture` resuelve navegación, posiciones, rachas y rankings sin consultar la liga.
- `lib/fixture-plates` agrupa los generadores de resultado, próximo partido, convocatoria, posiciones y rankings. Los botones importan cada generador al usarlo. Comparten el lienzo PNG, la tipografía, los escudos y el envío o descarga.
- Si una competencia falla, se conserva la última copia disponible. Si falla la consulta del detalle de un partido, se mantienen los datos de la fecha. Los eventos `league.competition_failed` y `league.details_failed` permiten investigar estos casos sin guardar el HTML recibido.

### Recaudaciones y beneficios

En Cash Flow, un ingreso real puede cargarse como **Recaudación** y repartirse
entre jugadores seleccionados. El reparto conserva los centavos y queda guardado
junto con el ingreso. La ficha y Mi cuota muestran el saldo y sus movimientos.

En el calculador, **Agregar descuento beneficio** permite elegir una recaudación
y el porcentaje de la asignación original de cada participante. La vista previa
muestra el descuento en pesos y el saldo restante; se limita al saldo disponible
y a la cuota del jugador. Se puede aplicar a la cuota general o a un gasto
adicional concreto (por ejemplo, camisetas), sin superar el importe de ese gasto
asignado al jugador. El selector permite usar todas las recaudaciones con saldo
o una sola, y todos los jugadores con saldo o una selección manual. No se repite
el mismo beneficio de una recaudación para el mismo jugador, gasto y mes.
En **Costos y beneficios**, cada gasto muestra sus descuentos y permite editar
el costo o eliminar un beneficio, devolviendo su importe al saldo del jugador.
Si el costo baja o cambia de jugadores, los descuentos se limitan al nuevo cargo
y la diferencia vuelve al saldo. Si el costo sube, el descuento conserva su
importe; se puede eliminar y volver a aplicar con otro porcentaje. Borrar el
costo reintegra todos sus beneficios. Cambiarlo de mes o convertirlo en un costo
de base también reintegra los beneficios asociados. El costo y los reintegros
se guardan juntos, conservando el historial de la cuenta corriente.
Los ingresos de recaudación que ya tuvieron movimientos siguen protegidos
contra cambios y eliminación.

Administradores y tesoreros pueden ver las cuentas del plantel. Cada jugador
solo ve la propia en Mi cuota; profesores e hinchas no tienen acceso. Las páginas
financieras y fichas validan los permisos en el servidor antes de cargar datos.

Los costos **Adicional variable** y los beneficios afectan la cuota final, pero
quedan fuera de la base utilizada para calcular devoluciones por asistencia.
Los costos de cancha y DT conservan su tratamiento de base y ajustes reales.

La app agrega las columnas de reparto en `CashFlow` y crea automáticamente
`RecaudacionBeneficios` al aplicar el primer descuento. No requiere cargar una
planilla nueva ni modificar variables de entorno. Las aplicaciones se guardan
como movimientos y su lectura evita duplicados y saldos negativos.

### Cache

La tabla, los resultados y las estadisticas de la liga comparten una copia
persistente con tres ventanas de actualizacion, en horario de Argentina:

- Lunes a las 11:00 y a las 17:00 (`14:00` y `20:00` UTC).
- Miercoles a las 11:00 (`14:00` UTC).

`GET /api/cron/league-fixture` precarga la copia de cada ventana y requiere
`Authorization: Bearer <CRON_SECRET>`. Si el cron se retrasa o todavia esta
trabajando, las visitas siguen usando la ultima copia disponible. Solo la carga
inicial de un entorno sin ninguna copia guardada (o despues de perder la cache)
puede llenarla desde una visita. Las visitas posteriores no consultan al sitio
de la liga. Si una actualizacion falla, se registra ese
fallo para no reintentar al navegar y se busca una copia exitosa en las seis
ventanas anteriores. Los requests externos tienen un timeout de 12 segundos y
un maximo de seis solicitudes simultaneas.

Las competencias se actualizan de forma independiente: un fallo en otra division
no descarta Clausura B ni los partidos de Copa. Si una competencia falla o devuelve
una respuesta vacia, se conserva su copia anterior cuando existe. La app avisa
cuando falta informacion en vez de presentar estadisticas parciales como completas.
El inicio muestra la tabla de la liga mas reciente en la que participa el club;
el ultimo resultado y el proximo partido se ordenan por fecha entre todas las
competencias del año. El filtro `Todas` suma Apertura, Clausura y Copa.

Los perfiles personales se guardan por usuario y se renuevan al cambiar datos de
cuenta o jugadores, registrarse cambios deportivos, actualizarse la copia de la
liga o comenzar un nuevo mes. La cuota y el historial comparten un unico calculo
por temporada para todo el plantel. Las fichas terminadas se reutilizan entre
visitas y usuarios, sin guardar las fotos en el snapshot financiero. Las
ediciones de jugadores, costos y pagos invalidan solamente sus dependencias.
Los webhooks de pagos y de registro de partidos tambien invalidan las cuotas
afectadas. Se conserva la actualizacion manual de `Mi cuota`; las ediciones
externas directas en Sheets necesitan este refresco o el webhook correspondiente.

La configuracion, los equipos y los ajustes del fixture se conservan hasta una
edicion desde la app. Las notificaciones y suscripciones push usan una cache de
30 segundos y se invalidan al escribirse. Registrar auditoria o leer avisos ya no
invalida cuotas ni perfiles.

El runtime consulta PostgreSQL; las variables de caché de Google Sheets ya no
intervienen en las cargas de la aplicación.

Las pruebas de cache y consistencia se ejecutan con `npm test`. Usan datos y
servicios simulados; no leen ni escriben planillas reales.

### Migración histórica a PostgreSQL

El runtime ya usa PostgreSQL exclusivamente. Mantener configuradas estas fuentes
como `postgresql` en local y Vercel:

- `DIRECTORY_DATA_SOURCE`
- `FINANCE_DATA_SOURCE`
- `MATCHES_DATA_SOURCE`
- `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL` y `SUPABASE_SECRET_KEY`

Para importar una planilla histórica, usar temporalmente las credenciales de
`.env.migration.example` en el entorno local. Los comandos trabajan sobre un lote
archivado y cotejado; los importadores de directorio, finanzas y partidos no
sobrescriben tablas ya ocupadas.

```bash
npm run db:check
npm run db:migrate
npm run db:archive-sheets
npm run db:import-directory -- <UUID-del-lote>
npm run db:import-finance -- <UUID-del-lote>
npm run db:import-matches -- <UUID-del-lote>
npm run db:import-operational -- <UUID-del-lote>
```

El importador operativo conserva configuración, auditoría, logs, notificaciones,
recordatorios, suscripciones push, ajustes de fixture, votos de MVP y asignaciones
de equipamiento. Los importadores comparan el destino con el lote archivado antes
de confirmar. Si una tabla ya fue migrada, no volver a importarla sobre esa tabla;
primero cotejar el lote y conciliar cualquier cambio nuevo.

El formulario de partidos y el de pagos ya usan rutas internas de la app. Los
archivos históricos de comprobantes que estén en Drive mantienen sus referencias;
quitar Sheets no elimina esos archivos ni la opción de Google OAuth.

La importación y cotejo ya se completaron. Se retiraron de los archivos de entorno
locales todas las variables `GOOGLE_SHEETS_*` y `GOOGLE_FORMS_*`; en Vercel se
pueden borrar esas mismas variables si aún existen.
`GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` son de Google OAuth y se conservan si
se usa ese inicio de sesión. `googleapis` queda como herramienta local de archivo
histórico y está fuera del bundle de producción.

## Produccion, rendimiento y SEO

### Optimizacion

El proyecto incluye configuracion productiva en `next.config.ts`:

- `reactStrictMode` activo.
- `poweredByHeader` desactivado.
- Compresion habilitada.
- Source maps de produccion desactivados.
- Headers de seguridad basicos.
- Cache largo para iconos y favicons.

### SEO tecnico

Archivos principales:

- `app/layout.tsx`: metadata global, Open Graph, Twitter Card, iconos y viewport.
- `app/robots.ts`: reglas de indexacion.
- `app/sitemap.ts`: sitemap tecnico.

Por defecto `NEXT_PUBLIC_SITE_INDEXABLE=false`, porque la aplicacion es un panel
administrativo protegido. En ese modo `robots.txt` bloquea indexacion. Para
permitir indexacion, configurar:

```bash
NEXT_PUBLIC_SITE_INDEXABLE=true
```

### PWA

Archivos principales:

- `app/manifest.ts`: genera `/manifest.webmanifest`.
- `public/sw.js`: service worker.
- `components/providers/service-worker-provider.tsx`: registro del service worker.
- `public/favicon.svg`
- `public/icons/*`

El service worker cachea solo assets estaticos, iconos, manifest y chunks de
Next. No cachea HTML navegable ni rutas `/api`, para evitar problemas con
sesiones, datos privados o autenticacion.

Para desactivar la PWA sin cambiar codigo:

```bash
NEXT_PUBLIC_PWA_ENABLED=false
```

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run audit:prod
npm run ci
npm run format
npm run format:check
```

## shadcn/ui

El proyecto incluye `components.json` configurado para:

- componentes en `components/ui`
- utilidades en `lib/utils`
- estilos globales en `app/globals.css`
- iconos con `lucide`

Para agregar componentes:

```bash
npx shadcn@latest add input dropdown-menu
```

## GitHub

El proyecto incluye:

- `.github/workflows/ci.yml`
- `.github/workflows/vercel.yml`
- `.github/pull_request_template.md`
- `.github/dependabot.yml`

Flujo sugerido:

```bash
git init
git add .
git commit -m "Initial project base"
git branch -M main
git remote add origin git@github.com:OWNER/REPOSITORY.git
git push -u origin main
```

La accion de CI corre automaticamente en push a `main` y en pull requests.

### Workflows

`CI` valida:

- instalacion reproducible con `npm ci`
- formato
- lint
- typecheck
- auditoria de dependencias productivas
- build

`Vercel Deploy` ejecuta:

- preview deploy en pull requests.
- production deploy en push a `main`.

Secrets requeridos en GitHub:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

Variables requeridas en Vercel:

- `AUTH_SECRET`, `AUTH_USERS_JSON` o `ADMIN_*`.
- `API_SECRET`.
- `CRON_SECRET`.
- `WHATSAPP_BOT_RUNNER_SECRET` si se usa el bot local de WhatsApp.
- `WHATSAPP_BOT_WEBHOOK_URL` y `WHATSAPP_BOT_WEBHOOK_SECRET` si se conecta un
  bot externo de WhatsApp.
- `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` y las tres
  fuentes PostgreSQL deben configurarse en Vercel.
- `MERCADO_PAGO_*` si se usa Mercado Pago.
- `STRIPE_*` si se usa Stripe.

## Vercel

El proyecto incluye `vercel.json`, usa autodeteccion de Next.js y despliega en
la region `gru1`.

Pasos:

1. Subir el repositorio a GitHub.
2. Importarlo en Vercel.
3. Configurar las variables de entorno desde `.env.production.example`.
4. Obtener `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` y `VERCEL_TOKEN`.
5. Cargar esos valores como secrets en GitHub.
6. Hacer push a `main` para disparar deploy de produccion.

Comandos configurados:

```text
Install: npm ci
Build: npm run build
Dev: npm run dev
```

Crons configurados:

```text
Path: /api/cron/player-fee-reminders
Schedule: 0 21 3,7,11,15,19,23,27,31 * *

Path: /api/cron/player-fee-defined
Schedule: 0 21 1 * *

Path: /api/cron/player-of-match-reminders
Schedule: 0 1 * * *

Path: /api/cron/upcoming-match-reminders
Schedule: 0 22 * * *

Path: /api/cron/birthday-reminders
Schedule: 0 12 * * *
```

## Calidad

Antes de abrir un pull request:

```bash
npm run ci
```

## Referencias tecnicas

- Stripe Checkout Sessions: https://docs.stripe.com/api/checkout/sessions/create
- Stripe Webhooks y firma raw body: https://docs.stripe.com/webhooks
- Mercado Pago Checkout Pro Preferences:
  https://www.mercadopago.com.ar/developers/es/reference/online-payments/checkout-pro/preferences/create-preference/post
- Mercado Pago Webhooks:
  https://www.mercadopago.com.br/developers/en/docs/your-integrations/notifications/webhooks
- Vercel Cron Jobs: https://examples.vercel.com/docs/cron-jobs/quickstart

## Checklist de produccion

- Variables reales cargadas en Vercel.
- `AUTH_SECRET` generado con valor fuerte y unico.
- Service Account compartido con la planilla.
- `NEXT_PUBLIC_APP_URL` apuntando al dominio productivo.
- `NEXT_PUBLIC_SITE_INDEXABLE=false` si el panel debe permanecer privado.
- Secrets de Vercel cargados en GitHub.
- `npm run ci` pasando localmente.
- Primer deploy revisado en Vercel.
- Login validado con credenciales de produccion.
- Exportaciones validadas con datos reales.
- Roles probados: administrador, tesorero y profesor.
- Hojas premium creadas o permisos de escritura confirmados.
- `API_SECRET` probado contra `/api/v1/dashboard`.
- `CRON_SECRET` cargado y cron visible en Vercel.
- Webhook de Mercado Pago apuntando a `/api/webhooks/mercado-pago`.
- Webhook de Stripe apuntando a `/api/webhooks/stripe`.
- Pago de prueba validado en `/payments`.

### Directorio y cuentas en Supabase

Las tablas privadas `club_directory.players`, `teams` y `accounts` conservan los
registros canónicos de la app. Las identidades, usuarios (únicos sin distinguir
mayúsculas), estados y roles tienen restricciones e índices PostgreSQL. Los campos
históricos adicionales se conservan en JSONB, incluidos fotos, fechas y hashes.
El esquema no está expuesto a `anon` ni `authenticated`; las operaciones pasan por
el servidor y los permisos existentes de la aplicación.

Después de `npm run db:migrate`, importar un lote confirmado:

```bash
npm run db:import-directory -- <UUID-del-lote>
```

La importación es transaccional, coteja todos los campos y registra el lote. Una
repetición del mismo lote no sobrescribe cambios. Se rechaza importar otro lote
sobre tablas ocupadas. No se crean contraseñas nuevas ni se migran usuarios a
Supabase Auth: se conserva la autenticación existente y los usuarios configurados
en el entorno siguen funcionando. Las cuentas exclusivas del entorno permanecen
en Vercel; no están incluidas en la cantidad importada desde Sheets.

Etapa completada. El runtime utiliza PostgreSQL para directorio, pagos,
asistencias y estadísticas; no volver a habilitar el proveedor histórico.

Pruebas de restricciones y privacidad contra la base configurada (los registros de
prueba se revierten):

```bash
RUN_DATABASE_TESTS=1 node --test tests/database-migration.test.mjs tests/directory-database.test.mjs
```

### Registro histórico: finanzas en Supabase

La etapa financiera usa `FINANCE_DATA_SOURCE=postgresql` y
`DIRECTORY_DATA_SOURCE=postgresql`. Las tablas privadas
`club_finance` contienen costos, ajustes reales, estados mensuales, movimientos de
cashflow, beneficios, cuotas pagadas, pagos de proveedores y política de devolución.
Los importes, tipos, periodos e identidades tienen columnas e índices PostgreSQL;
los demás campos canónicos se conservan en JSONB.

```bash
npm run db:migrate
npm run db:import-finance -- <UUID-del-lote>
npm run db:verify-finance -- <UUID-del-lote>
RUN_DATABASE_TESTS=1 node --test tests/finance-postgres.test.mjs
```

La importación registra y coteja cada entidad en una sola transacción. Las
respuestas originales del formulario y los gastos históricos se conservan en
`historic_sources`; los pagos del formulario se consolidan por jugador y mes en
`fees`, conservando las fechas originales y el estado pagado. Los comprobantes
históricos mantienen sus referencias en Drive. Los pagos de proveedores aprobados
se guardan junto con el estado de la cuota en una misma transacción y los reintentos
conservan una sola operación por proveedor e identificador externo.

Las operaciones financieras se serializan mediante un bloqueo transaccional para
que la validación de saldo y su consumo sean indivisibles. Editar/eliminar un costo
y reintegrar sus beneficios ocurre en un mismo commit. El libro de beneficios solo
admite eventos nuevos; PostgreSQL rechaza modificar o eliminar eventos anteriores.
La invalidación de caché ocurre después del commit, nunca con datos parciales.

El motor de cálculo compartido conserva la cuota base fija separada de costos
variables y beneficios. El cotejo compara todos los meses del lote, incluyendo
base actual/anterior, ajustes, adicionales, devolución, beneficio y total final.
La pantalla de pago acumula deuda y permite pagar varios meses; los pagos parciales
y la lectura de PDF siguen pendientes.

Etapa completada. Pagos y formularios se registran dentro de la aplicación, y
partidos y asistencias provienen de PostgreSQL.

### Registro histórico: partidos y asistencias en Supabase

`MATCHES_DATA_SOURCE=postgresql` activa los partidos registrados, la asistencia del
DT y de jugadores y los resúmenes de temporada en el esquema privado `club_matches`.
La migración está completada y el runtime utiliza exclusivamente PostgreSQL. Se
usa el mismo bloqueo de las operaciones financieras al cambiar un partido: el
calculador no puede observar un partido con su asistencia parcialmente guardada.

```bash
npm run db:migrate
npm run db:import-matches -- <UUID-del-lote>
npm run db:verify-finance -- <UUID-del-lote> --matches
RUN_DATABASE_TESTS=1 node --test tests/matches-postgres.test.mjs
```

La importación usa `Partidos jugados formulario` de la planilla de partidos y
`AsistenciasJugadores` de la planilla de la app. Conserva fecha, competencia, rival,
condición, primera carga, participantes y asistencia del DT. Las presencias tienen
filas independientes, con vínculo al jugador cuando la identificación es inequívoca.
Los nombres históricos fuera del plantel se conservan sin inventar jugadores.
El orden original de partidos del mismo día se conserva para mantener las rachas.

La fuente contiene versiones repetidas de los resúmenes. Todas se guardan en
`snapshot_history`; el resumen vigente es el más reciente por jugador/temporada.
Las estadísticas de la app siguen calculándose a partir de los partidos, usando
las mismas reglas anteriores. Las otras hojas derivadas quedan conservadas en el
archivo completo del lote y no se toman como una segunda fuente de asistencia.

El registro interno está en `/match-attendance`. Administrador y DT pueden registrar
o editar fecha, rival, competencia, condición, asistencia del DT y jugadores elegidos.
El permiso `matches:manage` no habilita a jugadores, fans ni tesoreros a editar
asistencias. La pantalla solo envía al cliente nombres, identificadores y estado
del plantel, sin documentos, teléfonos ni correos. Los botones de registrar jugadores
del fixture y del inicio usan esta pantalla cuando el origen está activado.
Los nombres históricos no vinculados se conservan al editar un partido.

La activación local no publica nada en Vercel. Antes del cambio productivo hay que
capturar y reconciliar respuestas nuevas del formulario desde el lote y cerrar el
formulario anterior para evitar nuevas cargas en Sheets. Fixture oficial, ajustes
del fixture y votos MVP mantienen sus proveedores actuales durante esta etapa.

### Pago de varias cuotas con comprobante

`/pagar-cuota` identifica al jugador desde su sesión y los identificadores estables
de su cuenta; el nombre de pantalla nunca elige al titular de la deuda. Suma cuotas
pendientes de todos los años disponibles hasta el mes actual, con devoluciones y
beneficios incluidos en cada cuota. No incorpora meses futuros, cuotas pagadas ni
importes todavía sin definir; estos últimos se muestran por separado.

Desde Inicio y Mi cuota, Registrar pago abre esta pantalla interna. El jugador
selecciona uno o varios meses, ve el total, puede copiar el alias del club y adjunta
hasta dos comprobantes PDF/JPG/PNG/WebP de hasta 4 MB en total. Si el primero
cubre solo una parte, puede agregar el segundo conservando su selección. Los importes se recalculan en el servidor
al confirmar y se rechaza una selección si cambió desde que se mostró en pantalla.
No se recibe del navegador ningún identificador de jugador.

Cada comprobante se guarda en el bucket privado `club-payment-receipts`, y la operación
en `club_finance.payment_receipts` / `payment_receipt_items`. La operación completa
marca todas las cuotas elegidas como pagadas y conserva sus importes en el mismo
commit, sin modificar costos, cuota base ni beneficios. El identificador de solicitud
hace seguros los reintentos; un fallo revierte todos los cambios de cuotas. Se
eliminan los archivos temporales no vinculados cuando se confirma que no hubo commit.
Ante un resultado de commit incierto se verifica el registro antes de borrar nada.

Las descargas pasan por `/api/payment-receipts/[id]`, que permite al titular y a los
roles con `payments:manage` (administrador/tesorero) obtener el archivo. Se sirven
como adjuntos privados sin caché. El jugador ve sus últimos comprobantes en su
pantalla de pago y administración los encuentra en Pagos. El servidor lee el importe
de cada transferencia y marca las cuotas como pagadas cuando la suma alcanza el total
seleccionado. El excedente no genera saldo a favor. El OCR compara importes y no
comprueba la acreditación en la cuenta bancaria.

#### Organización de pagos

- `components/player-payment` contiene el formulario y el historial. El hook
  `usePaymentForm` conserva los adjuntos y el identificador al reintentar.
  `components/my-fee` presenta el detalle mensual y `components/payments` la administración.
- `lib/player-payment` agrupa las reglas de selección, validación, formato e
  identificación de reintentos. Los importes se comparan en centavos.
- `app/api/player-payments/route.ts` comprueba sesión, origen y formulario.
  `services/player-payment` coordina la lectura en `services/payment-verification`,
  la carga privada en `services/storage` y la recuperación ante fallas.
- `services/database/player-payment` comparte el calendario de deuda e historial.
  El registro vuelve a verificar los importes dentro de la transacción. Las cuotas
  pagadas conservan su monto original. La actualización de caché ocurre después de confirmar.

Configurar `SUPABASE_URL` y `SUPABASE_SECRET_KEY` solo en el entorno del servidor,
junto con la conexión PostgreSQL y los orígenes de datos de esta migración. No usar
variables `NEXT_PUBLIC_` para esta clave. El esquema/bucket se crean con
`npm run db:migrate`. Se conserva la autenticación de la app, sin cuentas nuevas
en Supabase Auth. La pantalla adapta sus tarjetas a celular y mantiene el resumen
sobre la navegación inferior, con controles táctiles y selección múltiple.

```bash
node --test tests/player-payment.test.mjs tests/player-payment-routes.test.mjs
RUN_DATABASE_TESTS=1 node --test tests/player-payment-postgres.test.mjs
RUN_STORAGE_TESTS=1 node --test tests/payment-storage.test.mjs
```

Esta configuración local no publica la app en Vercel. Para el despliegue habrá que
configurar las mismas variables privadas en Vercel y reconciliar los pagos nuevos
recibidos por el formulario de Google desde el lote histórico antes de cerrarlo.

El despliegue principal usa la integración Git de Vercel. El workflow de despliegue
por CLI es opcional y solo corre cuando están configurados sus tres secretos; la
validación de CI y el estado del despliegue de Vercel siguen siendo independientes.
Los enlaces antiguos del formulario de pagos se reemplazan al generar recordatorios
para llevar al jugador a `/pagar-cuota`. No se envían mensajes durante el despliegue.
