// ===== Funciones comunes DAM =====

// Almacenamiento local (los datos quedan en el teléfono)
const LS = {
    get(clave, porDefecto) {
        try {
            const v = localStorage.getItem(clave);
            return v ? JSON.parse(v) : porDefecto;
        } catch (e) {
            return porDefecto;
        }
    },
    set(clave, valor) {
        localStorage.setItem(clave, JSON.stringify(valor));
    }
};

// Datos de la empresa (se editan en Inicio → Mis datos)
const CONFIG_DEFAULT = {
    empresa: 'DAM',
    rubro: 'Instalaciones Eléctricas',
    telefono: '263-4548407',
    whatsapp: '263-4548407',
    validez: 15,
    leyenda: 'No incluye cables pegados a la cañería o cualquier otro vicio oculto en la instalación, lo cual se cotizará en el momento.'
};
function getConfig() {
    return Object.assign({}, CONFIG_DEFAULT, LS.get('configEmpresa', {}));
}

// Escapa texto para mostrarlo en HTML sin romper la página
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatNumber(num) {
    return (Number(num) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatCantidad(num) {
    return (Number(num) || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
}

// Muestra una fecha. Acepta 'AAAA-MM-DD' (sin corrimiento por zona horaria) o una fecha ISO completa.
function formatDate(str) {
    if (!str) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const [a, m, d] = str.split('-');
        return `${d}/${m}/${a}`;
    }
    return new Date(str).toLocaleDateString('es-AR');
}

function hoyISO() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function nombreArchivo(s) {
    return String(s || 'sin_nombre')
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'sin_nombre';
}

// Aviso breve en pantalla (reemplaza a alert)
let _toastTimer = null;
function toast(msg, tipo) {
    let el = document.getElementById('toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'toast';
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'visible' + (tipo ? ' ' + tipo : '');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => { el.className = ''; }, 2600);
}

// Hoja de opciones desde abajo. opciones: [{texto, clase, accion}]
function abrirHoja(titulo, opciones) {
    cerrarHoja();
    const fondo = document.createElement('div');
    fondo.className = 'sheet-fondo';
    fondo.id = 'sheetFondo';
    fondo.innerHTML = `<div class="sheet"><h3>${esc(titulo)}</h3></div>`;
    const sheet = fondo.querySelector('.sheet');
    opciones.forEach(op => {
        const b = document.createElement('button');
        b.className = 'btn ' + (op.clase || 'btn-outline');
        b.textContent = op.texto;
        b.onclick = () => { cerrarHoja(); op.accion(); };
        sheet.appendChild(b);
    });
    const cancelar = document.createElement('button');
    cancelar.className = 'btn btn-secondary';
    cancelar.textContent = 'Cancelar';
    cancelar.onclick = cerrarHoja;
    sheet.appendChild(cancelar);
    fondo.addEventListener('click', e => { if (e.target === fondo) cerrarHoja(); });
    document.body.appendChild(fondo);
}
function cerrarHoja() {
    const f = document.getElementById('sheetFondo');
    if (f) f.remove();
}

// Compartir un PDF (WhatsApp, mail, Drive...). Si el teléfono no lo permite, lo descarga.
async function compartirPDF(doc, archivo, titulo) {
    try {
        const blob = doc.output('blob');
        const file = new File([blob], archivo, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: titulo || archivo });
            return;
        }
    } catch (e) {
        if (e && e.name === 'AbortError') return; // el usuario canceló
    }
    doc.save(archivo);
    toast('PDF descargado (este dispositivo no permite compartir directo)');
}

// Compartir texto: abre el menú de compartir o, si no hay, WhatsApp
function compartirTexto(texto) {
    if (navigator.share) {
        navigator.share({ text: texto }).catch(e => {
            if (e && e.name !== 'AbortError') window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
        });
    } else {
        window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
    }
}

// Barra de navegación inferior
function navInferior(activa) {
    const items = [
        { id: 'inicio', href: 'index.html', ico: '🏠', txt: 'Inicio' },
        { id: 'presupuestos', href: 'presupuestos.html', ico: '📝', txt: 'Presupuestos' },
        { id: 'materiales', href: 'materiales.html', ico: '🧰', txt: 'Materiales' }
    ];
    const nav = document.createElement('nav');
    nav.className = 'nav-inferior';
    nav.innerHTML = items.map(i =>
        `<a href="${i.href}" class="${i.id === activa ? 'activa' : ''}"><span class="ico">${i.ico}</span>${i.txt}</a>`
    ).join('');
    document.body.appendChild(nav);
}

// Instalación sin conexión (service worker)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    });
}
