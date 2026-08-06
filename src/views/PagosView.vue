<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'

const pagos = ref([])
const pedidos = ref([])

const mostrarFormulario = ref(false)
const editando = ref(false)
const idEditar = ref(null)
const cargando = ref(false)
const guardando = ref(false)

const busqueda = ref('')
const filtroMetodo = ref('')
const filtroEstado = ref('')

const pago = ref({
  pedido_id: '',
  metodo: 'Efectivo',
  estado: 'Pendiente',
  monto: '',
  fecha_pago: '',
})

/* =========================
   CARGAR DATOS
========================= */

async function cargarPagos() {
  cargando.value = true

  try {
    const res = await api.get('/pagos')
    pagos.value = res.data
  } catch (error) {
    console.error('Error al cargar pagos:', error)
  } finally {
    cargando.value = false
  }
}

async function cargarPedidos() {
  try {
    const res = await api.get('/pedidos')
    pedidos.value = res.data
  } catch (error) {
    console.error('Error al cargar pedidos:', error)
  }
}

/* =========================
   FORMULARIO
========================= */

function nuevoPago() {
  editando.value = false
  idEditar.value = null

  pago.value = {
    pedido_id: '',
    metodo: 'Efectivo',
    estado: 'Pendiente',
    monto: '',
    fecha_pago: '',
  }

  mostrarFormulario.value = true
}

function cancelarFormulario() {
  mostrarFormulario.value = false
  editando.value = false
  idEditar.value = null
}

function editarPago(item) {
  editando.value = true
  idEditar.value = item.id

  pago.value = {
    pedido_id: item.pedido_id,
    metodo: item.metodo,
    estado: item.estado,
    monto: item.monto,
    fecha_pago: prepararFechaInput(item.fecha_pago),
  }

  mostrarFormulario.value = true

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}

async function guardarPago() {
  if (!pago.value.pedido_id) {
    alert('Seleccione un pedido.')
    return
  }

  if (pago.value.monto === '' || Number(pago.value.monto) <= 0) {
    alert('Ingrese un monto válido.')
    return
  }

  guardando.value = true

  try {
    if (editando.value) {
      await api.put('/pagos/' + idEditar.value, pago.value)
    } else {
      await api.post('/pagos', pago.value)
    }

    cancelarFormulario()
    await cargarPagos()
  } catch (error) {
    console.error('Error al guardar pago:', error)

    if (error.response?.data?.message) {
      alert(error.response.data.message)
    } else {
      alert('No se pudo guardar el pago.')
    }
  } finally {
    guardando.value = false
  }
}

async function eliminarPago(id) {
  if (!confirm('¿Seguro que deseas eliminar este pago?')) return

  try {
    await api.delete('/pagos/' + id)
    await cargarPagos()
  } catch (error) {
    console.error('Error al eliminar pago:', error)
    alert('No se pudo eliminar el pago.')
  }
}

/* =========================
   PEDIDO SELECCIONADO
========================= */

const pedidoSeleccionado = computed(() => {
  return pedidos.value.find((item) => String(item.id) === String(pago.value.pedido_id))
})

function seleccionarPedido() {
  if (!pedidoSeleccionado.value) return

  /*
   Si el pedido tiene total, lo colocamos automáticamente
   como monto del pago.
  */
  if (pedidoSeleccionado.value.total !== undefined) {
    pago.value.monto = Number(pedidoSeleccionado.value.total).toFixed(2)
  }
}

/* =========================
   ESTADÍSTICAS
========================= */

const totalIngresos = computed(() => {
  return pagos.value
    .filter((item) => item.estado === 'Pagado')
    .reduce((total, item) => total + Number(item.monto || 0), 0)
})

const pagosCompletados = computed(() => {
  return pagos.value.filter((item) => item.estado === 'Pagado').length
})

const pagosPendientes = computed(() => {
  return pagos.value.filter((item) => item.estado === 'Pendiente').length
})

const totalRegistrados = computed(() => pagos.value.length)

/* =========================
   FILTROS
========================= */

const pagosFiltrados = computed(() => {
  const texto = busqueda.value.toLowerCase().trim()

  return pagos.value.filter((item) => {
    const pedidoId = String(item.pedido?.id ?? item.pedido_id ?? '')
    const cliente = obtenerCliente(item).toLowerCase()
    const mesa = String(item.pedido?.mesa?.numero ?? '')
    const metodo = String(item.metodo ?? '').toLowerCase()

    const coincideBusqueda =
      !texto ||
      pedidoId.includes(texto) ||
      cliente.includes(texto) ||
      mesa.includes(texto) ||
      metodo.includes(texto)

    const coincideMetodo = !filtroMetodo.value || item.metodo === filtroMetodo.value

    const coincideEstado = !filtroEstado.value || item.estado === filtroEstado.value

    return coincideBusqueda && coincideMetodo && coincideEstado
  })
})

function limpiarFiltros() {
  busqueda.value = ''
  filtroMetodo.value = ''
  filtroEstado.value = ''
}

/* =========================
   HELPERS
========================= */

function obtenerCliente(item) {
  return (
    item.pedido?.user?.nombre || item.pedido?.user?.name || item.pedido?.user?.email || 'Cliente'
  )
}

function inicialCliente(nombre) {
  return String(nombre || 'C')
    .trim()
    .charAt(0)
    .toUpperCase()
}

function iconoMetodo(metodo) {
  switch (metodo) {
    case 'Efectivo':
      return 'bi-cash-stack'
    case 'Tarjeta':
      return 'bi-credit-card-2-front'
    case 'Yape':
      return 'bi-phone'
    case 'Plin':
      return 'bi-phone-vibrate'
    default:
      return 'bi-wallet2'
  }
}

function formatearFecha(fecha) {
  if (!fecha) return 'Sin registrar'

  const date = new Date(fecha)

  if (Number.isNaN(date.getTime())) {
    return fecha
  }

  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function prepararFechaInput(fecha) {
  if (!fecha) return ''

  /*
   Convierte "YYYY-MM-DD HH:mm:ss"
   en "YYYY-MM-DDTHH:mm"
  */
  return String(fecha).replace(' ', 'T').slice(0, 16)
}

onMounted(() => {
  cargarPagos()
  cargarPedidos()
})
</script>

<template>
  <div class="payments-page">
    <!-- =========================================
         ENCABEZADO
    ========================================== -->

    <div class="page-heading">
      <div>
        <div class="eyebrow">
          <i class="bi bi-credit-card-2-front"></i>
          FINANZAS
        </div>

        <h1>Gestión de <span>Pagos</span></h1>

        <p>Administra los pagos, métodos de cobro y movimientos registrados en RestaurantPro.</p>
      </div>

      <button class="new-payment-btn" @click="nuevoPago">
        <i class="bi bi-plus-lg"></i>
        Nuevo pago
      </button>
    </div>

    <!-- =========================================
         ESTADÍSTICAS
    ========================================== -->

    <div class="stats-grid">
      <div class="stat-card income">
        <div class="stat-top">
          <div class="stat-icon">
            <i class="bi bi-cash-stack"></i>
          </div>

          <span class="stat-label">INGRESOS</span>
        </div>

        <div class="stat-value money">S/ {{ totalIngresos.toFixed(2) }}</div>

        <div class="stat-description">
          <span class="status-dot green"></span>
          Total de pagos completados
        </div>
      </div>

      <div class="stat-card completed">
        <div class="stat-top">
          <div class="stat-icon">
            <i class="bi bi-check2-circle"></i>
          </div>

          <span class="stat-label">COMPLETADOS</span>
        </div>

        <div class="stat-value">
          {{ pagosCompletados }}
        </div>

        <div class="stat-description">Pagos confirmados</div>
      </div>

      <div class="stat-card pending">
        <div class="stat-top">
          <div class="stat-icon">
            <i class="bi bi-clock-history"></i>
          </div>

          <span class="stat-label">PENDIENTES</span>
        </div>

        <div class="stat-value">
          {{ pagosPendientes }}
        </div>

        <div class="stat-description">Esperando confirmación</div>
      </div>

      <div class="stat-card registered">
        <div class="stat-top">
          <div class="stat-icon">
            <i class="bi bi-receipt"></i>
          </div>

          <span class="stat-label">REGISTRADOS</span>
        </div>

        <div class="stat-value">
          {{ totalRegistrados }}
        </div>

        <div class="stat-description">Movimientos totales</div>
      </div>
    </div>

    <!-- =========================================
         FORMULARIO
    ========================================== -->

    <Transition name="form-slide">
      <div v-if="mostrarFormulario" class="payment-form-card">
        <div class="form-header">
          <div class="form-header-left">
            <div class="form-header-icon">
              <i :class="editando ? 'bi bi-pencil-square' : 'bi bi-credit-card'"></i>
            </div>

            <div>
              <h2>
                {{ editando ? 'Editar pago' : 'Registrar nuevo pago' }}
              </h2>

              <p>
                {{
                  editando
                    ? 'Actualiza la información del movimiento seleccionado.'
                    : 'Completa los datos para registrar un nuevo cobro.'
                }}
              </p>
            </div>
          </div>

          <button class="close-form-btn" @click="cancelarFormulario">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="form-divider"></div>

        <div class="form-grid">
          <!-- PEDIDO -->

          <div class="form-group order-field">
            <label>
              Pedido
              <span>*</span>
            </label>

            <div class="input-wrapper">
              <i class="bi bi-receipt"></i>

              <select v-model="pago.pedido_id" @change="seleccionarPedido">
                <option value="">Seleccione un pedido</option>

                <option v-for="p in pedidos" :key="p.id" :value="p.id">
                  Pedido #{{ p.id }} · Mesa {{ p.mesa?.numero ?? '-' }} · S/
                  {{ Number(p.total || 0).toFixed(2) }}
                </option>
              </select>
            </div>
          </div>

          <!-- MÉTODO -->

          <div class="form-group">
            <label>
              Método de pago
              <span>*</span>
            </label>

            <div class="input-wrapper">
              <i :class="'bi ' + iconoMetodo(pago.metodo)"></i>

              <select v-model="pago.metodo">
                <option>Efectivo</option>
                <option>Tarjeta</option>
                <option>Yape</option>
                <option>Plin</option>
              </select>
            </div>
          </div>

          <!-- ESTADO -->

          <div class="form-group">
            <label>
              Estado
              <span>*</span>
            </label>

            <div class="input-wrapper">
              <i class="bi bi-activity"></i>

              <select v-model="pago.estado">
                <option>Pendiente</option>
                <option>Pagado</option>
              </select>
            </div>
          </div>

          <!-- MONTO -->

          <div class="form-group">
            <label>
              Monto
              <span>*</span>
            </label>

            <div class="input-wrapper money-input">
              <span class="currency">S/</span>

              <input type="number" min="0" step="0.01" placeholder="0.00" v-model="pago.monto" />
            </div>
          </div>

          <!-- FECHA -->

          <div class="form-group date-field">
            <label>Fecha de pago</label>

            <div class="input-wrapper">
              <i class="bi bi-calendar3"></i>

              <input type="datetime-local" v-model="pago.fecha_pago" />
            </div>
          </div>
        </div>

        <!-- RESUMEN PEDIDO -->

        <div v-if="pedidoSeleccionado" class="selected-order">
          <div class="selected-order-icon">
            <i class="bi bi-bag-check"></i>
          </div>

          <div class="selected-order-info">
            <span>PEDIDO SELECCIONADO</span>

            <strong>
              #{{ pedidoSeleccionado.id }} · Mesa {{ pedidoSeleccionado.mesa?.numero ?? '-' }}
            </strong>
          </div>

          <div class="selected-order-total">
            <span>Total del pedido</span>

            <strong> S/ {{ Number(pedidoSeleccionado.total || 0).toFixed(2) }} </strong>
          </div>
        </div>

        <div class="form-actions">
          <button class="cancel-btn" @click="cancelarFormulario">Cancelar</button>

          <button class="save-btn" :disabled="guardando" @click="guardarPago">
            <i
              :class="
                guardando
                  ? 'bi bi-arrow-repeat spin'
                  : editando
                    ? 'bi bi-check2'
                    : 'bi bi-credit-card'
              "
            ></i>

            {{ guardando ? 'Guardando...' : editando ? 'Actualizar pago' : 'Registrar pago' }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- =========================================
         PANEL PRINCIPAL
    ========================================== -->

    <div class="payments-panel">
      <div class="panel-header">
        <div>
          <h2>Historial de pagos</h2>

          <p>
            {{ pagosFiltrados.length }}
            {{ pagosFiltrados.length === 1 ? 'registro encontrado' : 'registros encontrados' }}
          </p>
        </div>

        <button class="refresh-btn" @click="cargarPagos" title="Actualizar">
          <i class="bi bi-arrow-clockwise" :class="{ spin: cargando }"></i>
        </button>
      </div>

      <!-- FILTROS -->

      <div class="filters">
        <div class="search-box">
          <i class="bi bi-search"></i>

          <input v-model="busqueda" type="text" placeholder="Buscar pedido, cliente, mesa..." />

          <button v-if="busqueda" @click="busqueda = ''">
            <i class="bi bi-x"></i>
          </button>
        </div>

        <div class="filter-select">
          <i class="bi bi-wallet2"></i>

          <select v-model="filtroMetodo">
            <option value="">Todos los métodos</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Tarjeta">Tarjeta</option>
            <option value="Yape">Yape</option>
            <option value="Plin">Plin</option>
          </select>
        </div>

        <div class="filter-select">
          <i class="bi bi-funnel"></i>

          <select v-model="filtroEstado">
            <option value="">Todos los estados</option>
            <option value="Pendiente">Pendientes</option>
            <option value="Pagado">Pagados</option>
          </select>
        </div>

        <button
          v-if="busqueda || filtroMetodo || filtroEstado"
          class="clear-filters"
          @click="limpiarFiltros"
        >
          <i class="bi bi-x-circle"></i>
          Limpiar
        </button>
      </div>

      <!-- =========================================
           TABLA
      ========================================== -->

      <div class="table-container">
        <table class="payments-table">
          <thead>
            <tr>
              <th>PAGO</th>
              <th>PEDIDO</th>
              <th>CLIENTE</th>
              <th>MESA</th>
              <th>MÉTODO</th>
              <th>ESTADO</th>
              <th>MONTO</th>
              <th>FECHA</th>
              <th class="actions-column">ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="cargando">
              <td colspan="9">
                <div class="loading-state">
                  <div class="loader"></div>
                  <span>Cargando pagos...</span>
                </div>
              </td>
            </tr>

            <tr v-for="item in pagosFiltrados" v-else :key="item.id">
              <!-- ID -->

              <td>
                <div class="payment-id">
                  <div class="id-icon">
                    <i class="bi bi-receipt"></i>
                  </div>

                  <div>
                    <span>Pago</span>
                    <strong>#{{ item.id }}</strong>
                  </div>
                </div>
              </td>

              <!-- PEDIDO -->

              <td>
                <div class="order-number">#{{ item.pedido?.id ?? item.pedido_id }}</div>
              </td>

              <!-- CLIENTE -->

              <td>
                <div class="client-info">
                  <div class="client-avatar">
                    {{ inicialCliente(obtenerCliente(item)) }}
                  </div>

                  <div>
                    <strong>
                      {{ obtenerCliente(item) }}
                    </strong>

                    <span>Cliente</span>
                  </div>
                </div>
              </td>

              <!-- MESA -->

              <td>
                <div class="table-number">
                  <i class="bi bi-shop-window"></i>

                  Mesa
                  {{ item.pedido?.mesa?.numero ?? '-' }}
                </div>
              </td>

              <!-- MÉTODO -->

              <td>
                <div class="method-badge" :class="String(item.metodo).toLowerCase()">
                  <i :class="'bi ' + iconoMetodo(item.metodo)"></i>

                  {{ item.metodo }}
                </div>
              </td>

              <!-- ESTADO -->

              <td>
                <span class="payment-status" :class="item.estado === 'Pagado' ? 'paid' : 'pending'">
                  <span class="status-dot"></span>

                  {{ item.estado }}
                </span>
              </td>

              <!-- MONTO -->

              <td>
                <div class="amount">
                  <span>S/</span>
                  {{ Number(item.monto).toFixed(2) }}
                </div>
              </td>

              <!-- FECHA -->

              <td>
                <div class="date-info">
                  <i class="bi bi-calendar3"></i>

                  <span>
                    {{ formatearFecha(item.fecha_pago) }}
                  </span>
                </div>
              </td>

              <!-- ACCIONES -->

              <td>
                <div class="table-actions">
                  <button class="action-btn edit" title="Editar pago" @click="editarPago(item)">
                    <i class="bi bi-pencil"></i>
                  </button>

                  <button
                    class="action-btn delete"
                    title="Eliminar pago"
                    @click="eliminarPago(item.id)"
                  >
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- VACÍO -->

        <div v-if="!cargando && pagosFiltrados.length === 0" class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-credit-card"></i>
          </div>

          <h3>No se encontraron pagos</h3>

          <p v-if="busqueda || filtroMetodo || filtroEstado">
            No hay resultados que coincidan con los filtros seleccionados.
          </p>

          <p v-else>Aún no tienes movimientos registrados.</p>

          <button v-if="!busqueda && !filtroMetodo && !filtroEstado" @click="nuevoPago">
            <i class="bi bi-plus-lg"></i>
            Registrar primer pago
          </button>

          <button v-else @click="limpiarFiltros">Limpiar filtros</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* =====================================================
   PÁGINA
===================================================== */

.payments-page {
  width: 100%;
  color: #f5f7fa;
}

/* =====================================================
   ENCABEZADO
===================================================== */

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 30px;
  margin-bottom: 28px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;

  margin-bottom: 10px;

  color: #ff5a24;

  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
}

.page-heading h1 {
  margin: 0;

  color: #f8fafc;

  font-size: 32px;
  font-weight: 750;
  letter-spacing: -1px;
}

.page-heading h1 span {
  color: #ff5a24;
}

.page-heading p {
  margin: 8px 0 0;

  color: #71839a;

  font-size: 14px;
}

.new-payment-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;

  min-width: 145px;
  height: 45px;

  padding: 0 20px;

  border: 1px solid #ff5a24;
  border-radius: 11px;

  background: #ff5a24;

  color: white;

  font-size: 13px;
  font-weight: 700;

  box-shadow: 0 8px 25px rgba(255, 90, 36, 0.18);

  transition: 0.2s ease;
}

.new-payment-btn:hover {
  transform: translateY(-2px);

  background: #ff6a38;

  box-shadow: 0 10px 30px rgba(255, 90, 36, 0.25);
}

/* =====================================================
   ESTADÍSTICAS
===================================================== */

.stats-grid {
  display: grid;
  grid-template-columns: 1.4fr repeat(3, 1fr);
  gap: 16px;

  margin-bottom: 22px;
}

.stat-card {
  position: relative;

  min-height: 150px;

  padding: 20px;

  overflow: hidden;

  border: 1px solid #1c2b3b;
  border-radius: 15px;

  background: #101a26;

  transition: 0.2s ease;
}

.stat-card::after {
  content: '';

  position: absolute;
  right: -40px;
  bottom: -70px;

  width: 150px;
  height: 150px;

  border-radius: 50%;

  background: rgba(255, 255, 255, 0.015);
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: #2a3d51;
}

.stat-card.income {
  background:
    radial-gradient(circle at 90% 120%, rgba(45, 210, 140, 0.12), transparent 42%), #101a26;
}

.stat-card.completed {
  background:
    radial-gradient(circle at 90% 120%, rgba(53, 202, 143, 0.08), transparent 42%), #101a26;
}

.stat-card.pending {
  background:
    radial-gradient(circle at 90% 120%, rgba(255, 170, 45, 0.09), transparent 42%), #101a26;
}

.stat-card.registered {
  background:
    radial-gradient(circle at 90% 120%, rgba(88, 118, 255, 0.1), transparent 42%), #101a26;
}

.stat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;

  margin-bottom: 14px;
}

.stat-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 40px;
  height: 40px;

  border-radius: 10px;

  background: rgba(255, 90, 36, 0.12);

  color: #ff5a24;

  font-size: 18px;
}

.income .stat-icon,
.completed .stat-icon {
  background: rgba(46, 204, 142, 0.1);
  color: #2dcc8e;
}

.pending .stat-icon {
  background: rgba(255, 172, 47, 0.1);
  color: #ffad2f;
}

.registered .stat-icon {
  background: rgba(94, 118, 255, 0.1);
  color: #758cff;
}

.stat-label {
  color: #52677e;

  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.stat-value {
  margin-bottom: 8px;

  color: #f8fafc;

  font-size: 30px;
  font-weight: 750;
}

.stat-value.money {
  font-size: 27px;
}

.stat-description {
  display: flex;
  align-items: center;
  gap: 7px;

  color: #60758c;

  font-size: 11px;
}

.status-dot {
  display: inline-block;

  width: 6px;
  height: 6px;

  border-radius: 50%;
}

.status-dot.green {
  background: #25d391;

  box-shadow: 0 0 8px rgba(37, 211, 145, 0.5);
}

/* =====================================================
   FORMULARIO
===================================================== */

.payment-form-card {
  margin-bottom: 22px;
  padding: 22px;

  border: 1px solid #253546;
  border-radius: 15px;

  background: #101a26;

  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.12);
}

.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.form-header-left {
  display: flex;
  align-items: center;
  gap: 13px;
}

.form-header-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 42px;
  height: 42px;

  border-radius: 10px;

  background: rgba(255, 90, 36, 0.12);

  color: #ff5a24;

  font-size: 18px;
}

.form-header h2 {
  margin: 0 0 3px;

  color: #f7f9fc;

  font-size: 16px;
  font-weight: 700;
}

.form-header p {
  margin: 0;

  color: #5d7188;

  font-size: 11px;
}

.close-form-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 35px;
  height: 35px;

  border: 1px solid #263646;
  border-radius: 8px;

  background: transparent;

  color: #71849a;

  transition: 0.2s;
}

.close-form-btn:hover {
  border-color: #ff5a24;

  color: #ff5a24;
}

.form-divider {
  height: 1px;

  margin: 18px 0;

  background: #1b2a39;
}

.form-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 1fr 1.4fr;
  gap: 14px;
}

.form-group label {
  display: block;

  margin-bottom: 7px;

  color: #8c9caf;

  font-size: 11px;
  font-weight: 600;
}

.form-group label span {
  color: #ff5a24;
}

.input-wrapper {
  position: relative;
}

.input-wrapper > i {
  position: absolute;

  top: 50%;
  left: 13px;

  z-index: 2;

  transform: translateY(-50%);

  color: #53677e;

  font-size: 13px;

  pointer-events: none;
}

.input-wrapper input,
.input-wrapper select {
  width: 100%;
  height: 42px;

  padding: 0 12px 0 38px;

  outline: none;

  border: 1px solid #243444;
  border-radius: 9px;

  background: #0b141f;

  color: #dfe7f0;

  font-size: 11px;

  transition: 0.2s;
}

.input-wrapper select {
  cursor: pointer;
}

.input-wrapper input:focus,
.input-wrapper select:focus {
  border-color: #ff5a24;

  box-shadow: 0 0 0 3px rgba(255, 90, 36, 0.07);
}

.input-wrapper select option {
  background: #101a26;
  color: #e9eef5;
}

.money-input input {
  padding-left: 42px;
}

.currency {
  position: absolute;

  top: 50%;
  left: 13px;

  transform: translateY(-50%);

  color: #ff5a24;

  font-size: 11px;
  font-weight: 700;
}

.selected-order {
  display: flex;
  align-items: center;

  margin-top: 16px;
  padding: 13px 15px;

  border: 1px solid #203243;
  border-radius: 10px;

  background: #0b141f;
}

.selected-order-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 36px;
  height: 36px;

  margin-right: 12px;

  border-radius: 8px;

  background: rgba(255, 90, 36, 0.1);

  color: #ff5a24;
}

.selected-order-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.selected-order-info span,
.selected-order-total span {
  color: #52677e;

  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.7px;
}

.selected-order-info strong {
  color: #dce5ef;

  font-size: 11px;
}

.selected-order-total {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;

  margin-left: auto;
}

.selected-order-total strong {
  color: #2ed092;

  font-size: 14px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;

  margin-top: 18px;
}

.cancel-btn,
.save-btn {
  height: 40px;

  padding: 0 18px;

  border-radius: 9px;

  font-size: 11px;
  font-weight: 650;

  transition: 0.2s;
}

.cancel-btn {
  border: 1px solid #263747;

  background: transparent;

  color: #8495a8;
}

.cancel-btn:hover {
  background: #162230;
  color: white;
}

.save-btn {
  display: flex;
  align-items: center;
  gap: 7px;

  border: 1px solid #ff5a24;

  background: #ff5a24;

  color: white;
}

.save-btn:hover {
  background: #ff6a38;
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* =====================================================
   PANEL
===================================================== */

.payments-panel {
  overflow: hidden;

  border: 1px solid #1d2c3b;
  border-radius: 15px;

  background: #101a26;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  padding: 19px 21px;

  border-bottom: 1px solid #1b2a39;
}

.panel-header h2 {
  margin: 0 0 3px;

  color: #f4f7fb;

  font-size: 15px;
  font-weight: 700;
}

.panel-header p {
  margin: 0;

  color: #52677e;

  font-size: 10px;
}

.refresh-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 35px;
  height: 35px;

  border: 1px solid #253646;
  border-radius: 8px;

  background: #0c1621;

  color: #73869a;

  transition: 0.2s;
}

.refresh-btn:hover {
  border-color: #ff5a24;
  color: #ff5a24;
}

/* =====================================================
   FILTROS
===================================================== */

.filters {
  display: flex;
  gap: 10px;

  padding: 14px 20px;

  border-bottom: 1px solid #1b2a39;

  background: #0e1823;
}

.search-box,
.filter-select {
  position: relative;
}

.search-box {
  flex: 1;
  max-width: 380px;
}

.search-box > i,
.filter-select > i {
  position: absolute;

  top: 50%;
  left: 12px;

  transform: translateY(-50%);

  color: #53677e;

  font-size: 12px;

  pointer-events: none;
}

.search-box input,
.filter-select select {
  width: 100%;
  height: 37px;

  outline: none;

  border: 1px solid #213242;
  border-radius: 8px;

  background: #0a141e;

  color: #cad5e0;

  font-size: 10px;

  transition: 0.2s;
}

.search-box input {
  padding: 0 38px 0 36px;
}

.filter-select select {
  min-width: 155px;

  padding: 0 30px 0 34px;
}

.search-box input:focus,
.filter-select select:focus {
  border-color: #3a5066;
}

.search-box button {
  position: absolute;

  top: 50%;
  right: 8px;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 22px;
  height: 22px;

  transform: translateY(-50%);

  border: none;
  border-radius: 5px;

  background: transparent;

  color: #63788e;
}

.filter-select option {
  background: #101a26;
}

.clear-filters {
  display: flex;
  align-items: center;
  gap: 6px;

  height: 37px;

  padding: 0 13px;

  border: 1px solid rgba(255, 90, 36, 0.25);
  border-radius: 8px;

  background: rgba(255, 90, 36, 0.07);

  color: #ff7044;

  font-size: 10px;
}

/* =====================================================
   TABLA
===================================================== */

.table-container {
  overflow-x: auto;
}

.payments-table {
  width: 100%;

  border-collapse: collapse;
}

.payments-table th {
  padding: 13px 14px;

  border-bottom: 1px solid #1d2c3b;

  background: #0d1722;

  color: #52677e;

  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.7px;

  white-space: nowrap;
}

.payments-table td {
  padding: 13px 14px;

  border-bottom: 1px solid #182736;

  color: #a7b6c6;

  font-size: 10px;

  vertical-align: middle;
}

.payments-table tbody tr {
  transition: 0.18s;
}

.payments-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.015);
}

.payments-table tbody tr:last-child td {
  border-bottom: none;
}

.payment-id,
.client-info {
  display: flex;
  align-items: center;
  gap: 9px;
}

.id-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 31px;
  height: 31px;

  border-radius: 7px;

  background: rgba(255, 90, 36, 0.09);

  color: #ff5a24;
}

.payment-id > div:last-child {
  display: flex;
  flex-direction: column;
}

.payment-id span {
  color: #4f647a;

  font-size: 8px;
}

.payment-id strong {
  color: #dce5ef;

  font-size: 10px;
}

.order-number {
  display: inline-flex;

  padding: 5px 8px;

  border: 1px solid #263849;
  border-radius: 6px;

  background: #0c1621;

  color: #a9bacb;

  font-size: 9px;
  font-weight: 700;
}

.client-avatar {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 31px;
  height: 31px;

  border: 1px solid rgba(255, 90, 36, 0.2);
  border-radius: 50%;

  background: rgba(255, 90, 36, 0.08);

  color: #ff6b3c;

  font-size: 10px;
  font-weight: 700;
}

.client-info > div:last-child {
  display: flex;
  flex-direction: column;
}

.client-info strong {
  max-width: 125px;

  overflow: hidden;

  color: #d6e0ea;

  font-size: 10px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.client-info span {
  margin-top: 2px;

  color: #4f6479;

  font-size: 8px;
}

.table-number {
  display: flex;
  align-items: center;
  gap: 6px;

  color: #8fa2b5;
}

.table-number i {
  color: #597087;
}

.method-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  padding: 5px 8px;

  border: 1px solid #253647;
  border-radius: 6px;

  background: #0c1621;

  color: #a7b7c7;

  font-size: 9px;
}

.method-badge i {
  color: #7890a6;
}

.method-badge.efectivo i {
  color: #2bd091;
}

.method-badge.tarjeta i {
  color: #6d8cff;
}

.method-badge.yape i,
.method-badge.plin i {
  color: #bc78ff;
}

.payment-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  padding: 5px 8px;

  border-radius: 20px;

  font-size: 8px;
  font-weight: 700;
}

.payment-status .status-dot {
  width: 5px;
  height: 5px;
}

.payment-status.paid {
  border: 1px solid rgba(40, 207, 142, 0.18);

  background: rgba(40, 207, 142, 0.07);

  color: #32cf91;
}

.payment-status.paid .status-dot {
  background: #32cf91;

  box-shadow: 0 0 6px rgba(50, 207, 145, 0.45);
}

.payment-status.pending {
  border: 1px solid rgba(255, 174, 48, 0.18);

  background: rgba(255, 174, 48, 0.07);

  color: #ffae30;
}

.payment-status.pending .status-dot {
  background: #ffae30;
}

.amount {
  color: #e7edf4;

  font-size: 11px;
  font-weight: 750;

  white-space: nowrap;
}

.amount span {
  margin-right: 2px;

  color: #2fd092;

  font-size: 8px;
}

.date-info {
  display: flex;
  align-items: center;
  gap: 6px;

  min-width: 120px;

  color: #75899d;

  font-size: 9px;
}

.date-info i {
  color: #52677d;
}

.actions-column {
  text-align: right;
}

.table-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 29px;
  height: 29px;

  border-radius: 7px;

  background: transparent;

  font-size: 11px;

  transition: 0.18s;
}

.action-btn.edit {
  border: 1px solid #2a3b4c;

  color: #7f94a8;
}

.action-btn.edit:hover {
  border-color: #ff5a24;

  background: rgba(255, 90, 36, 0.08);

  color: #ff6840;
}

.action-btn.delete {
  border: 1px solid rgba(255, 76, 76, 0.15);

  color: #8c5d65;
}

.action-btn.delete:hover {
  border-color: rgba(255, 76, 76, 0.45);

  background: rgba(255, 76, 76, 0.08);

  color: #ff5d68;
}

/* =====================================================
   VACÍO / CARGANDO
===================================================== */

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;

  padding: 35px;

  color: #667b90;

  font-size: 10px;
}

.loader {
  width: 18px;
  height: 18px;

  border: 2px solid #253647;
  border-top-color: #ff5a24;
  border-radius: 50%;

  animation: rotate 0.7s linear infinite;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;

  padding: 55px 20px;

  text-align: center;
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 55px;
  height: 55px;

  margin-bottom: 14px;

  border: 1px solid #253647;
  border-radius: 14px;

  background: #0c1621;

  color: #526a81;

  font-size: 22px;
}

.empty-state h3 {
  margin: 0 0 6px;

  color: #c9d4df;

  font-size: 14px;
}

.empty-state p {
  max-width: 350px;

  margin: 0 0 15px;

  color: #53687e;

  font-size: 10px;
}

.empty-state button {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 8px 13px;

  border: 1px solid rgba(255, 90, 36, 0.25);
  border-radius: 8px;

  background: rgba(255, 90, 36, 0.08);

  color: #ff7044;

  font-size: 10px;
}

/* =====================================================
   ANIMACIONES
===================================================== */

.form-slide-enter-active,
.form-slide-leave-active {
  transition: all 0.25s ease;
}

.form-slide-enter-from,
.form-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.spin {
  animation: rotate 0.8s linear infinite;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

/* =====================================================
   RESPONSIVE
===================================================== */

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .form-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .date-field {
    grid-column: span 2;
  }
}

@media (max-width: 800px) {
  .page-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .new-payment-btn {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .date-field {
    grid-column: auto;
  }

  .filters {
    flex-direction: column;
  }

  .search-box {
    max-width: none;
  }

  .filter-select select {
    width: 100%;
  }

  .selected-order {
    align-items: flex-start;
  }

  .selected-order-total {
    margin-left: 20px;
  }
}
</style>
