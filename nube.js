// ===== Sincronización en la nube (Firebase) =====
// Mantiene una copia de los datos compartidos en este teléfono (localStorage) y la sincroniza
// con Firestore. Las pantallas siguen leyendo localStorage como siempre; cuando llegan cambios
// de otro teléfono se avisa con el evento 'nube' para que vuelvan a dibujarse.
//
// Colecciones en Firestore:
//   presupuestos/{id}     un documento por presupuesto
//   listas/{id}           un documento por lista de materiales
//   config/precios        { items: [...] }  lista de precios compartida
//   config/empresa        datos de la empresa para los PDF
//   config/contador       { "2026": 15, ... } numeración de presupuestos

const Nube = (() => {
    const activa = !!(typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && window.FB);
    let auth = null, db = null;
    let usuario = null;
    let estado = activa ? 'iniciando' : 'desactivada';
    let desuscribir = [];
    let preciosRecibidos = false;
    let configRecibida = false;

    const TEXTO_ESTADO = {
        'desactivada': '💾 Solo en este teléfono',
        'iniciando': '⏳ Conectando…',
        'sin-sesion': '🔒 Sin iniciar sesión',
        'conectando': '⏳ Sincronizando…',
        'ok': '☁️ Sincronizado',
        'pendiente': '⏳ Subiendo cambios…',
        'offline': '📴 Sin conexión (se sube después)',
        'sin-permiso': '⛔ Usuario sin permiso'
    };

    function emitir(tipo) {
        document.dispatchEvent(new CustomEvent('nube', { detail: tipo }));
    }

    function setEstado(e) {
        if (estado === e) return;
        estado = e;
        pintarIndicador();
        emitir('estado');
    }

    function conectado() {
        return activa && usuario && estado !== 'sin-permiso';
    }

    // Firestore no acepta valores undefined
    function limpio(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function firma() {
        return { modificadoPor: usuario ? usuario.email : '', modificado: new Date().toISOString() };
    }

    function avisarError(e) {
        console.warn('Nube:', e);
        if (e && e.code === 'permission-denied') {
            setEstado('sin-permiso');
            if (typeof toast === 'function') toast('Tu usuario no tiene permiso para guardar en la nube', 'error');
        }
    }

    // ---------- Inicio ----------
    if (activa) {
        try {
            const app = FB.initializeApp(FIREBASE_CONFIG);
            auth = FB.initializeAuth(app, { persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence] });
            db = FB.initializeFirestore(app, {
                localCache: FB.persistentLocalCache({ tabManager: FB.persistentMultipleTabManager() })
            });
            FB.onAuthStateChanged(auth, async u => {
                usuario = u;
                desuscribir.forEach(f => f());
                desuscribir = [];
                preciosRecibidos = false;
                configRecibida = false;
                if (!u) { setEstado('sin-sesion'); return; }
                setEstado('conectando');
                await subirDatosLocalesUnaVez();
                escuchar();
            });
        } catch (e) {
            console.error('No se pudo iniciar Firebase', e);
            estado = 'desactivada';
        }
    }

    // ---------- Recibir cambios ----------
    function escuchar() {
        const opciones = { includeMetadataChanges: true };

        desuscribir.push(FB.onSnapshot(FB.collection(db, 'presupuestos'), opciones, snap => {
            const lista = snap.docs.map(d => d.data()).sort((a, b) => a.id - b.id);
            LS.set('presupuestos', lista);
            emitir('presupuestos');
            if (snap.metadata.hasPendingWrites) setEstado('pendiente');
            else if (snap.metadata.fromCache) setEstado(navigator.onLine ? 'conectando' : 'offline');
            else setEstado('ok');
        }, avisarError));

        desuscribir.push(FB.onSnapshot(FB.collection(db, 'listas'), snap => {
            const lista = snap.docs.map(d => d.data()).sort((a, b) => a.id - b.id);
            LS.set('listasGuardadas', lista);
            emitir('listas');
        }, avisarError));

        desuscribir.push(FB.onSnapshot(FB.doc(db, 'config', 'precios'), snap => {
            if (snap.exists()) {
                LS.set('precios', snap.data().items || []);
                LS.set('preciosVersion', 2);
                preciosRecibidos = true;
                emitir('precios');
            } else if (!snap.metadata.fromCache) {
                // La nube todavía no tiene precios: se suben los de este teléfono
                preciosRecibidos = true;
                const locales = LS.get('precios', []);
                if (locales.length) guardarPrecios(locales);
            }
        }, avisarError));

        desuscribir.push(FB.onSnapshot(FB.doc(db, 'config', 'empresa'), snap => {
            if (snap.exists()) {
                const d = snap.data();
                delete d.modificadoPor; delete d.modificado;
                LS.set('configEmpresa', d);
                configRecibida = true;
                emitir('config');
            } else if (!snap.metadata.fromCache) {
                configRecibida = true;
                const local = localStorage.getItem('configEmpresa');
                if (local) guardarConfig(JSON.parse(local));
            }
        }, avisarError));

        window.addEventListener('online', () => { if (estado === 'offline') setEstado('conectando'); });
        window.addEventListener('offline', () => { if (conectado()) setEstado('offline'); });
    }

    // La primera vez que alguien inicia sesión en un teléfono, sube los presupuestos y listas
    // que ya tenía guardados (sin pisar los que ya están en la nube).
    async function subirDatosLocalesUnaVez() {
        const marca = 'nubeSubido_' + usuario.uid;
        if (LS.get(marca, false)) return;
        try {
            const [pres, listas] = await Promise.all([
                FB.getDocs(FB.collection(db, 'presupuestos')),
                FB.getDocs(FB.collection(db, 'listas'))
            ]);
            if (pres.metadata.fromCache) return; // sin conexión: se intenta la próxima vez
            const idsPres = new Set(pres.docs.map(d => d.id));
            const idsListas = new Set(listas.docs.map(d => d.id));
            const batch = FB.writeBatch(db);
            let n = 0;
            LS.get('presupuestos', []).forEach(p => {
                if (!idsPres.has(String(p.id))) { batch.set(FB.doc(db, 'presupuestos', String(p.id)), limpio({ ...p, ...firma() })); n++; }
            });
            LS.get('listasGuardadas', []).forEach(l => {
                if (!idsListas.has(String(l.id))) { batch.set(FB.doc(db, 'listas', String(l.id)), limpio({ ...l, ...firma() })); n++; }
            });
            if (n) await batch.commit();
            LS.set(marca, true);
            if (n && typeof toast === 'function') toast(`Se subieron ${n} registros de este teléfono a la nube`, 'ok');
        } catch (e) {
            avisarError(e);
        }
    }

    // ---------- Enviar cambios ----------
    function guardarPresupuesto(p) {
        if (!conectado()) return;
        FB.setDoc(FB.doc(db, 'presupuestos', String(p.id)), limpio({ ...p, ...firma() })).catch(avisarError);
    }

    function borrarPresupuesto(id) {
        if (!conectado()) return;
        FB.deleteDoc(FB.doc(db, 'presupuestos', String(id))).catch(avisarError);
    }

    function guardarLista(l) {
        if (!conectado()) return;
        FB.setDoc(FB.doc(db, 'listas', String(l.id)), limpio({ ...l, ...firma() })).catch(avisarError);
    }

    function borrarLista(id) {
        if (!conectado()) return;
        FB.deleteDoc(FB.doc(db, 'listas', String(id))).catch(avisarError);
    }

    function guardarPrecios(items) {
        // No sube nada hasta haber recibido los precios de la nube (evita pisar los de otro teléfono)
        if (!conectado() || !preciosRecibidos) return;
        FB.setDoc(FB.doc(db, 'config', 'precios'), limpio({ items, ...firma() })).catch(avisarError);
    }

    function guardarConfig(cfg) {
        if (!conectado() || !configRecibida) return;
        FB.setDoc(FB.doc(db, 'config', 'empresa'), limpio({ ...cfg, ...firma() })).catch(avisarError);
    }

    // Sube TODO lo que hay en este teléfono (se usa después de restaurar una copia de seguridad)
    async function subirTodo() {
        if (!conectado()) throw new Error('Sin sesión');
        const batch = FB.writeBatch(db);
        LS.get('presupuestos', []).forEach(p => batch.set(FB.doc(db, 'presupuestos', String(p.id)), limpio({ ...p, ...firma() })));
        LS.get('listasGuardadas', []).forEach(l => batch.set(FB.doc(db, 'listas', String(l.id)), limpio({ ...l, ...firma() })));
        batch.set(FB.doc(db, 'config', 'precios'), limpio({ items: LS.get('precios', []), ...firma() }));
        const cfg = localStorage.getItem('configEmpresa');
        if (cfg) batch.set(FB.doc(db, 'config', 'empresa'), limpio({ ...JSON.parse(cfg), ...firma() }));
        await batch.commit();
    }

    // Número de presupuesto compartido entre todos los teléfonos.
    // Con conexión usa un contador en la nube; sin conexión usa el número local (máximo + 1).
    async function siguienteNumero(año, maxLocal) {
        const local = maxLocal + 1;
        if (!conectado() || !navigator.onLine) return local;
        const ref = FB.doc(db, 'config', 'contador');
        const transaccion = FB.runTransaction(db, async t => {
            const snap = await t.get(ref);
            const actual = snap.exists() ? (snap.data()[año] || 0) : 0;
            const n = Math.max(actual, maxLocal) + 1;
            t.set(ref, { [año]: n }, { merge: true });
            return n;
        });
        const espera = new Promise(r => setTimeout(() => r(null), 5000));
        try {
            const n = await Promise.race([transaccion, espera]);
            return n || local;
        } catch (e) {
            avisarError(e);
            return local;
        }
    }

    // ---------- Sesión ----------
    async function entrar(email, clave) {
        if (!activa) throw new Error('La nube no está configurada');
        await FB.signInWithEmailAndPassword(auth, email.trim(), clave);
    }

    async function salir() {
        if (auth) await FB.signOut(auth);
    }

    async function recuperarClave(email) {
        await FB.sendPasswordResetEmail(auth, email.trim());
    }

    // ---------- Indicador en el encabezado ----------
    function pintarIndicador() {
        const header = document.querySelector('.header');
        if (!header) return;
        let el = document.getElementById('estadoNube');
        if (!el) {
            el = document.createElement('a');
            el.id = 'estadoNube';
            el.href = 'index.html#cuenta';
            el.style.cssText = 'margin-left:auto;font-size:12px;color:white;background:rgba(255,255,255,.18);' +
                'padding:5px 9px;border-radius:999px;text-decoration:none;white-space:nowrap;';
            header.appendChild(el);
        }
        el.textContent = TEXTO_ESTADO[estado] || estado;
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintarIndicador);
    else pintarIndicador();

    return {
        activa,
        estado: () => estado,
        textoEstado: () => TEXTO_ESTADO[estado] || estado,
        usuario: () => usuario,
        conectado,
        entrar, salir, recuperarClave,
        guardarPresupuesto, borrarPresupuesto,
        guardarLista, borrarLista,
        guardarPrecios, guardarConfig,
        siguienteNumero, subirTodo
    };
})();
