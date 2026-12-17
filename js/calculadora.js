// ── Estado global ──
const calcDatos = {};
let calcSeguroActual = '';
let calcPasoActual = 1;

// ── Campos por seguro ──
// Opciones de cada campo:
//   inputmode / autocomplete / maxlength / min → ayudan en el móvil (teclado numérico, autorrelleno...)
//   ancho: true → el campo ocupa toda la fila en escritorio
const CP = { id: 'codigo_postal', label: 'Código postal', type: 'text', placeholder: '18001', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: 5 };
const NACIMIENTO = { id: 'fecha_nacimiento', label: 'Fecha de nacimiento', type: 'date', autocomplete: 'bday' };
const SEXO = { id: 'sexo', label: 'Sexo', type: 'select', opciones: ['Hombre', 'Mujer'] };

const camposPorSeguro = {
  vida: [
    SEXO,
    NACIMIENTO,
    CP,
    { id: 'capital_fallecimiento', label: 'Capital fallecimiento (€)', type: 'number', placeholder: '150000', inputmode: 'numeric', min: 0 },
    { id: 'capital_invalidez', label: 'Capital invalidez (€)', type: 'number', placeholder: '150000', inputmode: 'numeric', min: 0 },
    { id: 'capital_enfermedades_graves', label: 'Capital enfermedades graves (€)', type: 'number', placeholder: '50000', inputmode: 'numeric', min: 0 },
    { id: 'otras_garantias', label: 'Otras garantías', type: 'select', opciones: ['Sí', 'No'] },
  ],
  hogar: [
    { id: 'direccion', label: 'Dirección', type: 'text', placeholder: 'Calle Mayor, 1', autocomplete: 'street-address', ancho: true },
    NACIMIENTO,
    CP,
  ],
  decesos: [
    SEXO,
    NACIMIENTO,
    CP,
    { id: 'num_asegurados', label: 'Número de asegurados', type: 'number', placeholder: '1', inputmode: 'numeric', min: 1 },
  ],
  coche: [
    { id: 'nombre_apellidos', label: 'Nombre y apellidos', type: 'text', placeholder: 'Antonio Gómez', autocomplete: 'name', ancho: true },
    NACIMIENTO,
    { id: 'fecha_carnet', label: 'Fecha de carnet', type: 'date' },
    CP,
    { id: 'matricula', label: 'Matrícula', type: 'text', placeholder: '1234ABC', autocapitalize: 'characters', maxlength: 10 },
    { id: 'modelo', label: 'Modelo del coche', type: 'text', placeholder: 'Toyota Corolla 2020', ancho: true },
    { id: 'ultimos_5_poliza', label: 'Últimos 5 dígitos póliza anterior', type: 'text', placeholder: '12345', inputmode: 'numeric', maxlength: 5, ancho: true },
  ],
  moto: [
    { id: 'nombre_apellidos', label: 'Nombre y apellidos', type: 'text', placeholder: 'Antonio Gómez', autocomplete: 'name', ancho: true },
    NACIMIENTO,
    { id: 'fecha_carnet', label: 'Fecha de carnet', type: 'date' },
    CP,
    { id: 'matricula', label: 'Matrícula', type: 'text', placeholder: '1234ABC', autocapitalize: 'characters', maxlength: 10 },
    { id: 'modelo', label: 'Modelo de la moto', type: 'text', placeholder: 'Honda CB500 2021', ancho: true },
    { id: 'ultimos_5_poliza', label: 'Últimos 5 dígitos póliza anterior', type: 'text', placeholder: '12345', inputmode: 'numeric', maxlength: 5, ancho: true },
  ],
  accidentes: [
    SEXO,
    NACIMIENTO,
    CP,
  ],
  // ⚠️ AVISO LEGAL: no añadir preguntas sobre enfermedades, tratamientos u otros datos de salud.
  // Son datos de categoría especial (art. 9 RGPD): exigirían consentimiento explícito y no deben
  // viajar en la URL de WhatsApp. Pedir solo datos básicos (edad, código postal, nº de asegurados...).
  salud: [],
  empresas: [],
  'responsabilidad-civil': [],
};

const nombreSeguro = {
  vida: 'Seguro de Vida',
  hogar: 'Seguro de Hogar',
  decesos: 'Seguro de Decesos',
  coche: 'Seguro de Coche',
  moto: 'Seguro de Moto',
  accidentes: 'Seguro de Accidentes',
  salud: 'Seguro de Salud',
  empresas: 'Seguro para Empresas',
  'responsabilidad-civil': 'Responsabilidad Civil',
};

// ── Utilidades ──
function calcEscapar(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Las fechas del input vienen como AAAA-MM-DD: se muestran y envían como DD/MM/AAAA
function calcFormatearValor(campo, valor) {
  if (!valor) return '—';
  if (campo.type === 'date') {
    const [a, m, d] = valor.split('-');
    if (a && m && d) return `${d}/${m}/${a}`;
  }
  if (campo.type === 'number' && /€/.test(campo.label)) {
    const n = Number(valor);
    if (!isNaN(n)) return n.toLocaleString('es-ES') + ' €';
  }
  return valor;
}

// ── Navegación ──
function calcIrAPaso(paso) {
  document.querySelectorAll('.calc-step').forEach(s => s.classList.remove('active'));
  document.querySelector(`.calc-step[data-step="${paso}"]`).classList.add('active');
  calcPasoActual = paso;

  document.querySelectorAll('.calc-paso').forEach(p => {
    const n = Number(p.dataset.paso);
    p.classList.toggle('activo', n === paso);
    p.classList.toggle('hecho', n < paso);
    if (n === paso) p.setAttribute('aria-current', 'step');
    else p.removeAttribute('aria-current');
  });
  const pct = ((paso - 1) / 2) * 100;
  document.getElementById('calc-progress-bar').style.width = pct + '%';

  // En el móvil el paso anterior suele dejar la pantalla abajo: volver al inicio del formulario
  const form = document.querySelector('.calc-form');
  if (form && form.getBoundingClientRect().top < 0) {
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function calcSiguiente(paso) {
  if (paso === 1) {
    if (!calcSeguroActual) return;
    calcRenderizarCampos();
    calcIrAPaso(2);
    return;
  }
  if (paso === 2) {
    if (!calcValidarCampos()) return;
    calcMostrarResumen();
    calcIrAPaso(3);
    return;
  }
}

function calcAtras(paso) {
  calcIrAPaso(paso - 1);
}

// ── Selección seguro ──
document.querySelectorAll('.calc-opcion').forEach(btn => {
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', function () {
    document.querySelectorAll('.calc-opcion').forEach(b => {
      b.classList.remove('selected');
      b.setAttribute('aria-pressed', 'false');
    });
    this.classList.add('selected');
    this.setAttribute('aria-pressed', 'true');
    calcSeguroActual = this.dataset.value;
    document.querySelector('.calc-step[data-step="1"] .calc-btn-siguiente').disabled = false;
  });
});

// ── Renderizar campos paso 2 ──
function calcRenderizarCampos() {
  const campos = camposPorSeguro[calcSeguroActual] || [];
  const container = document.getElementById('calc-campos-dinamicos');
  document.getElementById('calc-paso2-titulo').textContent = `Datos para ${nombreSeguro[calcSeguroActual]}`;

  if (campos.length === 0) {
    container.innerHTML = `
      <div class="calc-sin-campos">
        Para este seguro no hace falta rellenar nada aquí: Antonio te contactará directamente
        para pedirte los datos necesarios.
      </div>`;
    return;
  }

  const hoy = new Date().toISOString().slice(0, 10);

  container.innerHTML = campos.map(campo => {
    const clases = 'calc-campo' + (campo.ancho ? ' calc-campo--ancho' : '');
    const valor = calcEscapar(calcDatos[campo.id] || '');
    const cabecera = `
        <label class="calc-campo-label" for="calc-${campo.id}">${campo.label} <span class="calc-requerido" aria-hidden="true">*</span></label>`;
    const error = `<span class="calc-error-msg" id="error-${campo.id}" role="alert"></span>`;

    if (campo.type === 'select') {
      return `
      <div class="${clases}">
        ${cabecera}
        <select class="calc-select" id="calc-${campo.id}" required
          onchange="calcDatos['${campo.id}'] = this.value; calcLimpiarError('${campo.id}')">
          <option value="">Selecciona...</option>
          ${campo.opciones.map(o => `<option value="${o}"${calcDatos[campo.id] === o ? ' selected' : ''}>${o}</option>`).join('')}
        </select>
        ${error}
      </div>`;
    }

    const extras = [
      campo.inputmode ? `inputmode="${campo.inputmode}"` : '',
      campo.autocomplete ? `autocomplete="${campo.autocomplete}"` : 'autocomplete="off"',
      campo.maxlength ? `maxlength="${campo.maxlength}"` : '',
      campo.min !== undefined ? `min="${campo.min}"` : '',
      campo.autocapitalize ? `autocapitalize="${campo.autocapitalize}"` : '',
      campo.type === 'date' ? `max="${hoy}"` : '',
    ].join(' ');

    return `
      <div class="${clases}">
        ${cabecera}
        <input
          type="${campo.type}"
          id="calc-${campo.id}"
          class="calc-input"
          placeholder="${campo.placeholder || ''}"
          value="${valor}"
          required
          ${extras}
          oninput="calcDatos['${campo.id}'] = this.value; calcLimpiarError('${campo.id}')"
        />
        ${error}
      </div>`;
  }).join('');
}

// ── Validación ──
function calcValidarCampos() {
  const campos = camposPorSeguro[calcSeguroActual] || [];
  if (campos.length === 0) return true;

  let primero = null;
  campos.forEach(campo => {
    const el = document.getElementById(`calc-${campo.id}`);
    if (!el) return;
    const valor = el.value.trim();
    let msg = '';
    if (!valor) msg = 'Este campo es obligatorio';
    else if (campo.id === 'codigo_postal' && !/^\d{5}$/.test(valor)) msg = 'El código postal debe tener 5 números';
    if (msg) {
      calcMostrarError(campo.id, msg);
      if (!primero) primero = el;
    }
  });

  if (primero) {
    primero.scrollIntoView({ behavior: 'smooth', block: 'center' });
    primero.focus({ preventScroll: true });
    return false;
  }
  return true;
}

function calcMostrarError(id, msg) {
  const el = document.getElementById(`calc-${id}`);
  if (el) {
    el.classList.add('calc-select--error');
    el.setAttribute('aria-invalid', 'true');
  }
  const err = document.getElementById(`error-${id}`);
  if (err) { err.textContent = msg; err.style.display = 'block'; }
}

function calcLimpiarError(id) {
  const el = document.getElementById(`calc-${id}`);
  if (el) {
    el.classList.remove('calc-select--error');
    el.removeAttribute('aria-invalid');
  }
  const err = document.getElementById(`error-${id}`);
  if (err) { err.textContent = ''; err.style.display = 'none'; }
}

// ── Resumen paso 3 ──
function calcMostrarResumen() {
  const campos = camposPorSeguro[calcSeguroActual] || [];
  const desglose = document.getElementById('calc-desglose');

  if (campos.length === 0) {
    desglose.innerHTML = `<p class="calc-sin-campos">Antonio te pedirá los datos directamente por WhatsApp.</p>`;
  } else {
    desglose.innerHTML = campos.map(campo => `
      <div class="calc-desglose-item">
        <span>${campo.label}</span>
        <strong>${calcEscapar(calcFormatearValor(campo, calcDatos[campo.id]))}</strong>
      </div>
    `).join('');
  }

  const opcion = document.querySelector(`.calc-opcion[data-value="${calcSeguroActual}"] .calc-opcion-icon`);
  document.getElementById('calc-seguro-icon').textContent = opcion ? opcion.textContent : '';
  document.getElementById('calc-seguro-nombre').textContent = nombreSeguro[calcSeguroActual];

  // WhatsApp
  document.getElementById('calc-btn-wa').onclick = function () {
    const lineas = campos.map(c => `• ${c.label}: ${calcFormatearValor(c, calcDatos[c.id])}`).join('\n');
    const msg = `Hola Antonio, quiero solicitar información sobre el ${nombreSeguro[calcSeguroActual]}.\n\nMis datos:\n${lineas || '(sin datos adicionales)'}`;
    window.open(`https://wa.me/34692833640?text=${encodeURIComponent(msg)}`, '_blank');
  };
}

// ── Reiniciar ──
function calcReiniciar() {
  calcSeguroActual = '';
  Object.keys(calcDatos).forEach(k => delete calcDatos[k]);
  document.querySelectorAll('.calc-opcion').forEach(b => {
    b.classList.remove('selected');
    b.setAttribute('aria-pressed', 'false');
  });
  document.querySelector('.calc-step[data-step="1"] .calc-btn-siguiente').disabled = true;
  calcIrAPaso(1);
}
