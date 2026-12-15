# Activar los datos compartidos (Firebase)

Con esto, todos los que usen la app (con un usuario autorizado) ven y guardan los mismos
presupuestos, precios y listas de materiales. Funciona también sin señal: los cambios se suben
solos cuando vuelve la conexión. Es gratis para el uso de un equipo chico.

## 1. Crear el proyecto
1. Entrá a https://console.firebase.google.com con tu cuenta de Google.
2. **Crear un proyecto** → nombre: `dam-app` → podés desactivar Google Analytics → **Crear**.

## 2. Activar el inicio de sesión
1. Menú izquierdo: **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de acceso** → **Correo electrónico/contraseña** → activalo → **Guardar**.
3. Pestaña **Usuarios** → **Agregar usuario**: cargá el email y una contraseña para cada persona
   (vos, tu papá, cada empleado).
4. (Recomendado) Pestaña **Configuración → Acciones del usuario**: desmarcá
   **Habilitar creación (registro)**, así nadie puede crearse una cuenta por su cuenta.

## 3. Crear la base de datos
1. Menú izquierdo: **Compilación → Firestore Database → Crear base de datos**.
2. Ubicación: `southamerica-east1 (São Paulo)` → **Siguiente** → **Comenzar en modo de producción** → **Crear**.
3. Pestaña **Reglas**: borrá todo, pegá las reglas de abajo **con los emails reales** y tocá **Publicar**.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function autorizado() {
      return request.auth != null
        && request.auth.token.email in [
          'email-de-matias@gmail.com',
          'email-del-papa@gmail.com',
          'empleado1@gmail.com'
        ];
    }
    match /{documento=**} {
      allow read, write: if autorizado();
    }
  }
}
```

Los emails van en **minúsculas**. Para sumar o sacar a alguien: lo agregás/borrás en
Authentication **y** en esta lista, y tocás **Publicar**.

> No pongas los emails en este repositorio: es público. Solo van en las reglas de Firebase.

## 4. Conectar la app
1. ⚙️ (arriba a la izquierda) → **Configuración del proyecto** → abajo, **Tus apps** → ícono **</>** (Web).
2. Nombre: `DAM` → **Registrar app** (no hace falta Firebase Hosting).
3. Copiá el bloque `const firebaseConfig = { ... }`.
4. En GitHub, abrí `firebase-config.js` → ✏️ → reemplazá `const FIREBASE_CONFIG = null;` por
   `const FIREBASE_CONFIG = { ...lo que copiaste... };` → **Commit changes**.

## 5. Usarla
- En cada teléfono: abrí la app → **Inicio → Datos compartidos** → email y contraseña → **Entrar**.
- La primera vez que alguien entra, los presupuestos y listas que ya tenía en su teléfono se suben a la nube.
- Arriba a la derecha se ve el estado: ☁️ Sincronizado · ⏳ Subiendo · 📴 Sin conexión.
- Si dos personas editan **el mismo** presupuesto a la vez, queda el último que guardó.
