<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'
import { Modal } from 'bootstrap'

const categorias = ref([])

const id = ref(null)
const nombre = ref('')
const descripcion = ref('')

const busqueda = ref('')
const cargando = ref(false)
const guardando = ref(false)

let modal = null

const categoriasFiltradas = computed(() => {
  const texto = busqueda.value.toLowerCase().trim()

  if (!texto) {
    return categorias.value
  }

  return categorias.value.filter((categoria) => {
    const nombreCategoria = categoria.nombre?.toLowerCase() || ''
    const descripcionCategoria = categoria.descripcion?.toLowerCase() || ''

    return nombreCategoria.includes(texto) || descripcionCategoria.includes(texto)
  })
})

async function cargarCategorias() {
  cargando.value = true

  try {
    const res = await api.get('/categorias')
    categorias.value = res.data
  } catch (error) {
    console.error('Error al cargar categorías:', error)
  } finally {
    cargando.value = false
  }
}

function nuevo() {
  id.value = null
  nombre.value = ''
  descripcion.value = ''

  modal.show()
}

function editar(categoria) {
  id.value = categoria.id
  nombre.value = categoria.nombre
  descripcion.value = categoria.descripcion || ''

  modal.show()
}

async function guardar() {
  if (!nombre.value.trim()) {
    alert('Ingresa el nombre de la categoría.')
    return
  }

  guardando.value = true

  try {
    const datos = {
      nombre: nombre.value.trim(),
      descripcion: descripcion.value.trim(),
    }

    if (id.value === null) {
      await api.post('/categorias', datos)
    } else {
      await api.put('/categorias/' + id.value, datos)
    }

    modal.hide()

    await cargarCategorias()
  } catch (error) {
    console.error('Error al guardar categoría:', error)

    if (error.response?.data?.message) {
      alert(error.response.data.message)
    } else {
      alert('No se pudo guardar la categoría.')
    }
  } finally {
    guardando.value = false
  }
}

async function eliminar(categoriaId) {
  const confirmar = confirm(
    '¿Estás seguro de eliminar esta categoría? Esta acción no se puede deshacer.',
  )

  if (!confirmar) return

  try {
    await api.delete('/categorias/' + categoriaId)

    await cargarCategorias()
  } catch (error) {
    console.error('Error al eliminar categoría:', error)

    alert('No se pudo eliminar la categoría.')
  }
}

onMounted(() => {
  cargarCategorias()

  modal = new Modal(document.getElementById('modalCategoria'))
})
</script>

<template>
  <div class="categorias-page">
    <!-- CABECERA -->
    <div class="page-header">
      <div>
        <span class="page-label">GESTIÓN DEL MENÚ</span>

        <h1 class="page-title">Categorías</h1>

        <p class="page-description">
          Organiza y administra las categorías disponibles en RestaurantPro.
        </p>
      </div>

      <button class="btn-nueva" @click="nuevo">
        <i class="bi bi-plus-lg"></i>
        <span>Nueva categoría</span>
      </button>
    </div>

    <!-- TARJETA PRINCIPAL -->
    <div class="categories-panel">
      <!-- CABECERA DE LA TARJETA -->
      <div class="panel-header">
        <div class="panel-title-container">
          <div class="panel-icon">
            <i class="bi bi-grid"></i>
          </div>

          <div>
            <h2>Listado de categorías</h2>

            <p>
              {{ categorias.length }}
              {{ categorias.length === 1 ? 'categoría registrada' : 'categorías registradas' }}
            </p>
          </div>
        </div>

        <!-- BUSCADOR -->
        <div class="search-box">
          <i class="bi bi-search"></i>

          <input v-model="busqueda" type="text" placeholder="Buscar categoría..." />

          <button v-if="busqueda" class="clear-search" @click="busqueda = ''">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <!-- TABLA -->
      <div class="table-container">
        <!-- CARGANDO -->
        <div v-if="cargando" class="loading-state">
          <div class="spinner-border spinner-custom" role="status"></div>

          <p>Cargando categorías...</p>
        </div>

        <table v-else-if="categoriasFiltradas.length" class="categories-table">
          <thead>
            <tr>
              <th class="column-id">ID</th>
              <th>CATEGORÍA</th>
              <th>DESCRIPCIÓN</th>
              <th class="column-actions">ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="categoria in categoriasFiltradas" :key="categoria.id">
              <td>
                <span class="id-badge"> #{{ categoria.id }} </span>
              </td>

              <td>
                <div class="category-info">
                  <div class="category-icon">
                    <i class="bi bi-tag"></i>
                  </div>

                  <div>
                    <strong>{{ categoria.nombre }}</strong>

                    <span>Categoría del menú</span>
                  </div>
                </div>
              </td>

              <td>
                <p v-if="categoria.descripcion" class="description-text">
                  {{ categoria.descripcion }}
                </p>

                <span v-else class="no-description"> Sin descripción </span>
              </td>

              <td>
                <div class="action-buttons">
                  <button
                    class="action-btn edit-btn"
                    title="Editar categoría"
                    @click="editar(categoria)"
                  >
                    <i class="bi bi-pencil-square"></i>
                  </button>

                  <button
                    class="action-btn delete-btn"
                    title="Eliminar categoría"
                    @click="eliminar(categoria.id)"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- SIN RESULTADOS -->
        <div v-else class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-grid"></i>
          </div>

          <h3>
            {{ busqueda ? 'No encontramos resultados' : 'Aún no hay categorías' }}
          </h3>

          <p v-if="busqueda">
            No existe ninguna categoría que coincida con
            <strong>"{{ busqueda }}"</strong>.
          </p>

          <p v-else>Crea tu primera categoría para comenzar a organizar el menú.</p>

          <button v-if="!busqueda" class="empty-button" @click="nuevo">
            <i class="bi bi-plus-lg"></i>
            Crear categoría
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL -->
    <div id="modalCategoria" class="modal fade" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content custom-modal">
          <!-- MODAL HEADER -->
          <div class="modal-header custom-modal-header">
            <div class="modal-title-content">
              <div class="modal-title-icon">
                <i :class="id === null ? 'bi bi-plus-lg' : 'bi bi-pencil'"></i>
              </div>

              <div>
                <span>
                  {{ id === null ? 'NUEVO REGISTRO' : 'EDITAR REGISTRO' }}
                </span>

                <h5 class="modal-title">
                  {{ id === null ? 'Nueva categoría' : 'Editar categoría' }}
                </h5>
              </div>
            </div>

            <button type="button" class="modal-close" data-bs-dismiss="modal">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- MODAL BODY -->
          <div class="modal-body custom-modal-body">
            <div class="form-group-custom">
              <label>
                Nombre de la categoría
                <span>*</span>
              </label>

              <div class="input-container">
                <i class="bi bi-tag"></i>

                <input
                  v-model="nombre"
                  type="text"
                  placeholder="Ej. Bebidas"
                  maxlength="100"
                  @keyup.enter="guardar"
                />
              </div>

              <small> Utiliza un nombre corto y fácil de identificar. </small>
            </div>

            <div class="form-group-custom">
              <label> Descripción </label>

              <div class="textarea-container">
                <textarea
                  v-model="descripcion"
                  rows="4"
                  placeholder="Describe brevemente esta categoría..."
                ></textarea>
              </div>

              <small> La descripción es opcional. </small>
            </div>
          </div>

          <!-- MODAL FOOTER -->
          <div class="modal-footer custom-modal-footer">
            <button type="button" class="btn-cancelar" data-bs-dismiss="modal">Cancelar</button>

            <button type="button" class="btn-guardar" :disabled="guardando" @click="guardar">
              <span v-if="guardando" class="spinner-border spinner-border-sm"></span>

              <i v-else :class="id === null ? 'bi bi-plus-lg' : 'bi bi-check-lg'"></i>

              {{ guardando ? 'Guardando...' : id === null ? 'Crear categoría' : 'Guardar cambios' }}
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

.categorias-page {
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

  margin-bottom: 30px;
}

.page-label {
  display: block;

  color: #ff5a2a;

  font-size: 12px;
  font-weight: 800;

  letter-spacing: 2px;

  margin-bottom: 10px;
}

.page-title {
  margin: 0;

  color: #ffffff;

  font-size: 36px;
  font-weight: 750;

  letter-spacing: -1px;
}

.page-description {
  color: #71839a;

  font-size: 14px;

  margin: 7px 0 0;
}

.btn-nueva {
  display: flex;
  align-items: center;
  gap: 9px;

  height: 46px;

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

.btn-nueva:hover {
  background: #ff6a3d;

  transform: translateY(-2px);

  box-shadow: 0 12px 30px rgba(255, 90, 42, 0.28);
}

/* =====================================================
   PANEL
===================================================== */

.categories-panel {
  overflow: hidden;

  background: #111b27;

  border: 1px solid #203044;
  border-radius: 17px;

  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.13);
}

.panel-header {
  min-height: 88px;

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

  flex-shrink: 0;

  border-radius: 12px;

  background: rgba(255, 90, 42, 0.12);

  color: #ff5a2a;

  font-size: 19px;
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
  width: 280px;
  height: 42px;

  display: flex;
  align-items: center;

  position: relative;

  background: #0b141f;

  border: 1px solid #213247;
  border-radius: 11px;

  transition: 0.2s ease;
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

.clear-search:hover {
  background: #182433;

  color: white;
}

/* =====================================================
   TABLA
===================================================== */

.table-container {
  width: 100%;

  overflow-x: auto;
}

.categories-table {
  width: 100%;

  border-collapse: collapse;
}

.categories-table thead {
  background: #0d1722;
}

.categories-table th {
  padding: 15px 22px;

  color: #61748b;

  font-size: 10px;
  font-weight: 750;

  letter-spacing: 1.1px;

  border-bottom: 1px solid #1d2b3b;
}

.categories-table td {
  padding: 17px 22px;

  vertical-align: middle;

  color: #b3c0cf;

  font-size: 13px;

  border-bottom: 1px solid rgba(32, 48, 68, 0.65);
}

.categories-table tbody tr {
  transition: 0.2s ease;
}

.categories-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.018);
}

.categories-table tbody tr:last-child td {
  border-bottom: none;
}

.column-id {
  width: 95px;
}

.column-actions {
  width: 135px;

  text-align: center;
}

/* ID */

.id-badge {
  display: inline-flex;

  padding: 5px 9px;

  border: 1px solid #26374b;
  border-radius: 7px;

  background: #0c1621;

  color: #71859d;

  font-family: monospace;

  font-size: 11px;
}

/* CATEGORÍA */

.category-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.category-icon {
  width: 38px;
  height: 38px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 10px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 16px;
}

.category-info strong {
  display: block;

  color: #e9eef5;

  font-size: 13px;
  font-weight: 650;
}

.category-info span {
  display: block;

  margin-top: 3px;

  color: #53677e;

  font-size: 10px;
}

.description-text {
  max-width: 520px;

  margin: 0;

  color: #8293a8;

  line-height: 1.5;
}

.no-description {
  color: #4e6074;

  font-size: 12px;
  font-style: italic;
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

  font-size: 13px;

  transition: 0.2s ease;
}

.edit-btn {
  border: 1px solid rgba(59, 130, 246, 0.22);

  background: rgba(59, 130, 246, 0.08);

  color: #60a5fa;
}

.edit-btn:hover {
  background: rgba(59, 130, 246, 0.17);

  border-color: rgba(59, 130, 246, 0.4);

  transform: translateY(-1px);
}

.delete-btn {
  border: 1px solid rgba(239, 68, 68, 0.2);

  background: rgba(239, 68, 68, 0.07);

  color: #f87171;
}

.delete-btn:hover {
  background: rgba(239, 68, 68, 0.16);

  border-color: rgba(239, 68, 68, 0.38);

  transform: translateY(-1px);
}

/* =====================================================
   CARGANDO / VACÍO
===================================================== */

.loading-state,
.empty-state {
  min-height: 320px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  padding: 50px;

  text-align: center;
}

.spinner-custom {
  width: 28px;
  height: 28px;

  color: #ff5a2a;

  margin-bottom: 16px;
}

.loading-state p {
  color: #71839a;

  font-size: 13px;
}

.empty-icon {
  width: 58px;
  height: 58px;

  display: flex;
  align-items: center;
  justify-content: center;

  margin-bottom: 16px;

  border-radius: 15px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 23px;
}

.empty-state h3 {
  margin-bottom: 7px;

  color: #e6edf5;

  font-size: 17px;
}

.empty-state p {
  max-width: 390px;

  margin: 0;

  color: #63768c;

  font-size: 12px;
}

.empty-state strong {
  color: #aebdcd;
}

.empty-button {
  display: flex;
  align-items: center;
  gap: 7px;

  margin-top: 20px;

  padding: 9px 15px;

  border: 1px solid rgba(255, 90, 42, 0.3);
  border-radius: 9px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff6b3c;

  font-size: 12px;
  font-weight: 600;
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

  padding: 20px 22px;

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

  transition: 0.2s;
}

.modal-close:hover {
  color: white;

  border-color: #3a4c62;
}

.custom-modal-body {
  padding: 23px;
}

.form-group-custom {
  margin-bottom: 21px;
}

.form-group-custom:last-child {
  margin-bottom: 0;
}

.form-group-custom label {
  display: block;

  margin-bottom: 8px;

  color: #c5d0dc;

  font-size: 12px;
  font-weight: 600;
}

.form-group-custom label span {
  color: #ff5a2a;
}

.input-container {
  height: 45px;

  display: flex;
  align-items: center;

  border: 1px solid #26374a;
  border-radius: 10px;

  background: #0b141f;

  transition: 0.2s;
}

.input-container:focus-within,
.textarea-container:focus-within {
  border-color: rgba(255, 90, 42, 0.65);

  box-shadow: 0 0 0 3px rgba(255, 90, 42, 0.07);
}

.input-container i {
  margin-left: 14px;

  color: #63768d;
}

.input-container input {
  width: 100%;
  height: 100%;

  padding: 0 14px 0 10px;

  border: none;
  outline: none;

  background: transparent;

  color: white;

  font-size: 13px;
}

.input-container input::placeholder,
.textarea-container textarea::placeholder {
  color: #4e6075;
}

.textarea-container {
  overflow: hidden;

  border: 1px solid #26374a;
  border-radius: 10px;

  background: #0b141f;

  transition: 0.2s;
}

.textarea-container textarea {
  width: 100%;

  padding: 13px 14px;

  resize: none;

  border: none;
  outline: none;

  background: transparent;

  color: white;

  font-size: 13px;
}

.form-group-custom small {
  display: block;

  margin-top: 6px;

  color: #53667c;

  font-size: 10px;
}

/* =====================================================
   FOOTER MODAL
===================================================== */

.custom-modal-footer {
  padding: 16px 22px;

  border-top: 1px solid #203044;

  background: #0f1823;
}

.btn-cancelar,
.btn-guardar {
  height: 40px;

  padding: 0 17px;

  border-radius: 9px;

  font-size: 12px;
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
  opacity: 0.65;

  cursor: not-allowed;
}

/* =====================================================
   RESPONSIVE
===================================================== */

@media (max-width: 768px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .btn-nueva {
    width: 100%;

    justify-content: center;
  }

  .panel-header {
    align-items: stretch;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .page-title {
    font-size: 30px;
  }

  .categories-table {
    min-width: 750px;
  }
}
</style>
