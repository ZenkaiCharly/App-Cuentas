# Cuentas

App personal de finanzas (PWA para iPhone). Datos 100 % locales en el teléfono: sin servidor ni login.

## Desarrollo

```
npm install
npm run dev      # http://localhost:5173
npm test         # cálculos (Vitest)
npm run build    # genera dist/
```

## Publicar (GitHub Pages)

1. Crea un repositorio en GitHub y sube **esta carpeta** como raíz del repo (rama `main`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada `push` a `main` corre tests, construye y publica. La URL queda en
   `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/` (la ves en la pestaña **Actions**).

## Instalar en el iPhone

1. Abre la URL con **Safari** (tiene que ser Safari, no Chrome).
2. Toca **Compartir** (cuadrito con flecha) → **Agregar a pantalla de inicio** → **Agregar**.
3. Abre la app desde el ícono nuevo. Funciona sin internet.

Después de instalarla: en Inicio → **Respaldo**, exporta un respaldo y guárdalo en Archivos o iCloud.

## Actualizar

Haz `push` a `main`. La app instalada se actualiza sola: cierra y vuelve a abrir la app una o dos veces.

## Ojo

- Los datos viven **solo en ese iPhone**, en el navegador/app instalada. Si borras la app o el historial de Safari antes de exportar un respaldo, se pierden.
- La app instalada y la versión abierta en Safari **no comparten datos**: usa siempre el ícono de pantalla de inicio.
- Los recordatorios del Calendario se agregan por cada suscripción o compra con **Agregar al calendario**.
