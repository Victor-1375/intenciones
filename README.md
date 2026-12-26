# Intenciones — PWA de Oración Personal

Aplicación web progresiva (PWA) de código abierto, **100% offline y sin backend**, pensada para gestionar y rezar por intenciones personales con fricción cero y carga instantánea.

Todos los datos se almacenan exclusivamente en tu dispositivo mediante **IndexedDB (Dexie.js)**. No requiere cuenta, no envía información a servidores y funciona sin conexión desde la primera carga.

## Características principales

- **Modo Oración (`Orar`):**
  - Bloque automático **Hoy y próximas fechas** (prioridades de hoy, eventos próximos según los días configurados y fechas pasadas recientes con botón rápido de archivo).
  - Selector de contexto por **Etiquetas / Momentos** (una intención puede pertenecer a varias etiquetas a la vez).
  - Sección colapsable **Tirar de listas estables** para continuar rezando cuando terminas las particulares.
- **Captura rápida:** Bottom sheet en móvil y modal centrado en escritorio. Foco automático en el título y guardado inmediato con `Enter`.
- **Calendario sin OAuth:** En cualquier intención con fecha puedes abrir un evento prellenado en **Google Calendar** o descargar un archivo **`.ics`** estándar. En Ajustes puedes exportar todas las intenciones con fecha en un único `.ics`.
- **Listas estables, Archivo y Respaldo:** Gestión completa de listas fijas (Familia, Amigos, Difuntos…), historial buscable de intenciones archivadas con restauración, y exportación/importación **JSON** (fusionar o reemplazar).
- **Tema adaptable:** Claro, Oscuro o Sistema, con selección manual en Ajustes.
- **Ergonomía móvil:** Barra inferior fija, botón flotante `+` accesible con el pulgar y áreas táctiles mínimas de `44x44px`.

## Atajos de teclado (escritorio)

| Tecla | Acción |
| --- | --- |
| `n` | Nueva intención |
| `/` | Buscar |
| `Esc` | Cerrar modal o búsqueda |

## Desarrollo local

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev
```

Para comprobar tipos y compilar la versión de producción:

```bash
npm run typecheck
npm run build
npm run preview
```

## Despliegue en GitHub Pages

El proyecto ya incluye `base: './'` en `vite.config.ts` y el workflow automático `.github/workflows/deploy.yml`.

1. Crea un repositorio nuevo en GitHub y sube este proyecto a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Versión inicial de Intenciones PWA"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
   git push -u origin main
   ```
2. En GitHub, abre tu repositorio y ve a **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Ve a la pestaña **Actions** y espera a que finalice el workflow **Deploy to GitHub Pages**.
5. Tu PWA quedará publicada en `https://TU-USUARIO.github.io/TU-REPO/` y podrá instalarse en el móvil o escritorio directamente desde el navegador.

## Privacidad y licencia

Sin analíticas, sin cookies de seguimiento y sin backend. Tus datos permanecen en tu navegador. Puedes hacer copias de seguridad en cualquier momento desde **Ajustes → Respaldo local (JSON)**.
