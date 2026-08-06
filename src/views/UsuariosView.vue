<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../services/api'
import { Modal } from 'bootstrap'

const usuarios = ref([])
const cargando = ref(false)

const busqueda = ref('')
const filtroRol = ref('')
const filtroProvider = ref('')

const id = ref(null)
const nombre = ref('')
const apellido = ref('')
const telefono = ref('')
const email = ref('')
const password = ref('')
const rol = ref('cliente')

let modal = null

// ================================
// CARGAR USUARIOS
// ================================
async function cargarUsuarios() {
  cargando.value = true

  try {
    const res = await api.get('/usuarios')
    usuarios.value = res.data
  } catch (error) {
    console.error('Error al cargar usuarios:', error)
  } finally {
    cargando.value = false
  }
}

// ================================
// NUEVO USUARIO
// ================================
function nuevo() {
  id.value = null
  nombre.value = ''
  apellido.value = ''
  telefono.value = ''
  email.value = ''
  password.value = ''
  rol.value = 'cliente'

  modal.show()
}

// ================================
// EDITAR USUARIO
// ================================
function editar(usuario) {
  id.value = usuario.id
  nombre.value = usuario.nombre ?? ''
  apellido.value = usuario.apellido ?? ''
  telefono.value = usuario.telefono ?? ''
  email.value = usuario.email ?? ''
  password.value = ''
  rol.value = usuario.rol ?? 'cliente'

  modal.show()
}

// ================================
// GUARDAR USUARIO
// ================================
async function guardar() {
  if (!nombre.value.trim()) {
    alert('Ingrese el nombre del usuario.')
    return
  }

  if (!email.value.trim()) {
    alert('Ingrese el correo electrónico.')
    return
  }

  if (id.value === null && password.value.length < 6) {
    alert('La contraseña debe tener al menos 6 caracteres.')
    return
  }

  const datos = {
    nombre: nombre.value,
    apellido: apellido.value,
    telefono: telefono.value,
    email: email.value,
    rol: rol.value,
  }

  // En creación la contraseña es obligatoria
  if (id.value === null) {
    datos.password = password.value
  }

  // En edición solo se envía si se escribió
  if (id.value !== null && password.value.trim() !== '') {
    datos.password = password.value
  }

  try {
    if (id.value === null) {
      await api.post('/usuarios', datos)
    } else {
      await api.put('/usuarios/' + id.value, datos)
    }

    modal.hide()
    await cargarUsuarios()
  } catch (error) {
    console.error(error)

    if (error.response?.data?.errors) {
      const errores = error.response.data.errors
      const primerError = Object.values(errores)[0]

      alert(Array.isArray(primerError) ? primerError[0] : primerError)
    } else {
      alert(error.response?.data?.message || 'Ocurrió un error al guardar el usuario.')
    }
  }
}

// ================================
// ELIMINAR
// ================================
async function eliminar(usuario) {
  const nombreUsuario = `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.trim()

  if (!confirm(`¿Seguro que deseas eliminar a ${nombreUsuario || usuario.email}?`)) {
    return
  }

  try {
    await api.delete('/usuarios/' + usuario.id)
    await cargarUsuarios()
  } catch (error) {
    alert(error.response?.data?.message || 'No se pudo eliminar el usuario.')
  }
}

// ================================
// FILTROS
// ================================
const usuariosFiltrados = computed(() => {
  return usuarios.value.filter((usuario) => {
    const texto = busqueda.value.toLowerCase().trim()

    const nombreCompleto = `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.toLowerCase()

    const coincideBusqueda =
      !texto ||
      nombreCompleto.includes(texto) ||
      (usuario.email ?? '').toLowerCase().includes(texto) ||
      (usuario.telefono ?? '').toLowerCase().includes(texto)

    const coincideRol = !filtroRol.value || usuario.rol === filtroRol.value

    const coincideProvider = !filtroProvider.value || usuario.provider === filtroProvider.value

    return coincideBusqueda && coincideRol && coincideProvider
  })
})

// ================================
// ESTADÍSTICAS
// ================================
const totalUsuarios = computed(() => usuarios.value.length)

const totalAdmins = computed(
  () => usuarios.value.filter((usuario) => usuario.rol === 'admin').length,
)

const totalClientes = computed(
  () => usuarios.value.filter((usuario) => usuario.rol === 'cliente').length,
)

const totalGoogle = computed(
  () => usuarios.value.filter((usuario) => usuario.provider === 'google').length,
)

// ================================
// UTILIDADES
// ================================
function iniciales(usuario) {
  const n = usuario.nombre?.charAt(0) ?? ''
  const a = usuario.apellido?.charAt(0) ?? ''

  return (n + a).toUpperCase() || 'U'
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroRol.value = ''
  filtroProvider.value = ''
}

function fotoUsuario(usuario) {
  if (!usuario.foto) return null

  if (usuario.foto.startsWith('http://') || usuario.foto.startsWith('https://')) {
    return usuario.foto
  }

  return `https://restaurant-api-production-bcac.up.railway.app/storage/${usuario.foto}`
}

onMounted(() => {
  cargarUsuarios()

  modal = new Modal(document.getElementById('modalUsuario'))
})
</script>

<template>
  <div class="users-page">
    <!-- ============================= -->
    <!-- ENCABEZADO -->
    <!-- ============================= -->

    <div class="page-heading">
      <div>
        <div class="section-label">
          <i class="bi bi-people"></i>
          ADMINISTRACIÓN
        </div>

        <h1>
          Gestión de
          <span>Usuarios</span>
        </h1>

        <p>Administra las cuentas, roles y accesos registrados en RestaurantPro.</p>
      </div>

      <button class="new-user-btn" @click="nuevo">
        <i class="bi bi-person-plus"></i>
        Nuevo usuario
      </button>
    </div>

    <!-- ============================= -->
    <!-- ESTADÍSTICAS -->
    <!-- ============================= -->

    <div class="stats-grid">
      <div class="stat-box">
        <div class="stat-top">
          <div class="stat-icon blue">
            <i class="bi bi-people"></i>
          </div>

          <span class="stat-label">TOTAL</span>
        </div>

        <strong>{{ totalUsuarios }}</strong>

        <p>Usuarios registrados</p>
      </div>

      <div class="stat-box">
        <div class="stat-top">
          <div class="stat-icon orange">
            <i class="bi bi-shield-check"></i>
          </div>

          <span class="stat-label">ADMINISTRADORES</span>
        </div>

        <strong>{{ totalAdmins }}</strong>

        <p>Acceso administrativo</p>
      </div>

      <div class="stat-box">
        <div class="stat-top">
          <div class="stat-icon green">
            <i class="bi bi-person-check"></i>
          </div>

          <span class="stat-label">CLIENTES</span>
        </div>

        <strong>{{ totalClientes }}</strong>

        <p>Clientes registrados</p>
      </div>

      <div class="stat-box">
        <div class="stat-top">
          <div class="stat-icon purple">
            <i class="bi bi-google"></i>
          </div>

          <span class="stat-label">GOOGLE</span>
        </div>

        <strong>{{ totalGoogle }}</strong>

        <p>Cuentas vinculadas</p>
      </div>
    </div>

    <!-- ============================= -->
    <!-- CONTENEDOR -->
    <!-- ============================= -->

    <div class="users-panel">
      <div class="panel-header">
        <div>
          <h3>Usuarios registrados</h3>

          <p>
            {{ usuariosFiltrados.length }}
            registros encontrados
          </p>
        </div>

        <button class="refresh-btn" @click="cargarUsuarios" title="Actualizar">
          <i class="bi bi-arrow-clockwise"></i>
        </button>
      </div>

      <!-- FILTROS -->

      <div class="filters">
        <div class="search-box">
          <i class="bi bi-search"></i>

          <input
            v-model="busqueda"
            type="text"
            placeholder="Buscar por nombre, correo o teléfono..."
          />
        </div>

        <select v-model="filtroRol">
          <option value="">Todos los roles</option>
          <option value="admin">Administrador</option>
          <option value="cliente">Cliente</option>
        </select>

        <select v-model="filtroProvider">
          <option value="">Todos los accesos</option>
          <option value="local">Correo y contraseña</option>
          <option value="google">Google</option>
        </select>

        <button
          v-if="busqueda || filtroRol || filtroProvider"
          class="clear-btn"
          @click="limpiarFiltros"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <!-- ============================= -->
      <!-- TABLA -->
      <!-- ============================= -->

      <div class="table-wrapper">
        <table class="users-table">
          <thead>
            <tr>
              <th>USUARIO</th>
              <th>CONTACTO</th>
              <th>ACCESO</th>
              <th>ROL</th>
              <th>ESTADO</th>
              <th class="actions-column">ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="usuario in usuariosFiltrados" :key="usuario.id">
              <!-- USUARIO -->

              <td>
                <div class="user-info">
                  <div class="avatar">
                    <img v-if="fotoUsuario(usuario)" :src="fotoUsuario(usuario)" alt="Usuario" />

                    <span v-else>
                      {{ iniciales(usuario) }}
                    </span>
                  </div>

                  <div>
                    <strong>
                      {{ usuario.nombre }}
                      {{ usuario.apellido }}
                    </strong>

                    <small> ID #{{ usuario.id }} </small>
                  </div>
                </div>
              </td>

              <!-- CONTACTO -->

              <td>
                <div class="contact-info">
                  <span>
                    <i class="bi bi-envelope"></i>
                    {{ usuario.email }}
                  </span>

                  <small>
                    <i class="bi bi-telephone"></i>

                    {{ usuario.telefono || 'Sin teléfono' }}
                  </small>
                </div>
              </td>

              <!-- PROVIDER -->

              <td>
                <span v-if="usuario.provider === 'google'" class="provider-badge google">
                  <i class="bi bi-google"></i>
                  Google
                </span>

                <span v-else class="provider-badge local">
                  <i class="bi bi-envelope-check"></i>
                  Local
                </span>
              </td>

              <!-- ROL -->

              <td>
                <span :class="['role-badge', usuario.rol === 'admin' ? 'admin' : 'client']">
                  <i :class="usuario.rol === 'admin' ? 'bi bi-shield-check' : 'bi bi-person'"></i>

                  {{ usuario.rol === 'admin' ? 'Administrador' : 'Cliente' }}
                </span>
              </td>

              <!-- ESTADO -->

              <td>
                <span class="status-active">
                  <span></span>
                  Activo
                </span>
              </td>

              <!-- ACCIONES -->

              <td>
                <div class="action-buttons">
                  <button class="action-btn edit" @click="editar(usuario)" title="Editar usuario">
                    <i class="bi bi-pencil"></i>
                  </button>

                  <button
                    class="action-btn delete"
                    @click="eliminar(usuario)"
                    title="Eliminar usuario"
                  >
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- CARGANDO -->

        <div v-if="cargando" class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-arrow-repeat"></i>
          </div>

          <h4>Cargando usuarios...</h4>
        </div>

        <!-- VACÍO -->

        <div v-else-if="usuariosFiltrados.length === 0" class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-people"></i>
          </div>

          <h4>No se encontraron usuarios</h4>

          <p>No existen registros que coincidan con los filtros.</p>
        </div>
      </div>
    </div>
  </div>

  <!-- ===================================== -->
  <!-- MODAL -->
  <!-- ===================================== -->

  <div class="modal fade" id="modalUsuario" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content user-modal">
        <div class="modal-header-custom">
          <div class="modal-title-area">
            <div class="modal-icon">
              <i :class="id === null ? 'bi bi-person-plus' : 'bi bi-pencil-square'"></i>
            </div>

            <div>
              <h4>
                {{ id === null ? 'Nuevo usuario' : 'Editar usuario' }}
              </h4>

              <p>
                {{
                  id === null
                    ? 'Registra una nueva cuenta en RestaurantPro.'
                    : 'Actualiza la información del usuario.'
                }}
              </p>
            </div>
          </div>

          <button type="button" class="modal-close" data-bs-dismiss="modal">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="modal-body-custom">
          <div class="form-row">
            <div class="form-group-custom">
              <label>
                Nombre
                <span>*</span>
              </label>

              <div class="input-box">
                <i class="bi bi-person"></i>

                <input v-model="nombre" type="text" placeholder="Ej. Edson" />
              </div>
            </div>

            <div class="form-group-custom">
              <label>Apellido</label>

              <div class="input-box">
                <i class="bi bi-person"></i>

                <input v-model="apellido" type="text" placeholder="Ej. Mamani" />
              </div>
            </div>
          </div>

          <div class="form-group-custom">
            <label>
              Correo electrónico
              <span>*</span>
            </label>

            <div class="input-box">
              <i class="bi bi-envelope"></i>

              <input v-model="email" type="email" placeholder="usuario@correo.com" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group-custom">
              <label>Teléfono</label>

              <div class="input-box">
                <i class="bi bi-telephone"></i>

                <input v-model="telefono" type="text" placeholder="999 999 999" />
              </div>
            </div>

            <div class="form-group-custom">
              <label>
                Rol
                <span>*</span>
              </label>

              <div class="input-box">
                <i class="bi bi-shield"></i>

                <select v-model="rol">
                  <option value="cliente">Cliente</option>

                  <option value="admin">Administrador</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-group-custom">
            <label>
              Contraseña
              <span v-if="id === null">*</span>
            </label>

            <div class="input-box">
              <i class="bi bi-lock"></i>

              <input
                v-model="password"
                type="password"
                :placeholder="
                  id === null ? 'Mínimo 6 caracteres' : 'Dejar vacío para mantener la actual'
                "
              />
            </div>

            <small v-if="id !== null" class="password-help">
              <i class="bi bi-info-circle"></i>
              Solo escribe una contraseña si deseas cambiarla.
            </small>
          </div>
        </div>

        <div class="modal-footer-custom">
          <button type="button" class="cancel-btn" data-bs-dismiss="modal">Cancelar</button>

          <button type="button" class="save-btn" @click="guardar">
            <i :class="id === null ? 'bi bi-person-plus' : 'bi bi-check-lg'"></i>

            {{ id === null ? 'Crear usuario' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.users-page {
  width: 100%;
  padding-bottom: 40px;
  color: #f8fafc;
}

/* =========================
   ENCABEZADO
========================= */

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 30px;
  margin-bottom: 30px;
}

.section-label {
  color: #ff5a2a;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 12px;
}

.section-label i {
  margin-right: 7px;
}

.page-heading h1 {
  font-size: 36px;
  font-weight: 800;
  margin: 0;
  letter-spacing: -1px;
}

.page-heading h1 span {
  color: #ff5a2a;
}

.page-heading p {
  color: #7186a1;
  margin: 8px 0 0;
  font-size: 15px;
}

.new-user-btn {
  border: none;
  background: #ff5729;
  color: white;
  height: 49px;
  padding: 0 24px;
  border-radius: 13px;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 9px;
  box-shadow: 0 8px 25px rgba(255, 87, 41, 0.18);
  transition: 0.25s;
}

.new-user-btn:hover {
  background: #ff6a3e;
  transform: translateY(-2px);
}

/* =========================
   ESTADÍSTICAS
========================= */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  margin-bottom: 24px;
}

.stat-box {
  background: #111d29;
  border: 1px solid #1e3040;
  border-radius: 17px;
  padding: 22px;
  min-height: 165px;
  transition: 0.25s;
}

.stat-box:hover {
  transform: translateY(-3px);
  border-color: #2b4053;
}

.stat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-icon {
  width: 43px;
  height: 43px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
}

.stat-icon.blue {
  color: #60a5fa;
  background: rgba(59, 130, 246, 0.12);
}

.stat-icon.orange {
  color: #ff642f;
  background: rgba(255, 90, 42, 0.13);
}

.stat-icon.green {
  color: #34d399;
  background: rgba(16, 185, 129, 0.12);
}

.stat-icon.purple {
  color: #a78bfa;
  background: rgba(139, 92, 246, 0.13);
}

.stat-label {
  font-size: 9px;
  letter-spacing: 1.5px;
  font-weight: 800;
  color: #5e7895;
}

.stat-box strong {
  display: block;
  font-size: 30px;
  margin-top: 19px;
  line-height: 1;
}

.stat-box p {
  color: #58718e;
  margin: 11px 0 0;
  font-size: 12px;
}

/* =========================
   PANEL
========================= */

.users-panel {
  background: #101c28;
  border: 1px solid #1d3040;
  border-radius: 18px;
  overflow: hidden;
}

.panel-header {
  padding: 20px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #1c2d3b;
}

.panel-header h3 {
  font-size: 16px;
  font-weight: 750;
  margin: 0;
}

.panel-header p {
  color: #55708e;
  font-size: 11px;
  margin: 4px 0 0;
}

.refresh-btn {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid #274058;
  background: #0c1722;
  color: #6f8daa;
  transition: 0.2s;
}

.refresh-btn:hover {
  color: #ff5a2a;
  border-color: #ff5a2a;
}

/* =========================
   FILTROS
========================= */

.filters {
  padding: 15px 22px;
  display: flex;
  gap: 10px;
  border-bottom: 1px solid #1c2d3b;
}

.search-box {
  height: 43px;
  flex: 1;
  border: 1px solid #263c4e;
  border-radius: 10px;
  background: #0c1722;
  display: flex;
  align-items: center;
  padding: 0 13px;
}

.search-box i {
  color: #617b94;
  margin-right: 10px;
}

.search-box input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #dce7f1;
  font-size: 12px;
}

.search-box input::placeholder {
  color: #52677c;
}

.filters select {
  min-width: 180px;
  height: 43px;
  border: 1px solid #263c4e;
  background: #0c1722;
  color: #c7d4df;
  border-radius: 10px;
  padding: 0 13px;
  outline: none;
  font-size: 12px;
}

.clear-btn {
  width: 43px;
  border-radius: 10px;
  border: 1px solid #55302a;
  color: #ff6840;
  background: rgba(255, 87, 41, 0.08);
}

/* =========================
   TABLA
========================= */

.table-wrapper {
  overflow-x: auto;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table thead {
  background: #0d1924;
}

.users-table th {
  padding: 15px 16px;
  color: #587593;
  font-size: 9px;
  letter-spacing: 1.2px;
  font-weight: 800;
  border-bottom: 1px solid #203242;
  white-space: nowrap;
}

.users-table td {
  padding: 16px;
  border-bottom: 1px solid #192b39;
  color: #b8c8d6;
  font-size: 12px;
  vertical-align: middle;
}

.users-table tbody tr {
  transition: 0.2s;
}

.users-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.015);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 11px;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  background: linear-gradient(135deg, #ff5729, #7c2d12);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: white;
  font-weight: 800;
  flex-shrink: 0;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-info strong {
  display: block;
  color: #edf4fa;
  font-size: 12px;
  font-weight: 700;
}

.user-info small {
  display: block;
  color: #506b85;
  margin-top: 3px;
  font-size: 10px;
}

.contact-info span,
.contact-info small {
  display: block;
}

.contact-info span {
  color: #b5c5d4;
}

.contact-info small {
  color: #58718b;
  margin-top: 5px;
}

.contact-info i {
  width: 16px;
  margin-right: 5px;
}

.provider-badge,
.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 700;
}

.provider-badge.google {
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.1);
}

.provider-badge.local {
  color: #a5b4c5;
  background: rgba(148, 163, 184, 0.08);
}

.role-badge.admin {
  color: #ff7048;
  background: rgba(255, 87, 41, 0.11);
}

.role-badge.client {
  color: #4ade80;
  background: rgba(34, 197, 94, 0.09);
}

.status-active {
  color: #34d399;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 7px;
}

.status-active span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.5);
}

.actions-column {
  text-align: right;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
}

.action-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid;
  background: transparent;
  transition: 0.2s;
}

.action-btn.edit {
  color: #f59e0b;
  border-color: rgba(245, 158, 11, 0.25);
}

.action-btn.edit:hover {
  background: rgba(245, 158, 11, 0.1);
}

.action-btn.delete {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.25);
}

.action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.1);
}

/* =========================
   ESTADO VACÍO
========================= */

.empty-state {
  min-height: 250px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #607b96;
}

.empty-icon {
  width: 58px;
  height: 58px;
  border: 1px solid #294258;
  border-radius: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  margin-bottom: 13px;
}

.empty-state h4 {
  color: #dce6ef;
  font-size: 14px;
}

.empty-state p {
  font-size: 11px;
}

/* =========================
   MODAL
========================= */

.user-modal {
  background: #101b26;
  color: white;
  border: 1px solid #263a4a;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 25px 80px rgba(0, 0, 0, 0.55);
}

.modal-header-custom {
  padding: 21px 23px;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #20313f;
}

.modal-title-area {
  display: flex;
  align-items: center;
  gap: 13px;
}

.modal-icon {
  width: 43px;
  height: 43px;
  border-radius: 11px;
  background: rgba(255, 87, 41, 0.12);
  color: #ff5a2a;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.modal-title-area h4 {
  font-size: 16px;
  margin: 0;
  font-weight: 750;
}

.modal-title-area p {
  color: #647d95;
  font-size: 10px;
  margin: 4px 0 0;
}

.modal-close {
  border: none;
  background: transparent;
  color: #71879b;
  font-size: 17px;
}

.modal-body-custom {
  padding: 23px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 13px;
}

.form-group-custom {
  margin-bottom: 16px;
}

.form-group-custom label {
  display: block;
  color: #9fb0bf;
  font-size: 11px;
  font-weight: 650;
  margin-bottom: 7px;
}

.form-group-custom label span {
  color: #ff5a2a;
}

.input-box {
  min-height: 44px;
  border: 1px solid #263d4f;
  border-radius: 10px;
  background: #0b1620;
  display: flex;
  align-items: center;
  padding: 0 12px;
  transition: 0.2s;
}

.input-box:focus-within {
  border-color: #ff5a2a;
  box-shadow: 0 0 0 3px rgba(255, 87, 41, 0.06);
}

.input-box i {
  color: #5d7891;
  margin-right: 10px;
}

.input-box input,
.input-box select {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #dce7ef;
  font-size: 12px;
  min-height: 42px;
}

.input-box select option {
  background: #101b26;
}

.input-box input::placeholder {
  color: #506477;
}

.password-help {
  display: block;
  color: #5f7890;
  margin-top: 7px;
  font-size: 10px;
}

.modal-footer-custom {
  padding: 17px 23px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid #20313f;
  background: #0d1822;
}

.cancel-btn,
.save-btn {
  height: 42px;
  padding: 0 19px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
}

.cancel-btn {
  border: 1px solid #2b4050;
  background: transparent;
  color: #93a7b8;
}

.save-btn {
  border: none;
  background: #ff5729;
  color: white;
  display: flex;
  align-items: center;
  gap: 7px;
}

.save-btn:hover {
  background: #ff6b42;
}

/* =========================
   RESPONSIVE
========================= */

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .filters {
    flex-wrap: wrap;
  }

  .search-box {
    flex-basis: 100%;
  }
}

@media (max-width: 700px) {
  .page-heading {
    flex-direction: column;
    align-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .new-user-btn {
    width: 100%;
    justify-content: center;
  }

  .filters select {
    width: 100%;
  }

  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
