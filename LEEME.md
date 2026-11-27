# DAM 2.1 – De GitHub Pages a APK para Android

## Paso 1 · Crear el repositorio (recomendado: con tu nombre de usuario)

Para que el APK se vea como una app de verdad (sin la barra de dirección de Chrome arriba),
la app tiene que estar en la **raíz** de tu dominio. Para eso el repositorio tiene que llamarse
exactamente:

    matisoria221.github.io

1. En github.com tocá **+ → New repository**.
2. Repository name: `matisoria221.github.io` · marcá **Public** · **Create repository**.
3. Tocá **uploading an existing file**, arrastrá TODOS los archivos de este zip
   (incluido `.nojekyll`) y tocá **Commit changes**.
   - Si tu computadora oculta `.nojekyll`, creálo desde GitHub: **Add file → Create new file**,
     nombre `.nojekyll`, dejalo vacío y **Commit**.
4. **Settings → Pages** → Source: *Deploy from a branch* → Branch: **main** / **(root)** → **Save**.
5. A los 1–2 minutos la app queda en: **https://matisoria221.github.io/**

> Tus datos actuales (presupuestos, precios, listas) se ven también en la dirección nueva,
> porque es el mismo dominio (matisoria221.github.io). Igual, antes de nada hacé una
> **copia de seguridad** desde Inicio en la app vieja, por las dudas.

## Paso 2 · Generar el APK con PWABuilder

1. Entrá a **https://www.pwabuilder.com**
2. Pegá `https://matisoria221.github.io/` y tocá **Start**.
3. Tocá **Package For Stores** → **Android** → **Generate Package**.
   - Package ID: por ejemplo `com.dam.presupuestos`
   - App name: `DAM Instalaciones Eléctricas` · Short name: `DAM`
   - Signing key: **Create new** (completá tu nombre y una contraseña que no olvides).
4. Se descarga un .zip. Adentro vas a encontrar:
   - `*.apk` → el que instalás en el teléfono.
   - `*.aab` → solo si algún día lo subís a Google Play.
   - `signing.keystore` y `signing-key-info.txt` → **GUARDALOS** (Drive, mail). Sin ellos no
     podés sacar versiones nuevas del APK que se instalen encima.
   - `assetlinks.json` → lo usás en el paso 3.

## Paso 3 · Quitar la barra de Chrome (assetlinks)

1. En tu repositorio: **Add file → Create new file**.
2. Nombre del archivo: `.well-known/assetlinks.json` (con la barra, GitHub crea la carpeta).
3. Abrí el `assetlinks.json` que vino en el zip de PWABuilder, copiá todo y pegalo.
4. **Commit changes**. Esperá 2 minutos y comprobá que abre:
   https://matisoria221.github.io/.well-known/assetlinks.json

## Paso 4 · Instalar en el teléfono

1. Pasá el `.apk` al teléfono (WhatsApp a vos mismo, Drive o cable).
2. Tocalo. Android va a pedir permiso para **instalar apps de origen desconocido**: aceptá.
3. Listo: aparece el ícono DAM.

## Cómo actualizar la app después

- Cambiás los archivos en GitHub y la app instalada se actualiza sola
  (abrila con internet dos veces). **No hace falta generar otro APK.**
- Cada vez que subas cambios, en `sw.js` cambiá `dam-v3` por `dam-v4`, `dam-v5`, etc.
- Solo generás un APK nuevo si cambiás el nombre, el ícono o la dirección. Usá el mismo
  `signing.keystore` (opción *Use mine* en PWABuilder).

## Si preferís otro nombre de repositorio

Funciona igual (por ejemplo `matisoria221.github.io/dam-app/`), pero el APK va a mostrar una
barra fina con la dirección arriba, porque el archivo `assetlinks.json` solo puede ir en la raíz
del dominio.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Inicio, copia de seguridad y tus datos |
| `presupuestos.html` | Presupuestos |
| `materiales.html` | Lista de materiales |
| `comun.js`, `comun.css` | Funciones y estilos compartidos |
| `logo.js` | Logo y colibrí para los PDF |
| `logo.png`, `colibri.png`, `icon-*.png` | Imágenes e íconos |
| `jspdf.umd.min.js` | Generador de PDF (funciona sin internet) |
| `manifest.json` | Nombre, colores e íconos de la app |
| `sw.js` | Hace que funcione sin internet |
| `.nojekyll` | Necesario para que GitHub publique la carpeta `.well-known` |
