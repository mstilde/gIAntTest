/* ═══════════════════════════════════════════════════════════
   ESTÉTICA LUMIÈRE — Context Editor Logic
   ═══════════════════════════════════════════════════════════ */

const API_BASE = '';
let contextData = {};

// ─── DOM ───────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const btnSave = $('#btn-save');
const servicesContainer = $('#services-container');
const professionalsContainer = $('#professionals-container');
const turnosContainer = $('#turnos-container');
const toast = $('#toast');

// ─── INIT ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadContext();
  renderAll();
  btnSave.addEventListener('click', saveContext);
}

// ─── LOAD CONTEXT ──────────────────────────────────────────
async function loadContext() {
  try {
    const res = await fetch(`${API_BASE}/api/context`);
    contextData = await res.json();
  } catch (err) {
    console.error('Error loading context:', err);
  }
}

// ─── RENDER ALL SECTIONS ───────────────────────────────────
function renderAll() {
  // Clínica info
  if (contextData.clinica) {
    const c = contextData.clinica;
    setVal('clinica-nombre', c.nombre);
    setVal('clinica-telefono', c.telefono);
    setVal('clinica-direccion', c.direccion);
    setVal('clinica-whatsapp', c.whatsapp);
    setVal('clinica-email', c.email);
    setVal('clinica-sitio_web', c.sitio_web);
    setVal('clinica-descripcion', c.descripcion);
  }

  // Horarios
  if (contextData.horarios) {
    const h = contextData.horarios;
    setVal('horarios-lunes_a_viernes', h.lunes_a_viernes);
    setVal('horarios-sabados', h.sabados);
    setVal('horarios-domingos', h.domingos);
    setVal('horarios-feriados', h.feriados);
  }

  // Políticas
  if (contextData.politicas) {
    const p = contextData.politicas;
    setVal('politicas-cancelacion', p.cancelacion);
    setVal('politicas-formas_de_pago', p.formas_de_pago);
    setVal('politicas-primera_consulta', p.primera_consulta);
    setVal('politicas-promociones', p.promociones);
  }

  setVal('notas-adicionales', contextData.notas_adicionales || '');

  // Dynamic sections
  renderServices();
  renderProfessionals();
  renderTurnos();
}

// ─── SERVICES ──────────────────────────────────────────────
function renderServices() {
  servicesContainer.innerHTML = '';

  const servicios = contextData.servicios || [];
  servicios.forEach((s, i) => {
    servicesContainer.appendChild(createServiceCard(s, i));
  });

  // Add button
  const addBtn = document.createElement('button');
  addBtn.className = 'btn-add-service';
  addBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
    Agregar Servicio
  `;
  addBtn.addEventListener('click', () => {
    if (!contextData.servicios) contextData.servicios = [];
    contextData.servicios.push({
      nombre: '',
      descripcion: '',
      precio_desde: 0,
      precio_hasta: 0,
      moneda: 'ARS',
      duracion_sesion: '',
      frecuencia: '',
      categoria: 'Facial'
    });
    renderServices();
  });
  servicesContainer.appendChild(addBtn);
}

function createServiceCard(service, index) {
  const card = document.createElement('div');
  card.className = 'service-card';

  card.innerHTML = `
    <div class="service-card-header">
      <span class="service-card-title">${service.nombre || 'Nuevo Servicio'}</span>
      <button class="service-card-delete" title="Eliminar servicio">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="service-card-grid">
      <div class="context-field">
        <label>Nombre</label>
        <input type="text" data-field="nombre" value="${escapeAttr(service.nombre)}" />
      </div>
      <div class="context-field">
        <label>Categoría</label>
        <input type="text" data-field="categoria" value="${escapeAttr(service.categoria)}" />
      </div>
      <div class="context-field full-width">
        <label>Descripción</label>
        <textarea data-field="descripcion" rows="2">${escapeHtml(service.descripcion)}</textarea>
      </div>
      <div class="context-field">
        <label>Precio Desde ($)</label>
        <input type="number" data-field="precio_desde" value="${service.precio_desde}" />
      </div>
      <div class="context-field">
        <label>Precio Hasta ($)</label>
        <input type="number" data-field="precio_hasta" value="${service.precio_hasta}" />
      </div>
      <div class="context-field">
        <label>Duración Sesión</label>
        <input type="text" data-field="duracion_sesion" value="${escapeAttr(service.duracion_sesion)}" />
      </div>
      <div class="context-field">
        <label>Frecuencia</label>
        <input type="text" data-field="frecuencia" value="${escapeAttr(service.frecuencia)}" />
      </div>
    </div>
  `;

  // Delete button
  card.querySelector('.service-card-delete').addEventListener('click', () => {
    contextData.servicios.splice(index, 1);
    renderServices();
  });

  // Input listeners
  card.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('change', () => {
      const field = input.dataset.field;
      let val = input.value;
      if (input.type === 'number') val = parseInt(val) || 0;
      contextData.servicios[index][field] = val;

      // Update card title
      if (field === 'nombre') {
        card.querySelector('.service-card-title').textContent = val || 'Nuevo Servicio';
      }
    });
  });

  return card;
}

// ─── PROFESSIONALS ─────────────────────────────────────────
function renderProfessionals() {
  professionalsContainer.innerHTML = '';

  const profesionales = contextData.profesionales || [];
  profesionales.forEach((p, i) => {
    professionalsContainer.appendChild(createProfessionalCard(p, i));
  });

  const addBtn = document.createElement('button');
  addBtn.className = 'btn-add-service';
  addBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
    Agregar Profesional
  `;
  addBtn.addEventListener('click', () => {
    if (!contextData.profesionales) contextData.profesionales = [];
    contextData.profesionales.push({
      nombre: '',
      especialidad: '',
      matricula: '',
      descripcion: ''
    });
    renderProfessionals();
  });
  professionalsContainer.appendChild(addBtn);
}

function createProfessionalCard(prof, index) {
  const card = document.createElement('div');
  card.className = 'professional-card';

  card.innerHTML = `
    <div class="professional-card-header">
      <span class="service-card-title">${prof.nombre || 'Nuevo Profesional'}</span>
      <button class="service-card-delete" title="Eliminar profesional">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="professional-card-grid">
      <div class="context-field">
        <label>Nombre</label>
        <input type="text" data-field="nombre" value="${escapeAttr(prof.nombre)}" />
      </div>
      <div class="context-field">
        <label>Matrícula</label>
        <input type="text" data-field="matricula" value="${escapeAttr(prof.matricula)}" />
      </div>
      <div class="context-field full-width">
        <label>Especialidad</label>
        <input type="text" data-field="especialidad" value="${escapeAttr(prof.especialidad)}" />
      </div>
      <div class="context-field full-width">
        <label>Descripción</label>
        <textarea data-field="descripcion" rows="2">${escapeHtml(prof.descripcion)}</textarea>
      </div>
    </div>
  `;

  card.querySelector('.service-card-delete').addEventListener('click', () => {
    contextData.profesionales.splice(index, 1);
    renderProfessionals();
  });

  card.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('change', () => {
      const field = input.dataset.field;
      contextData.profesionales[index][field] = input.value;
      if (field === 'nombre') {
        card.querySelector('.service-card-title').textContent = input.value || 'Nuevo Profesional';
      }
    });
  });

  return card;
}

// ─── TURNOS ────────────────────────────────────────────────
function renderTurnos() {
  turnosContainer.innerHTML = '';

  const turnos = contextData.turnos_disponibles || [];
  turnos.forEach((t, i) => {
    turnosContainer.appendChild(createTurnoCard(t, i));
  });

  const addBtn = document.createElement('button');
  addBtn.className = 'btn-add-service';
  addBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
    Agregar Día con Turnos
  `;
  addBtn.addEventListener('click', () => {
    if (!contextData.turnos_disponibles) contextData.turnos_disponibles = [];
    contextData.turnos_disponibles.push({
      fecha: '',
      dia: '',
      horarios_libres: []
    });
    renderTurnos();
  });
  turnosContainer.appendChild(addBtn);
}

function createTurnoCard(turno, index) {
  const card = document.createElement('div');
  card.className = 'turno-card';

  card.innerHTML = `
    <div class="turno-card-header">
      <span class="service-card-title">${turno.dia || 'Nuevo día'} ${turno.fecha || ''}</span>
      <button class="service-card-delete" title="Eliminar día">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="turno-card-grid">
      <div class="context-field">
        <label>Fecha</label>
        <input type="date" data-field="fecha" value="${turno.fecha}" />
      </div>
      <div class="context-field">
        <label>Día</label>
        <input type="text" data-field="dia" value="${escapeAttr(turno.dia)}" />
      </div>
      <div class="context-field">
        <label>Horarios libres (separados por coma)</label>
        <input type="text" data-field="horarios_libres" value="${(turno.horarios_libres || []).join(', ')}" />
      </div>
    </div>
  `;

  card.querySelector('.service-card-delete').addEventListener('click', () => {
    contextData.turnos_disponibles.splice(index, 1);
    renderTurnos();
  });

  card.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', () => {
      const field = input.dataset.field;
      if (field === 'horarios_libres') {
        contextData.turnos_disponibles[index][field] =
          input.value.split(',').map(h => h.trim()).filter(Boolean);
      } else {
        contextData.turnos_disponibles[index][field] = input.value;
      }

      // Update card title
      const t = contextData.turnos_disponibles[index];
      card.querySelector('.service-card-title').textContent = `${t.dia || 'Nuevo día'} ${t.fecha || ''}`;
    });
  });

  return card;
}

// ─── SAVE CONTEXT ──────────────────────────────────────────
async function saveContext() {
  // Collect all static field values
  contextData.clinica = {
    nombre: getVal('clinica-nombre'),
    direccion: getVal('clinica-direccion'),
    telefono: getVal('clinica-telefono'),
    whatsapp: getVal('clinica-whatsapp'),
    email: getVal('clinica-email'),
    sitio_web: getVal('clinica-sitio_web'),
    descripcion: getVal('clinica-descripcion')
  };

  contextData.horarios = {
    lunes_a_viernes: getVal('horarios-lunes_a_viernes'),
    sabados: getVal('horarios-sabados'),
    domingos: getVal('horarios-domingos'),
    feriados: getVal('horarios-feriados')
  };

  contextData.politicas = {
    cancelacion: getVal('politicas-cancelacion'),
    formas_de_pago: getVal('politicas-formas_de_pago'),
    primera_consulta: getVal('politicas-primera_consulta'),
    promociones: getVal('politicas-promociones')
  };

  contextData.notas_adicionales = getVal('notas-adicionales');

  try {
    btnSave.disabled = true;
    btnSave.textContent = 'Guardando...';

    const res = await fetch(`${API_BASE}/api/context`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contextData)
    });

    const data = await res.json();

    if (data.success) {
      showToast('✓ Cambios guardados correctamente');
    } else {
      showToast('✗ Error al guardar los cambios');
    }
  } catch (err) {
    console.error('Error saving context:', err);
    showToast('✗ Error al guardar los cambios');
  } finally {
    btnSave.disabled = false;
    btnSave.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
        <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
      </svg>
      Guardar Cambios
    `;
  }
}

// ─── HELPERS ───────────────────────────────────────────────
function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value || '';
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => {
    toast.classList.remove('visible');
  }, 3000);
}
