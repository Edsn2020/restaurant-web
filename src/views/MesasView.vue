<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'
import { Modal } from 'bootstrap'

const mesas = ref([])

const id = ref(null)
const numero = ref('')
const capacidad = ref('')
const disponible = ref(true)

const busqueda = ref('')
const filtroEstado = ref('')

const cargando = ref(false)
const guardando = ref(false)

let modal = null

/* =====================================================
   MESAS FILTRADAS
===================================================== */

const mesasFiltradas = computed(() => {
  return mesas.value.filter((mesa) => {
    const texto = busqueda.value.toLowerCase().trim()

    const coincideBusqueda = !texto || String(mesa.numero).toLowerCase().includes(texto)

    const estadoMesa = mesa.disponible === true || mesa.disponible === 1

    const coincideEstado =
      filtroEstado.value === '' || String(Number(estadoMesa)) === filtroEstado.value

    return coincideBusqueda && coincideEstado
  })
})

/* =====================================================
   ESTADÍSTICAS
===================================================== */

const mesasDisponibles = computed(() => {
  return mesas.value.filter((mesa) => mesa.disponible === true || mesa.disponible === 1).length
})

const mesasNoDisponibles = computed(() => {
  return mesas.value.length - mesasDisponibles.value
})

const capacidadTotal = computed(() => {
  return mesas.value.reduce((total, mesa) => total + Number(mesa.capacidad || 0), 0)
})

/* =====================================================
   CARGAR MESAS
===================================================== */

async function cargarMesas() {
  cargando.value = true

  try {
    const res = await api.get('/mesas')

    mesas.value = res.data
  } catch (error) {
    console.error('Error al cargar mesas:', error)
  } finally {
    cargando.value = false
  }
}

/* =====================================================
   NUEVA MESA
===================================================== */

function nuevo() {
  id.value = null
  numero.value = ''
  capacidad.value = ''
  disponible.value = true

  modal.show()
}

/* =====================================================
   EDITAR
===================================================== */

function editar(mesa) {
  id.value = mesa.id
  numero.value = mesa.numero
  capacidad.value = mesa.capacidad

  disponible.value = mesa.disponible === true || mesa.disponible === 1

  modal.show()
}

/* =====================================================
   GUARDAR
===================================================== */

async function guardar() {
  if (!String(numero.value).trim()) {
    alert('Ingresa el número de la mesa.')
    return
  }

  if (capacidad.value === '' || Number(capacidad.value) <= 0) {
    alert('Ingresa una capacidad válida.')
    return
  }

  guardando.value = true

  try {
    const datos = {
      numero: numero.value,
      capacidad: capacidad.value,
      disponible: disponible.value,
    }

    if (id.value === null) {
      await api.post('/mesas', datos)
    } else {
      await api.put('/mesas/' + id.value, datos)
    }

    modal.hide()

    await cargarMesas()
  } catch (error) {
    console.error('Error al guardar mesa:', error)

    if (error.response?.data?.message) {
      alert(error.response.data.message)
    } else {
      alert('No se pudo guardar la mesa.')
    }
  } finally {
    guardando.value = false
  }
}

/* =====================================================
   ELIMINAR
===================================================== */

async function eliminar(idMesa) {
  const confirmar = confirm(
    '¿Estás seguro de eliminar esta mesa? Esta acción no se puede deshacer.',
  )

  if (!confirmar) return

  try {
    await api.delete('/mesas/' + idMesa)

    await cargarMesas()
  } catch (error) {
    console.error('Error al eliminar mesa:', error)

    alert('No se pudo eliminar la mesa.')
  }
}

/* =====================================================
   LIMPIAR FILTROS
===================================================== */

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = ''
}

/* =====================================================
   MOUNT
===================================================== */

onMounted(() => {
  cargarMesas()

  modal = new Modal(document.getElementById('modalMesa'))
})
</script>

<template>
  <div class="mesas-page">
    <!-- =================================================
         CABECERA
    ================================================== -->

    <div class="page-header">
      <div>
        <span class="page-label"> GESTIÓN DEL SALÓN </span>

        <h1 class="page-title">Mesas</h1>

        <p class="page-description">
          Administra las mesas, capacidad y disponibilidad del restaurante.
        </p>
      </div>

      <button class="btn-nuevo" @click="nuevo">
        <i class="bi bi-plus-lg"></i>

        <span>Nueva mesa</span>
      </button>
    </div>

    <!-- =================================================
         RESUMEN
    ================================================== -->

    <div class="summary-grid">
      <!-- TOTAL -->

      <div class="summary-card">
        <div class="summary-icon orange">
          <i class="bi bi-table"></i>
        </div>

        <div>
          <span>Total mesas</span>

          <strong>
            {{ mesas.length }}
          </strong>
        </div>
      </div>

      <!-- DISPONIBLES -->

      <div class="summary-card">
        <div class="summary-icon green">
          <i class="bi bi-check-circle"></i>
        </div>

        <div>
          <span>Disponibles</span>

          <strong>
            {{ mesasDisponibles }}
          </strong>
        </div>
      </div>

      <!-- NO DISPONIBLES -->

      <div class="summary-card">
        <div class="summary-icon red">
          <i class="bi bi-x-circle"></i>
        </div>

        <div>
          <span>No disponibles</span>

          <strong>
            {{ mesasNoDisponibles }}
          </strong>
        </div>
      </div>

      <!-- CAPACIDAD -->

      <div class="summary-card">
        <div class="summary-icon blue">
          <i class="bi bi-people"></i>
        </div>

        <div>
          <span>Capacidad total</span>

          <strong>
            {{ capacidadTotal }}
          </strong>
        </div>
      </div>
    </div>

    <!-- =================================================
         PANEL
    ================================================== -->

    <div class="mesas-panel">
      <!-- HEADER -->

      <div class="panel-header">
        <div class="panel-title-container">
          <div class="panel-icon">
            <i class="bi bi-table"></i>
          </div>

          <div>
            <h2>Administración de mesas</h2>

            <p>
              {{ mesasFiltradas.length }}
              {{ mesasFiltradas.length === 1 ? 'mesa encontrada' : 'mesas encontradas' }}
            </p>
          </div>
        </div>

        <!-- BUSCADOR -->

        <div class="search-box">
          <i class="bi bi-search"></i>

          <input v-model="busqueda" type="text" placeholder="Buscar mesa..." />

          <button v-if="busqueda" class="clear-search" @click="busqueda = ''">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <!-- =================================================
           FILTROS
      ================================================== -->

      <div class="filters-container">
        <div class="filter-title">
          <i class="bi bi-funnel"></i>

          <span>Filtros</span>
        </div>

        <div class="filter-select">
          <i class="bi bi-toggle-on"></i>

          <select v-model="filtroEstado">
            <option value="">Todas las mesas</option>

            <option value="1">Disponibles</option>

            <option value="0">No disponibles</option>
          </select>
        </div>

        <button v-if="filtroEstado || busqueda" class="clear-filters" @click="limpiarFiltros">
          <i class="bi bi-x-circle"></i>

          Limpiar filtros
        </button>
      </div>

      <!-- =================================================
           CONTENIDO
      ================================================== -->

      <div class="table-container">
        <!-- CARGANDO -->

        <div v-if="cargando" class="loading-state">
          <div class="spinner-border spinner-custom" role="status"></div>

          <p>Cargando mesas...</p>
        </div>

        <!-- TABLA -->

        <table v-else-if="mesasFiltradas.length" class="mesas-table">
          <thead>
            <tr>
              <th class="column-id">ID</th>

              <th>MESA</th>

              <th>CAPACIDAD</th>

              <th>DISPONIBILIDAD</th>

              <th class="column-actions">ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="mesa in mesasFiltradas" :key="mesa.id">
              <!-- ID -->

              <td>
                <span class="id-badge"> #{{ mesa.id }} </span>
              </td>

              <!-- MESA -->

              <td>
                <div class="mesa-info">
                  <div class="mesa-icon">
                    <i class="bi bi-table"></i>
                  </div>

                  <div class="mesa-text">
                    <strong> Mesa {{ mesa.numero }} </strong>

                    <span> Identificador de mesa </span>
                  </div>
                </div>
              </td>

              <!-- CAPACIDAD -->

              <td>
                <div class="capacity-badge">
                  <i class="bi bi-people"></i>

                  <strong>
                    {{ mesa.capacidad }}
                  </strong>

                  <span>
                    {{ Number(mesa.capacidad) === 1 ? 'persona' : 'personas' }}
                  </span>
                </div>
              </td>

              <!-- DISPONIBILIDAD -->

              <td>
                <span
                  v-if="mesa.disponible === true || mesa.disponible === 1"
                  class="status available"
                >
                  <span class="status-dot"></span>

                  Disponible
                </span>

                <span v-else class="status unavailable">
                  <span class="status-dot"></span>

                  No disponible
                </span>
              </td>

              <!-- ACCIONES -->

              <td>
                <div class="action-buttons">
                  <button class="action-btn edit-btn" title="Editar mesa" @click="editar(mesa)">
                    <i class="bi bi-pencil-square"></i>
                  </button>

                  <button
                    class="action-btn delete-btn"
                    title="Eliminar mesa"
                    @click="eliminar(mesa.id)"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- VACÍO -->

        <div v-else class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-table"></i>
          </div>

          <h3>
            {{ busqueda || filtroEstado ? 'No encontramos mesas' : 'Aún no hay mesas registradas' }}
          </h3>

          <p v-if="busqueda || filtroEstado">Intenta cambiar los filtros o la búsqueda.</p>

          <p v-else>Registra la primera mesa para comenzar a organizar el salón.</p>

          <button v-if="!busqueda && !filtroEstado" class="empty-button" @click="nuevo">
            <i class="bi bi-plus-lg"></i>

            Crear mesa
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================
         MODAL
    ================================================== -->

    <div id="modalMesa" class="modal fade" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content custom-modal">
          <!-- HEADER -->

          <div class="custom-modal-header">
            <div class="modal-title-content">
              <div class="modal-title-icon">
                <i :class="id === null ? 'bi bi-plus-lg' : 'bi bi-pencil'"></i>
              </div>

              <div>
                <span>
                  {{ id === null ? 'NUEVO REGISTRO' : 'EDITAR REGISTRO' }}
                </span>

                <h5>
                  {{ id === null ? 'Nueva mesa' : 'Editar mesa' }}
                </h5>
              </div>
            </div>

            <button class="modal-close" data-bs-dismiss="modal">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- BODY -->

          <div class="custom-modal-body">
            <!-- NÚMERO -->

            <div class="form-group-custom">
              <label>
                Número de mesa
                <span>*</span>
              </label>

              <div class="input-container">
                <i class="bi bi-hash"></i>

                <input v-model="numero" type="text" placeholder="Ej. 01" />
              </div>

              <small> Identificador visible de la mesa. </small>
            </div>

            <!-- CAPACIDAD -->

            <div class="form-group-custom">
              <label>
                Capacidad
                <span>*</span>
              </label>

              <div class="input-container">
                <i class="bi bi-people"></i>

                <input v-model="capacidad" type="number" min="1" placeholder="Ej. 4" />
              </div>

              <small> Número máximo de personas. </small>
            </div>

            <!-- ESTADO -->

            <div class="status-form">
              <div>
                <div class="status-form-icon">
                  <i class="bi bi-check-circle"></i>
                </div>

                <div>
                  <strong> Mesa disponible </strong>

                  <span> La mesa podrá utilizarse para nuevos pedidos. </span>
                </div>
              </div>

              <label class="switch">
                <input v-model="disponible" type="checkbox" />

                <span class="slider"></span>
              </label>
            </div>
          </div>

          <!-- FOOTER -->

          <div class="custom-modal-footer">
            <button class="btn-cancelar" data-bs-dismiss="modal">Cancelar</button>

            <button class="btn-guardar" :disabled="guardando" @click="guardar">
              <span v-if="guardando" class="spinner-border spinner-border-sm"></span>

              <i v-else :class="id === null ? 'bi bi-plus-lg' : 'bi bi-check-lg'"></i>

              {{ guardando ? 'Guardando...' : id === null ? 'Crear mesa' : 'Guardar cambios' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* =====================================================
   PÁGINA
===================================================== */

.mesas-page {
  width: 100%;
  color: #f8fafc;
}

/* =====================================================
   CABECERA
===================================================== */

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 30px;
  margin-bottom: 24px;
}

.page-label {
  display: block;
  margin-bottom: 10px;

  color: #ff5a2a;

  font-size: 12px;
  font-weight: 800;
  letter-spacing: 2px;
}

.page-title {
  margin: 0;

  color: #ffffff;

  font-size: 36px;
  font-weight: 750;
  letter-spacing: -1px;
}

.page-description {
  margin: 7px 0 0;

  color: #71839a;

  font-size: 14px;
}

.btn-nuevo {
  height: 46px;

  display: flex;
  align-items: center;

  gap: 9px;

  padding: 0 20px;

  border: 1px solid #ff5a2a;
  border-radius: 12px;

  background: #ff5a2a;

  color: white;

  font-size: 14px;
  font-weight: 650;

  box-shadow: 0 8px 25px rgba(255, 90, 42, 0.18);

  transition: 0.2s ease;
}

.btn-nuevo:hover {
  background: #ff6a3d;

  transform: translateY(-2px);

  box-shadow: 0 12px 30px rgba(255, 90, 42, 0.28);
}

/* =====================================================
   RESUMEN
===================================================== */

.summary-grid {
  display: grid;

  grid-template-columns: repeat(4, minmax(0, 1fr));

  gap: 15px;

  margin-bottom: 20px;
}

.summary-card {
  min-height: 90px;

  display: flex;
  align-items: center;

  gap: 14px;

  padding: 17px;

  background: #111b27;

  border: 1px solid #203044;
  border-radius: 14px;
}

.summary-icon {
  width: 43px;
  height: 43px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 11px;

  font-size: 18px;
}

.summary-icon.orange {
  color: #ff5a2a;

  background: rgba(255, 90, 42, 0.12);
}

.summary-icon.green {
  color: #34d399;

  background: rgba(52, 211, 153, 0.1);
}

.summary-icon.red {
  color: #f87171;

  background: rgba(239, 68, 68, 0.1);
}

.summary-icon.blue {
  color: #60a5fa;

  background: rgba(59, 130, 246, 0.11);
}

.summary-card span {
  display: block;

  margin-bottom: 2px;

  color: #65788f;

  font-size: 11px;
}

.summary-card strong {
  color: #eef3f8;

  font-size: 21px;
  font-weight: 700;
}

/* =====================================================
   PANEL
===================================================== */

.mesas-panel {
  overflow: hidden;

  background: #111b27;

  border: 1px solid #203044;
  border-radius: 17px;

  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.13);
}

.panel-header {
  min-height: 85px;

  display: flex;
  justify-content: space-between;
  align-items: center;

  gap: 25px;

  padding: 20px 24px;

  border-bottom: 1px solid #1e2c3d;
}

.panel-title-container {
  display: flex;
  align-items: center;

  gap: 13px;
}

.panel-icon {
  width: 44px;
  height: 44px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 12px;

  background: rgba(255, 90, 42, 0.12);

  color: #ff5a2a;

  font-size: 18px;
}

.panel-title-container h2 {
  margin: 0 0 4px;

  color: white;

  font-size: 16px;
  font-weight: 700;
}

.panel-title-container p {
  margin: 0;

  color: #62758d;

  font-size: 12px;
}

/* =====================================================
   BUSCADOR
===================================================== */

.search-box {
  width: 290px;
  height: 42px;

  position: relative;

  display: flex;
  align-items: center;

  background: #0b141f;

  border: 1px solid #213247;
  border-radius: 11px;

  transition: 0.2s;
}

.search-box:focus-within {
  border-color: rgba(255, 90, 42, 0.65);

  box-shadow: 0 0 0 3px rgba(255, 90, 42, 0.08);
}

.search-box > i {
  margin-left: 14px;

  color: #63768e;

  font-size: 14px;
}

.search-box input {
  width: 100%;
  height: 100%;

  padding: 0 38px 0 11px;

  border: none;
  outline: none;

  background: transparent;

  color: #dce5ef;

  font-size: 13px;
}

.search-box input::placeholder {
  color: #53657a;
}

.clear-search {
  position: absolute;

  right: 8px;

  width: 27px;
  height: 27px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: none;
  border-radius: 7px;

  background: transparent;

  color: #71839a;
}

/* =====================================================
   FILTROS
===================================================== */

.filters-container {
  min-height: 65px;

  display: flex;
  align-items: center;

  gap: 10px;

  padding: 12px 24px;

  background: #0f1823;

  border-bottom: 1px solid #1e2c3d;
}

.filter-title {
  display: flex;
  align-items: center;

  gap: 7px;

  margin-right: 5px;

  color: #657990;

  font-size: 11px;
  font-weight: 650;
}

.filter-select {
  height: 38px;

  display: flex;
  align-items: center;

  overflow: hidden;

  background: #0b141f;

  border: 1px solid #24364a;
  border-radius: 9px;
}

.filter-select i {
  margin-left: 12px;

  color: #61758c;

  font-size: 12px;
}

.filter-select select {
  height: 100%;

  padding: 0 30px 0 8px;

  border: none;
  outline: none;

  background: #0b141f;

  color: #a5b4c5;

  font-size: 11px;
}

.clear-filters {
  display: flex;
  align-items: center;

  gap: 6px;

  padding: 8px 11px;

  border: none;

  background: transparent;

  color: #74869b;

  font-size: 10px;
}

.clear-filters:hover {
  color: #ff6b3c;
}

/* =====================================================
   TABLA
===================================================== */

.table-container {
  width: 100%;

  overflow-x: auto;
}

.mesas-table {
  width: 100%;

  border-collapse: collapse;
}

.mesas-table thead {
  background: #0d1722;
}

.mesas-table th {
  padding: 14px 18px;

  color: #61748b;

  font-size: 9px;
  font-weight: 750;
  letter-spacing: 1px;

  border-bottom: 1px solid #1d2b3b;

  white-space: nowrap;
}

.mesas-table td {
  padding: 16px 18px;

  vertical-align: middle;

  color: #aab8c8;

  font-size: 12px;

  border-bottom: 1px solid rgba(32, 48, 68, 0.65);
}

.mesas-table tbody tr {
  transition: 0.2s;
}

.mesas-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.018);
}

.mesas-table tbody tr:last-child td {
  border-bottom: none;
}

.column-id {
  width: 80px;
}

.column-actions {
  width: 120px;

  text-align: center;
}

/* =====================================================
   ID
===================================================== */

.id-badge {
  display: inline-flex;

  padding: 5px 8px;

  background: #0c1621;

  border: 1px solid #26374b;
  border-radius: 7px;

  color: #71859d;

  font-family: monospace;

  font-size: 10px;
}

/* =====================================================
   MESA
===================================================== */

.mesa-info {
  min-width: 180px;

  display: flex;
  align-items: center;

  gap: 11px;
}

.mesa-icon {
  width: 39px;
  height: 39px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 10px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 16px;
}

.mesa-text strong {
  display: block;

  color: #e9eef5;

  font-size: 12px;
  font-weight: 650;
}

.mesa-text span {
  display: block;

  margin-top: 3px;

  color: #53677e;

  font-size: 10px;
}

/* =====================================================
   CAPACIDAD
===================================================== */

.capacity-badge {
  display: inline-flex;
  align-items: center;

  gap: 6px;

  padding: 7px 10px;

  border: 1px solid rgba(59, 130, 246, 0.18);

  border-radius: 8px;

  background: rgba(59, 130, 246, 0.07);

  color: #8bbcff;

  font-size: 10px;
}

.capacity-badge i {
  color: #60a5fa;
}

.capacity-badge strong {
  color: #dce9f8;

  font-size: 11px;
}

.capacity-badge span {
  color: #71859b;
}

/* =====================================================
   ESTADO
===================================================== */

.status {
  width: fit-content;

  display: inline-flex;
  align-items: center;

  gap: 6px;

  padding: 6px 9px;

  border-radius: 20px;

  font-size: 10px;
  font-weight: 600;
}

.status-dot {
  width: 6px;
  height: 6px;

  border-radius: 50%;
}

.status.available {
  background: rgba(52, 211, 153, 0.08);

  color: #34d399;

  border: 1px solid rgba(52, 211, 153, 0.16);
}

.status.available .status-dot {
  background: #34d399;

  box-shadow: 0 0 7px rgba(52, 211, 153, 0.6);
}

.status.unavailable {
  background: rgba(239, 68, 68, 0.07);

  color: #f87171;

  border: 1px solid rgba(239, 68, 68, 0.15);
}

.status.unavailable .status-dot {
  background: #f87171;
}

/* =====================================================
   ACCIONES
===================================================== */

.action-buttons {
  display: flex;
  justify-content: center;

  gap: 7px;
}

.action-btn {
  width: 34px;
  height: 34px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  font-size: 12px;

  transition: 0.2s;
}

.edit-btn {
  border: 1px solid rgba(59, 130, 246, 0.22);

  background: rgba(59, 130, 246, 0.08);

  color: #60a5fa;
}

.edit-btn:hover {
  background: rgba(59, 130, 246, 0.17);

  transform: translateY(-1px);
}

.delete-btn {
  border: 1px solid rgba(239, 68, 68, 0.2);

  background: rgba(239, 68, 68, 0.07);

  color: #f87171;
}

.delete-btn:hover {
  background: rgba(239, 68, 68, 0.16);

  transform: translateY(-1px);
}

/* =====================================================
   LOADING / VACÍO
===================================================== */

.loading-state,
.empty-state {
  min-height: 290px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  padding: 45px;

  text-align: center;
}

.spinner-custom {
  width: 28px;
  height: 28px;

  margin-bottom: 15px;

  color: #ff5a2a;
}

.loading-state p {
  color: #71839a;

  font-size: 12px;
}

.empty-icon {
  width: 58px;
  height: 58px;

  display: flex;
  align-items: center;
  justify-content: center;

  margin-bottom: 15px;

  border-radius: 15px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 22px;
}

.empty-state h3 {
  margin-bottom: 7px;

  color: #e6edf5;

  font-size: 16px;
}

.empty-state p {
  color: #63768c;

  font-size: 11px;
}

.empty-button {
  display: flex;
  align-items: center;

  gap: 7px;

  margin-top: 13px;

  padding: 9px 14px;

  border: 1px solid rgba(255, 90, 42, 0.3);

  border-radius: 9px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff6b3c;

  font-size: 11px;
}

/* =====================================================
   MODAL
===================================================== */

.custom-modal {
  overflow: hidden;

  background: #111b27;

  border: 1px solid #26374b;
  border-radius: 18px;

  color: white;

  box-shadow: 0 25px 80px rgba(0, 0, 0, 0.5);
}

.custom-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 20px 23px;

  border-bottom: 1px solid #203044;
}

.modal-title-content {
  display: flex;
  align-items: center;

  gap: 12px;
}

.modal-title-icon {
  width: 40px;
  height: 40px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 10px;

  background: rgba(255, 90, 42, 0.12);

  color: #ff5a2a;
}

.modal-title-content span {
  display: block;

  margin-bottom: 2px;

  color: #ff5a2a;

  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.4px;
}

.modal-title-content h5 {
  margin: 0;

  color: white;

  font-size: 17px;
  font-weight: 700;
}

.modal-close {
  width: 34px;
  height: 34px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: 1px solid #26374a;
  border-radius: 9px;

  background: #0c1621;

  color: #77899e;
}

.custom-modal-body {
  padding: 23px;
}

/* =====================================================
   FORMULARIO
===================================================== */

.form-group-custom {
  margin-bottom: 19px;
}

.form-group-custom label {
  display: block;

  margin-bottom: 8px;

  color: #c5d0dc;

  font-size: 11px;
  font-weight: 600;
}

.form-group-custom label span {
  color: #ff5a2a;
}

.input-container {
  height: 44px;

  display: flex;
  align-items: center;

  border: 1px solid #26374a;
  border-radius: 10px;

  background: #0b141f;

  transition: 0.2s;
}

.input-container:focus-within {
  border-color: rgba(255, 90, 42, 0.65);

  box-shadow: 0 0 0 3px rgba(255, 90, 42, 0.07);
}

.input-container i {
  margin-left: 13px;

  color: #63768d;

  font-size: 12px;
}

.input-container input {
  width: 100%;
  height: 100%;

  padding: 0 13px 0 9px;

  border: none;
  outline: none;

  background: transparent;

  color: white;

  font-size: 12px;
}

.input-container input::placeholder {
  color: #4e6075;
}

.form-group-custom small {
  display: block;

  margin-top: 6px;

  color: #53667c;

  font-size: 9px;
}

/* =====================================================
   SWITCH
===================================================== */

.status-form {
  min-height: 66px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 12px 14px;

  border: 1px solid #223348;
  border-radius: 11px;

  background: #0c1621;
}

.status-form > div {
  display: flex;
  align-items: center;

  gap: 11px;
}

.status-form-icon {
  width: 36px;
  height: 36px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  background: rgba(52, 211, 153, 0.08);

  color: #34d399;
}

.status-form strong {
  display: block;

  color: #dce5ef;

  font-size: 11px;
}

.status-form span {
  display: block;

  margin-top: 2px;

  color: #5c7087;

  font-size: 9px;
}

.switch {
  position: relative;

  width: 42px;
  height: 23px;

  flex-shrink: 0;
}

.switch input {
  width: 0;
  height: 0;

  opacity: 0;
}

.slider {
  position: absolute;

  inset: 0;

  cursor: pointer;

  border-radius: 20px;

  background: #263649;

  transition: 0.25s;
}

.slider::before {
  content: '';

  position: absolute;

  width: 17px;
  height: 17px;

  left: 3px;
  bottom: 3px;

  border-radius: 50%;

  background: #8797a9;

  transition: 0.25s;
}

.switch input:checked + .slider {
  background: #ff5a2a;
}

.switch input:checked + .slider::before {
  transform: translateX(19px);

  background: white;
}

/* =====================================================
   FOOTER MODAL
===================================================== */

.custom-modal-footer {
  display: flex;
  justify-content: flex-end;

  gap: 9px;

  padding: 16px 22px;

  border-top: 1px solid #203044;

  background: #0f1823;
}

.btn-cancelar,
.btn-guardar {
  height: 40px;

  padding: 0 17px;

  border-radius: 9px;

  font-size: 11px;
  font-weight: 650;

  transition: 0.2s;
}

.btn-cancelar {
  border: 1px solid #293a4e;

  background: transparent;

  color: #8596aa;
}

.btn-cancelar:hover {
  background: #172332;

  color: white;
}

.btn-guardar {
  display: flex;
  align-items: center;

  gap: 7px;

  border: 1px solid #ff5a2a;

  background: #ff5a2a;

  color: white;
}

.btn-guardar:hover:not(:disabled) {
  background: #ff6a3d;

  transform: translateY(-1px);
}

.btn-guardar:disabled {
  opacity: 0.6;
}

/* =====================================================
   RESPONSIVE
===================================================== */

@media (max-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .btn-nuevo {
    width: 100%;

    justify-content: center;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .panel-header {
    align-items: stretch;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .filters-container {
    align-items: stretch;
    flex-direction: column;
  }

  .filter-select {
    width: 100%;
  }

  .filter-select select {
    width: 100%;
  }

  .mesas-table {
    min-width: 760px;
  }

  .page-title {
    font-size: 30px;
  }

  .status-form {
    gap: 20px;
  }
}
</style>
