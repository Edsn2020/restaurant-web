<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'

const pedidos = ref([])
const mesas = ref([])
const productos = ref([])

const mostrarFormulario = ref(false)
const cargando = ref(false)
const guardando = ref(false)

const busquedaPedido = ref('')
const filtroEstado = ref('')
const busquedaProducto = ref('')

const pedido = ref({
  user_id: 1,
  mesa_id: '',
  estado: 'Pendiente',
  total: 0,
  observaciones: '',
})

const carrito = ref([])

/* =====================================================
   PEDIDOS FILTRADOS
===================================================== */

const pedidosFiltrados = computed(() => {
  const texto = busquedaPedido.value.toLowerCase().trim()

  return pedidos.value.filter((item) => {
    const numeroMesa = String(item.mesa?.numero ?? '').toLowerCase()

    const cliente = obtenerNombreUsuario(item.user).toLowerCase()

    const observaciones = String(item.observaciones ?? '').toLowerCase()

    const idPedido = String(item.id ?? '').toLowerCase()

    const coincideBusqueda =
      !texto ||
      numeroMesa.includes(texto) ||
      cliente.includes(texto) ||
      observaciones.includes(texto) ||
      idPedido.includes(texto)

    const coincideEstado = !filtroEstado.value || item.estado === filtroEstado.value

    return coincideBusqueda && coincideEstado
  })
})

/* =====================================================
   PRODUCTOS FILTRADOS
===================================================== */

const productosFiltrados = computed(() => {
  const texto = busquedaProducto.value.toLowerCase().trim()

  return productos.value.filter((producto) => {
    const nombre = String(producto.nombre ?? '').toLowerCase()

    const descripcion = String(producto.descripcion ?? '').toLowerCase()

    const categoria = String(producto.categoria?.nombre ?? '').toLowerCase()

    const activo = producto.estado === true || producto.estado === 1 || producto.estado === '1'

    return (
      activo &&
      (!texto || nombre.includes(texto) || descripcion.includes(texto) || categoria.includes(texto))
    )
  })
})

/* =====================================================
   ESTADÍSTICAS
===================================================== */

const totalPendientes = computed(() => {
  return pedidos.value.filter((item) => item.estado === 'Pendiente').length
})

const totalPreparando = computed(() => {
  return pedidos.value.filter((item) => item.estado === 'Preparando').length
})

const totalListos = computed(() => {
  return pedidos.value.filter((item) => item.estado === 'Listo').length
})

const totalVentasPedidos = computed(() => {
  return pedidos.value.reduce((total, item) => total + Number(item.total || 0), 0)
})

const cantidadProductosCarrito = computed(() => {
  return carrito.value.reduce((total, item) => total + Number(item.cantidad || 0), 0)
})

/* =====================================================
   UTILIDADES
===================================================== */

function obtenerNombreUsuario(usuario) {
  if (!usuario) return 'Cliente'

  if (usuario.nombre || usuario.apellido) {
    return `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.trim()
  }

  return usuario.name || usuario.email || 'Cliente'
}

function obtenerIniciales(usuario) {
  const nombre = obtenerNombreUsuario(usuario)

  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join('')
}

function formatearDinero(valor) {
  return Number(valor || 0).toFixed(2)
}

/* =====================================================
   CARGAR DATOS
===================================================== */

async function cargarPedidos() {
  cargando.value = true

  try {
    const res = await api.get('/pedidos')

    pedidos.value = res.data
  } catch (error) {
    console.error('Error al cargar pedidos:', error)
  } finally {
    cargando.value = false
  }
}

async function cargarMesas() {
  try {
    const res = await api.get('/mesas')

    mesas.value = res.data
  } catch (error) {
    console.error('Error al cargar mesas:', error)
  }
}

async function cargarProductos() {
  try {
    const res = await api.get('/productos')

    productos.value = res.data
  } catch (error) {
    console.error('Error al cargar productos:', error)
  }
}

/* =====================================================
   NUEVO PEDIDO
===================================================== */

function abrirNuevoPedido() {
  mostrarFormulario.value = true
}

function cancelarPedido() {
  const tieneDatos = carrito.value.length > 0 || pedido.value.mesa_id || pedido.value.observaciones

  if (tieneDatos) {
    const confirmar = confirm('¿Cancelar este pedido? Los datos ingresados se perderán.')

    if (!confirmar) return
  }

  limpiarPedido()
  mostrarFormulario.value = false
}

function limpiarPedido() {
  pedido.value = {
    user_id: 1,
    mesa_id: '',
    estado: 'Pendiente',
    total: 0,
    observaciones: '',
  }

  carrito.value = []
  busquedaProducto.value = ''
}

/* =====================================================
   CARRITO
===================================================== */

function agregarProducto(producto) {
  const existente = carrito.value.find((item) => item.producto_id === producto.id)

  if (existente) {
    existente.cantidad++
  } else {
    carrito.value.push({
      producto_id: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      cantidad: 1,
      subtotal: Number(producto.precio),
    })
  }

  calcularTotal()
}

function aumentarCantidad(item) {
  item.cantidad++

  calcularTotal()
}

function disminuirCantidad(item) {
  if (item.cantidad > 1) {
    item.cantidad--

    calcularTotal()
  } else {
    eliminarDelCarrito(item.producto_id)
  }
}

function eliminarDelCarrito(productoId) {
  carrito.value = carrito.value.filter((item) => item.producto_id !== productoId)

  calcularTotal()
}

function calcularTotal() {
  let total = 0

  carrito.value.forEach((item) => {
    if (Number(item.cantidad) < 1) {
      item.cantidad = 1
    }

    item.subtotal = Number(item.precio) * Number(item.cantidad)

    total += item.subtotal
  })

  pedido.value.total = total
}

/* =====================================================
   GUARDAR PEDIDO
===================================================== */

async function guardarPedido() {
  if (!pedido.value.mesa_id) {
    alert('Seleccione una mesa.')
    return
  }

  if (carrito.value.length === 0) {
    alert('Debe agregar al menos un producto.')
    return
  }

  guardando.value = true

  try {
    await api.post('/pedidos', {
      user_id: pedido.value.user_id,
      mesa_id: pedido.value.mesa_id,
      estado: pedido.value.estado,
      total: pedido.value.total,
      observaciones: pedido.value.observaciones,
      detalles: carrito.value,
    })

    alert('Pedido registrado correctamente.')

    limpiarPedido()

    mostrarFormulario.value = false

    await cargarPedidos()
    await cargarMesas()
  } catch (error) {
    console.error('Error al registrar pedido:', error)

    if (error.response?.data?.message) {
      alert(error.response.data.message)
    } else {
      alert('Error al registrar el pedido.')
    }
  } finally {
    guardando.value = false
  }
}

/* =====================================================
   FILTROS
===================================================== */

function limpiarFiltros() {
  busquedaPedido.value = ''
  filtroEstado.value = ''
}

/* =====================================================
   MOUNT
===================================================== */

onMounted(() => {
  cargarPedidos()
  cargarMesas()
  cargarProductos()
})
</script>

<template>
  <div class="pedidos-page">
    <!-- =================================================
         CABECERA
    ================================================== -->

    <div class="page-header">
      <div>
        <span class="page-label"> GESTIÓN DE ÓRDENES </span>

        <h1 class="page-title">Pedidos</h1>

        <p class="page-description">Gestiona las órdenes, mesas y productos del restaurante.</p>
      </div>

      <button v-if="!mostrarFormulario" class="btn-nuevo" @click="abrirNuevoPedido">
        <i class="bi bi-plus-lg"></i>

        Nuevo pedido
      </button>

      <button v-else class="btn-cerrar-pedido" @click="cancelarPedido">
        <i class="bi bi-x-lg"></i>

        Cerrar pedido
      </button>
    </div>

    <!-- =================================================
         ESTADÍSTICAS
    ================================================== -->

    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-icon orange">
          <i class="bi bi-receipt"></i>
        </div>

        <div>
          <span>Total pedidos</span>

          <strong>
            {{ pedidos.length }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon yellow">
          <i class="bi bi-clock-history"></i>
        </div>

        <div>
          <span>Pendientes</span>

          <strong>
            {{ totalPendientes }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon blue">
          <i class="bi bi-fire"></i>
        </div>

        <div>
          <span>Preparando</span>

          <strong>
            {{ totalPreparando }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon green">
          <i class="bi bi-check2-circle"></i>
        </div>

        <div>
          <span>Listos</span>

          <strong>
            {{ totalListos }}
          </strong>
        </div>
      </div>

      <div class="summary-card revenue-card">
        <div class="summary-icon emerald">
          <i class="bi bi-cash-stack"></i>
        </div>

        <div>
          <span>Valor de pedidos</span>

          <strong> S/ {{ formatearDinero(totalVentasPedidos) }} </strong>
        </div>
      </div>
    </div>

    <!-- =================================================
         NUEVO PEDIDO
    ================================================== -->

    <div v-if="mostrarFormulario" class="new-order-panel">
      <!-- HEADER NUEVO PEDIDO -->

      <div class="order-panel-header">
        <div class="order-header-left">
          <div class="order-main-icon">
            <i class="bi bi-receipt-cutoff"></i>
          </div>

          <div>
            <span>NUEVA ORDEN</span>

            <h2>Registrar pedido</h2>

            <p>Selecciona una mesa y agrega los productos.</p>
          </div>
        </div>

        <div class="order-total-mini">
          <span>Total actual</span>

          <strong> S/ {{ formatearDinero(pedido.total) }} </strong>
        </div>
      </div>

      <!-- INFORMACIÓN DEL PEDIDO -->

      <div class="order-information">
        <div class="section-title">
          <div class="section-number">01</div>

          <div>
            <h3>Información del pedido</h3>

            <p>Define la mesa y los detalles de la orden.</p>
          </div>
        </div>

        <div class="order-form-grid">
          <!-- MESA -->

          <div class="form-group-custom">
            <label>
              Mesa
              <span>*</span>
            </label>

            <div class="input-container">
              <i class="bi bi-table"></i>

              <select v-model="pedido.mesa_id">
                <option value="">Seleccione una mesa</option>

                <option v-for="mesa in mesas" :key="mesa.id" :value="mesa.id">
                  Mesa {{ mesa.numero }} · {{ mesa.capacidad }} personas
                </option>
              </select>
            </div>
          </div>

          <!-- ESTADO -->

          <div class="form-group-custom">
            <label> Estado inicial </label>

            <div class="input-container">
              <i class="bi bi-activity"></i>

              <select v-model="pedido.estado">
                <option value="Pendiente">Pendiente</option>

                <option value="Preparando">Preparando</option>

                <option value="Listo">Listo</option>

                <option value="Entregado">Entregado</option>
              </select>
            </div>
          </div>

          <!-- OBSERVACIONES -->

          <div class="form-group-custom observations">
            <label> Observaciones </label>

            <div class="input-container">
              <i class="bi bi-chat-left-text"></i>

              <input
                v-model="pedido.observaciones"
                type="text"
                placeholder="Ej. Sin cebolla, poco picante..."
              />
            </div>
          </div>
        </div>
      </div>

      <!-- =================================================
           ZONA POS
      ================================================== -->

      <div class="pos-layout">
        <!-- ===============================================
             PRODUCTOS
        ================================================ -->

        <div class="products-section">
          <div class="section-header">
            <div class="section-title">
              <div class="section-number">02</div>

              <div>
                <h3>Seleccionar productos</h3>

                <p>Agrega productos a la orden.</p>
              </div>
            </div>

            <div class="product-search">
              <i class="bi bi-search"></i>

              <input v-model="busquedaProducto" type="text" placeholder="Buscar producto..." />

              <button v-if="busquedaProducto" @click="busquedaProducto = ''">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>

          <!-- PRODUCTOS -->

          <div v-if="productosFiltrados.length" class="products-grid">
            <button
              v-for="producto in productosFiltrados"
              :key="producto.id"
              class="product-card"
              @click="agregarProducto(producto)"
            >
              <div class="product-top">
                <div class="product-icon">
                  <i class="bi bi-cup-hot"></i>
                </div>

                <div class="add-product-icon">
                  <i class="bi bi-plus-lg"></i>
                </div>
              </div>

              <div class="product-content">
                <span class="product-category">
                  {{ producto.categoria?.nombre || 'Producto' }}
                </span>

                <h4>
                  {{ producto.nombre }}
                </h4>

                <p>
                  {{ producto.descripcion || 'Producto disponible' }}
                </p>
              </div>

              <div class="product-footer">
                <strong> S/ {{ formatearDinero(producto.precio) }} </strong>

                <span> Stock: {{ producto.stock ?? '—' }} </span>
              </div>
            </button>
          </div>

          <div v-else class="no-products">
            <i class="bi bi-search"></i>

            <h4>No se encontraron productos</h4>

            <p>Prueba con otra búsqueda.</p>
          </div>
        </div>

        <!-- ===============================================
             CARRITO
        ================================================ -->

        <div class="cart-section">
          <div class="cart-header">
            <div>
              <span>ORDEN ACTUAL</span>

              <h3>
                <i class="bi bi-bag-check"></i>

                Carrito
              </h3>
            </div>

            <div class="cart-count">
              {{ cantidadProductosCarrito }}
            </div>
          </div>

          <!-- CARRITO VACÍO -->

          <div v-if="carrito.length === 0" class="empty-cart">
            <div class="empty-cart-icon">
              <i class="bi bi-basket"></i>
            </div>

            <h4>Tu orden está vacía</h4>

            <p>Selecciona productos del menú para agregarlos.</p>
          </div>

          <!-- ITEMS -->

          <div v-else class="cart-items">
            <div v-for="item in carrito" :key="item.producto_id" class="cart-item">
              <div class="cart-item-top">
                <div>
                  <strong>
                    {{ item.nombre }}
                  </strong>

                  <span>
                    S/ {{ formatearDinero(item.precio) }}
                    c/u
                  </span>
                </div>

                <button
                  class="remove-item"
                  title="Eliminar producto"
                  @click="eliminarDelCarrito(item.producto_id)"
                >
                  <i class="bi bi-trash3"></i>
                </button>
              </div>

              <div class="cart-item-bottom">
                <div class="quantity-control">
                  <button @click="disminuirCantidad(item)">
                    <i class="bi bi-dash"></i>
                  </button>

                  <span>
                    {{ item.cantidad }}
                  </span>

                  <button @click="aumentarCantidad(item)">
                    <i class="bi bi-plus"></i>
                  </button>
                </div>

                <strong class="item-subtotal"> S/ {{ formatearDinero(item.subtotal) }} </strong>
              </div>
            </div>
          </div>

          <!-- TOTAL -->

          <div class="cart-summary">
            <div class="summary-line">
              <span>Productos</span>

              <strong>
                {{ cantidadProductosCarrito }}
              </strong>
            </div>

            <div class="summary-line">
              <span>Subtotal</span>

              <strong> S/ {{ formatearDinero(pedido.total) }} </strong>
            </div>

            <div class="cart-total">
              <span>Total</span>

              <strong> S/ {{ formatearDinero(pedido.total) }} </strong>
            </div>

            <button
              class="save-order-btn"
              :disabled="guardando || !pedido.mesa_id || carrito.length === 0"
              @click="guardarPedido"
            >
              <span v-if="guardando" class="spinner-border spinner-border-sm"></span>

              <i v-else class="bi bi-check2-circle"></i>

              {{ guardando ? 'Registrando...' : 'Confirmar pedido' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- =================================================
         LISTADO DE PEDIDOS
    ================================================== -->

    <div class="orders-panel">
      <div class="panel-header">
        <div class="panel-title-container">
          <div class="panel-icon">
            <i class="bi bi-receipt"></i>
          </div>

          <div>
            <h2>Historial de pedidos</h2>

            <p>
              {{ pedidosFiltrados.length }}
              {{ pedidosFiltrados.length === 1 ? 'pedido encontrado' : 'pedidos encontrados' }}
            </p>
          </div>
        </div>

        <div class="search-box">
          <i class="bi bi-search"></i>

          <input v-model="busquedaPedido" type="text" placeholder="Buscar pedido..." />

          <button v-if="busquedaPedido" @click="busquedaPedido = ''">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <!-- FILTROS -->

      <div class="filters-container">
        <div class="filter-title">
          <i class="bi bi-funnel"></i>

          <span>Filtros</span>
        </div>

        <div class="filter-select">
          <i class="bi bi-activity"></i>

          <select v-model="filtroEstado">
            <option value="">Todos los estados</option>

            <option value="Pendiente">Pendiente</option>

            <option value="Preparando">Preparando</option>

            <option value="Listo">Listo</option>

            <option value="Entregado">Entregado</option>
          </select>
        </div>

        <button v-if="filtroEstado || busquedaPedido" class="clear-filters" @click="limpiarFiltros">
          <i class="bi bi-x-circle"></i>

          Limpiar filtros
        </button>
      </div>

      <!-- TABLA -->

      <div class="table-container">
        <div v-if="cargando" class="loading-state">
          <div class="spinner-border spinner-custom"></div>

          <p>Cargando pedidos...</p>
        </div>

        <table v-else-if="pedidosFiltrados.length" class="orders-table">
          <thead>
            <tr>
              <th>PEDIDO</th>
              <th>CLIENTE</th>
              <th>MESA</th>
              <th>ESTADO</th>
              <th>TOTAL</th>
              <th>OBSERVACIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="item in pedidosFiltrados" :key="item.id">
              <!-- ID -->

              <td>
                <div class="order-id">
                  <div class="order-id-icon">
                    <i class="bi bi-receipt"></i>
                  </div>

                  <div>
                    <strong> #{{ item.id }} </strong>

                    <span>Pedido</span>
                  </div>
                </div>
              </td>

              <!-- CLIENTE -->

              <td>
                <div class="client-info">
                  <div class="client-avatar">
                    {{ obtenerIniciales(item.user) }}
                  </div>

                  <div>
                    <strong>
                      {{ obtenerNombreUsuario(item.user) }}
                    </strong>

                    <span>
                      {{ item.user?.email || 'Cliente' }}
                    </span>
                  </div>
                </div>
              </td>

              <!-- MESA -->

              <td>
                <div class="table-badge">
                  <i class="bi bi-table"></i>

                  Mesa {{ item.mesa?.numero ?? '—' }}
                </div>
              </td>

              <!-- ESTADO -->

              <td>
                <span v-if="item.estado === 'Pendiente'" class="order-status pending">
                  <span></span>

                  Pendiente
                </span>

                <span v-else-if="item.estado === 'Preparando'" class="order-status preparing">
                  <span></span>

                  Preparando
                </span>

                <span v-else-if="item.estado === 'Listo'" class="order-status ready">
                  <span></span>

                  Listo
                </span>

                <span v-else class="order-status delivered">
                  <span></span>

                  Entregado
                </span>
              </td>

              <!-- TOTAL -->

              <td>
                <strong class="order-price"> S/ {{ formatearDinero(item.total) }} </strong>
              </td>

              <!-- OBSERVACIONES -->

              <td>
                <span v-if="item.observaciones" class="observations-text">
                  {{ item.observaciones }}
                </span>

                <span v-else class="no-observations"> Sin observaciones </span>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- VACÍO -->

        <div v-else class="empty-state">
          <div class="empty-icon">
            <i class="bi bi-receipt"></i>
          </div>

          <h3>
            {{ busquedaPedido || filtroEstado ? 'No encontramos pedidos' : 'Aún no hay pedidos' }}
          </h3>

          <p>
            {{
              busquedaPedido || filtroEstado
                ? 'Intenta cambiar los filtros de búsqueda.'
                : 'Registra el primer pedido del restaurante.'
            }}
          </p>

          <button
            v-if="!busquedaPedido && !filtroEstado && !mostrarFormulario"
            class="empty-button"
            @click="abrirNuevoPedido"
          >
            <i class="bi bi-plus-lg"></i>

            Crear pedido
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* =====================================================
   GENERAL
===================================================== */

.pedidos-page {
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

  color: #fff;

  font-size: 36px;
  font-weight: 750;

  letter-spacing: -1px;
}

.page-description {
  margin: 7px 0 0;

  color: #71839a;

  font-size: 14px;
}

.btn-nuevo,
.btn-cerrar-pedido {
  height: 46px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 9px;

  padding: 0 20px;

  border-radius: 12px;

  font-size: 13px;
  font-weight: 650;

  transition: 0.2s;
}

.btn-nuevo {
  border: 1px solid #ff5a2a;

  background: #ff5a2a;

  color: white;

  box-shadow: 0 8px 25px rgba(255, 90, 42, 0.18);
}

.btn-nuevo:hover {
  background: #ff6a3d;

  transform: translateY(-2px);
}

.btn-cerrar-pedido {
  border: 1px solid #293a4e;

  background: #111b27;

  color: #91a1b4;
}

.btn-cerrar-pedido:hover {
  border-color: #40546a;

  color: white;
}

/* =====================================================
   ESTADÍSTICAS
===================================================== */

.summary-grid {
  display: grid;

  grid-template-columns: repeat(5, minmax(0, 1fr));

  gap: 14px;

  margin-bottom: 20px;
}

.summary-card {
  min-height: 86px;

  display: flex;
  align-items: center;

  gap: 13px;

  padding: 16px;

  background: #111b27;

  border: 1px solid #203044;
  border-radius: 14px;
}

.summary-icon {
  width: 42px;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 11px;

  font-size: 17px;
}

.summary-icon.orange {
  color: #ff5a2a;
  background: rgba(255, 90, 42, 0.12);
}

.summary-icon.yellow {
  color: #fbbf24;
  background: rgba(251, 191, 36, 0.1);
}

.summary-icon.blue {
  color: #60a5fa;
  background: rgba(59, 130, 246, 0.1);
}

.summary-icon.green {
  color: #34d399;
  background: rgba(52, 211, 153, 0.1);
}

.summary-icon.emerald {
  color: #2dd4bf;
  background: rgba(45, 212, 191, 0.1);
}

.summary-card span {
  display: block;

  margin-bottom: 3px;

  color: #65788f;

  font-size: 10px;
}

.summary-card strong {
  color: #eef3f8;

  font-size: 19px;
  font-weight: 700;
}

.revenue-card strong {
  color: #5eead4;
}

/* =====================================================
   NUEVO PEDIDO
===================================================== */

.new-order-panel {
  overflow: hidden;

  margin-bottom: 22px;

  background: #111b27;

  border: 1px solid #26384d;
  border-radius: 17px;

  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.14);
}

.order-panel-header {
  min-height: 90px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 25px;

  padding: 19px 23px;

  background: linear-gradient(100deg, rgba(255, 90, 42, 0.07), transparent 45%);

  border-bottom: 1px solid #203044;
}

.order-header-left {
  display: flex;
  align-items: center;

  gap: 14px;
}

.order-main-icon {
  width: 48px;
  height: 48px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 13px;

  background: rgba(255, 90, 42, 0.12);

  color: #ff5a2a;

  font-size: 20px;
}

.order-header-left span {
  color: #ff5a2a;

  font-size: 9px;
  font-weight: 800;

  letter-spacing: 1.4px;
}

.order-header-left h2 {
  margin: 2px 0;

  color: #f5f8fb;

  font-size: 18px;
  font-weight: 700;
}

.order-header-left p {
  margin: 0;

  color: #60738a;

  font-size: 10px;
}

.order-total-mini {
  min-width: 150px;

  padding: 10px 15px;

  text-align: right;

  background: #0b141f;

  border: 1px solid #223449;
  border-radius: 11px;
}

.order-total-mini span {
  display: block;

  color: #65788e;

  font-size: 9px;
}

.order-total-mini strong {
  display: block;

  margin-top: 2px;

  color: #ff6b3c;

  font-size: 18px;
}

/* =====================================================
   INFORMACIÓN
===================================================== */

.order-information {
  padding: 21px 23px;

  border-bottom: 1px solid #203044;
}

.section-title {
  display: flex;
  align-items: center;

  gap: 10px;
}

.section-number {
  width: 31px;
  height: 31px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 8px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff6537;

  font-size: 9px;
  font-weight: 800;
}

.section-title h3 {
  margin: 0;

  color: #e8eef5;

  font-size: 13px;
  font-weight: 700;
}

.section-title p {
  margin: 2px 0 0;

  color: #586c83;

  font-size: 9px;
}

.order-form-grid {
  display: grid;

  grid-template-columns: 1fr 1fr 2fr;

  gap: 14px;

  margin-top: 17px;
}

.form-group-custom label {
  display: block;

  margin-bottom: 7px;

  color: #9eacbd;

  font-size: 10px;
  font-weight: 600;
}

.form-group-custom label span {
  color: #ff5a2a;
}

.input-container {
  height: 42px;

  display: flex;
  align-items: center;

  border: 1px solid #26374a;
  border-radius: 9px;

  background: #0b141f;

  transition: 0.2s;
}

.input-container:focus-within {
  border-color: rgba(255, 90, 42, 0.6);

  box-shadow: 0 0 0 3px rgba(255, 90, 42, 0.06);
}

.input-container i {
  margin-left: 12px;

  color: #63768d;

  font-size: 11px;
}

.input-container input,
.input-container select {
  width: 100%;
  height: 100%;

  padding: 0 11px;

  border: none;
  outline: none;

  background: transparent;

  color: #cbd6e2;

  font-size: 11px;
}

.input-container select option {
  background: #111b27;

  color: white;
}

.input-container input::placeholder {
  color: #4c6075;
}

/* =====================================================
   POS LAYOUT
===================================================== */

.pos-layout {
  display: grid;

  grid-template-columns: minmax(0, 1fr) 350px;
}

/* =====================================================
   PRODUCTOS
===================================================== */

.products-section {
  min-width: 0;

  padding: 22px;

  border-right: 1px solid #203044;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 20px;

  margin-bottom: 17px;
}

.product-search {
  width: 230px;
  height: 38px;

  position: relative;

  display: flex;
  align-items: center;

  background: #0b141f;

  border: 1px solid #23354a;
  border-radius: 9px;
}

.product-search > i {
  margin-left: 11px;

  color: #60738a;

  font-size: 11px;
}

.product-search input {
  width: 100%;
  height: 100%;

  padding: 0 32px 0 9px;

  border: none;
  outline: none;

  background: transparent;

  color: white;

  font-size: 10px;
}

.product-search input::placeholder {
  color: #53667b;
}

.product-search button {
  position: absolute;

  right: 6px;

  border: none;

  background: transparent;

  color: #65788e;
}

.products-grid {
  display: grid;

  grid-template-columns: repeat(3, minmax(0, 1fr));

  gap: 11px;

  max-height: 390px;

  padding-right: 4px;

  overflow-y: auto;
}

.product-card {
  min-height: 158px;

  display: flex;
  flex-direction: column;

  padding: 13px;

  text-align: left;

  border: 1px solid #223449;
  border-radius: 12px;

  background: #0d1722;

  color: white;

  transition: 0.2s;
}

.product-card:hover {
  border-color: rgba(255, 90, 42, 0.45);

  background: #101c29;

  transform: translateY(-2px);

  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}

.product-top {
  display: flex;
  justify-content: space-between;
  align-items: center;

  margin-bottom: 10px;
}

.product-icon {
  width: 34px;
  height: 34px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff6537;
}

.add-product-icon {
  width: 25px;
  height: 25px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: 1px solid #273a50;
  border-radius: 7px;

  color: #71869d;

  font-size: 10px;

  transition: 0.2s;
}

.product-card:hover .add-product-icon {
  border-color: #ff5a2a;

  background: #ff5a2a;

  color: white;
}

.product-content {
  flex: 1;
}

.product-category {
  color: #ff6537;

  font-size: 8px;
  font-weight: 700;

  text-transform: uppercase;
}

.product-content h4 {
  margin: 3px 0;

  color: #e5ecf4;

  font-size: 11px;
  font-weight: 650;
}

.product-content p {
  display: -webkit-box;

  margin: 0;

  overflow: hidden;

  color: #53677e;

  font-size: 8px;

  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.product-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;

  gap: 5px;

  margin-top: 10px;
}

.product-footer strong {
  color: #ff7043;

  font-size: 12px;
}

.product-footer span {
  color: #53677d;

  font-size: 8px;
}

.no-products {
  min-height: 220px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  text-align: center;

  color: #65788e;
}

.no-products > i {
  margin-bottom: 10px;

  font-size: 23px;
}

.no-products h4 {
  color: #b6c2d0;

  font-size: 12px;
}

.no-products p {
  font-size: 9px;
}

/* =====================================================
   CARRITO
===================================================== */

.cart-section {
  display: flex;
  flex-direction: column;

  min-height: 475px;

  background: #0e1823;
}

.cart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 18px;

  border-bottom: 1px solid #203044;
}

.cart-header span {
  color: #ff5a2a;

  font-size: 8px;
  font-weight: 800;

  letter-spacing: 1.3px;
}

.cart-header h3 {
  display: flex;
  align-items: center;

  gap: 7px;

  margin: 3px 0 0;

  color: #e9eef5;

  font-size: 14px;
}

.cart-count {
  min-width: 31px;
  height: 31px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0 8px;

  border-radius: 9px;

  background: rgba(255, 90, 42, 0.12);

  color: #ff6537;

  font-size: 11px;
  font-weight: 700;
}

.empty-cart {
  flex: 1;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  padding: 35px;

  text-align: center;
}

.empty-cart-icon {
  width: 52px;
  height: 52px;

  display: flex;
  align-items: center;
  justify-content: center;

  margin-bottom: 13px;

  border-radius: 14px;

  background: rgba(255, 90, 42, 0.08);

  color: #ff6537;

  font-size: 19px;
}

.empty-cart h4 {
  margin-bottom: 5px;

  color: #bfcbd8;

  font-size: 12px;
}

.empty-cart p {
  max-width: 190px;

  color: #52667d;

  font-size: 9px;
}

.cart-items {
  flex: 1;

  max-height: 315px;

  padding: 10px 13px;

  overflow-y: auto;
}

.cart-item {
  padding: 11px;

  margin-bottom: 8px;

  background: #0a141e;

  border: 1px solid #1f3043;
  border-radius: 10px;
}

.cart-item-top {
  display: flex;
  justify-content: space-between;

  gap: 10px;

  margin-bottom: 10px;
}

.cart-item-top strong {
  display: block;

  color: #dbe4ee;

  font-size: 10px;
}

.cart-item-top span {
  display: block;

  margin-top: 2px;

  color: #5d7188;

  font-size: 8px;
}

.remove-item {
  width: 27px;
  height: 27px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border: 1px solid rgba(239, 68, 68, 0.16);

  border-radius: 7px;

  background: rgba(239, 68, 68, 0.06);

  color: #f87171;

  font-size: 9px;
}

.cart-item-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.quantity-control {
  display: flex;
  align-items: center;

  overflow: hidden;

  border: 1px solid #25374b;
  border-radius: 8px;

  background: #0d1823;
}

.quantity-control button {
  width: 28px;
  height: 27px;

  border: none;

  background: transparent;

  color: #8394a7;

  font-size: 10px;
}

.quantity-control button:hover {
  background: rgba(255, 90, 42, 0.1);

  color: #ff6537;
}

.quantity-control span {
  min-width: 29px;

  text-align: center;

  color: #d5dee8;

  font-size: 10px;
  font-weight: 650;
}

.item-subtotal {
  color: #ff7043;

  font-size: 11px;
}

/* =====================================================
   RESUMEN CARRITO
===================================================== */

.cart-summary {
  padding: 15px 17px 17px;

  border-top: 1px solid #203044;

  background: #0b151f;
}

.summary-line {
  display: flex;
  justify-content: space-between;

  margin-bottom: 7px;

  color: #61758c;

  font-size: 9px;
}

.summary-line strong {
  color: #a6b5c5;

  font-weight: 500;
}

.cart-total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;

  margin-top: 11px;
  padding-top: 11px;

  border-top: 1px dashed #2b3c4f;
}

.cart-total span {
  color: #9babbc;

  font-size: 11px;
  font-weight: 600;
}

.cart-total strong {
  color: #ff6537;

  font-size: 20px;
}

.save-order-btn {
  width: 100%;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 7px;

  margin-top: 13px;

  border: none;
  border-radius: 9px;

  background: #ff5a2a;

  color: white;

  font-size: 11px;
  font-weight: 700;

  transition: 0.2s;
}

.save-order-btn:hover:not(:disabled) {
  background: #ff6b3d;

  transform: translateY(-1px);

  box-shadow: 0 8px 22px rgba(255, 90, 42, 0.2);
}

.save-order-btn:disabled {
  cursor: not-allowed;

  opacity: 0.42;
}

/* =====================================================
   PANEL PEDIDOS
===================================================== */

.orders-panel {
  overflow: hidden;

  background: #111b27;

  border: 1px solid #203044;
  border-radius: 17px;

  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.13);
}

.panel-header {
  min-height: 82px;

  display: flex;
  justify-content: space-between;
  align-items: center;

  gap: 20px;

  padding: 19px 23px;

  border-bottom: 1px solid #1e2c3d;
}

.panel-title-container {
  display: flex;
  align-items: center;

  gap: 12px;
}

.panel-icon {
  width: 42px;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 11px;

  background: rgba(255, 90, 42, 0.11);

  color: #ff6537;
}

.panel-title-container h2 {
  margin: 0 0 3px;

  color: #f1f5f9;

  font-size: 15px;
  font-weight: 700;
}

.panel-title-container p {
  margin: 0;

  color: #61758b;

  font-size: 10px;
}

/* =====================================================
   BUSCADOR
===================================================== */

.search-box {
  width: 280px;
  height: 40px;

  position: relative;

  display: flex;
  align-items: center;

  background: #0b141f;

  border: 1px solid #213247;
  border-radius: 10px;
}

.search-box:focus-within {
  border-color: rgba(255, 90, 42, 0.55);
}

.search-box > i {
  margin-left: 12px;

  color: #63768e;

  font-size: 12px;
}

.search-box input {
  width: 100%;
  height: 100%;

  padding: 0 35px 0 10px;

  border: none;
  outline: none;

  background: transparent;

  color: #dce5ef;

  font-size: 11px;
}

.search-box input::placeholder {
  color: #53657a;
}

.search-box button {
  position: absolute;

  right: 7px;

  border: none;

  background: transparent;

  color: #71839a;

  font-size: 10px;
}

/* =====================================================
   FILTROS
===================================================== */

.filters-container {
  min-height: 60px;

  display: flex;
  align-items: center;

  gap: 10px;

  padding: 11px 23px;

  background: #0f1823;

  border-bottom: 1px solid #1e2c3d;
}

.filter-title {
  display: flex;
  align-items: center;

  gap: 6px;

  margin-right: 4px;

  color: #657990;

  font-size: 10px;
  font-weight: 650;
}

.filter-select {
  height: 36px;

  display: flex;
  align-items: center;

  overflow: hidden;

  background: #0b141f;

  border: 1px solid #24364a;
  border-radius: 8px;
}

.filter-select i {
  margin-left: 11px;

  color: #61758c;

  font-size: 10px;
}

.filter-select select {
  height: 100%;

  padding: 0 27px 0 8px;

  border: none;
  outline: none;

  background: #0b141f;

  color: #a5b4c5;

  font-size: 10px;
}

.clear-filters {
  display: flex;
  align-items: center;

  gap: 5px;

  padding: 7px 10px;

  border: none;

  background: transparent;

  color: #74869b;

  font-size: 9px;
}

.clear-filters:hover {
  color: #ff6537;
}

/* =====================================================
   TABLA
===================================================== */

.table-container {
  width: 100%;

  overflow-x: auto;
}

.orders-table {
  width: 100%;

  border-collapse: collapse;
}

.orders-table thead {
  background: #0d1722;
}

.orders-table th {
  padding: 13px 17px;

  color: #61748b;

  font-size: 8px;
  font-weight: 750;

  letter-spacing: 1px;

  border-bottom: 1px solid #1d2b3b;

  white-space: nowrap;
}

.orders-table td {
  padding: 14px 17px;

  vertical-align: middle;

  color: #aab8c8;

  font-size: 10px;

  border-bottom: 1px solid rgba(32, 48, 68, 0.65);
}

.orders-table tbody tr {
  transition: 0.2s;
}

.orders-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.018);
}

.orders-table tbody tr:last-child td {
  border-bottom: none;
}

/* =====================================================
   ID PEDIDO
===================================================== */

.order-id {
  display: flex;
  align-items: center;

  gap: 9px;
}

.order-id-icon {
  width: 34px;
  height: 34px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  background: rgba(255, 90, 42, 0.09);

  color: #ff6537;
}

.order-id strong {
  display: block;

  color: #dce5ef;

  font-size: 10px;
}

.order-id span {
  display: block;

  margin-top: 2px;

  color: #53677e;

  font-size: 8px;
}

/* =====================================================
   CLIENTE
===================================================== */

.client-info {
  display: flex;
  align-items: center;

  gap: 9px;
}

.client-avatar {
  width: 32px;
  height: 32px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border: 1px solid #294058;
  border-radius: 50%;

  background: #152334;

  color: #89a4c0;

  font-size: 8px;
  font-weight: 700;
}

.client-info strong {
  display: block;

  max-width: 150px;

  overflow: hidden;

  color: #d8e1eb;

  font-size: 9px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.client-info span {
  display: block;

  max-width: 150px;

  margin-top: 2px;

  overflow: hidden;

  color: #53677d;

  font-size: 7px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

/* =====================================================
   MESA
===================================================== */

.table-badge {
  width: fit-content;

  display: flex;
  align-items: center;

  gap: 6px;

  padding: 6px 8px;

  border: 1px solid rgba(59, 130, 246, 0.15);

  border-radius: 7px;

  background: rgba(59, 130, 246, 0.06);

  color: #7ca9dd;

  font-size: 9px;
}

/* =====================================================
   ESTADOS
===================================================== */

.order-status {
  width: fit-content;

  display: inline-flex;
  align-items: center;

  gap: 6px;

  padding: 5px 8px;

  border-radius: 20px;

  font-size: 8px;
  font-weight: 650;
}

.order-status > span {
  width: 5px;
  height: 5px;

  border-radius: 50%;
}

.order-status.pending {
  color: #fbbf24;

  background: rgba(251, 191, 36, 0.07);

  border: 1px solid rgba(251, 191, 36, 0.15);
}

.order-status.pending > span {
  background: #fbbf24;
}

.order-status.preparing {
  color: #60a5fa;

  background: rgba(59, 130, 246, 0.07);

  border: 1px solid rgba(59, 130, 246, 0.15);
}

.order-status.preparing > span {
  background: #60a5fa;
}

.order-status.ready {
  color: #34d399;

  background: rgba(52, 211, 153, 0.07);

  border: 1px solid rgba(52, 211, 153, 0.15);
}

.order-status.ready > span {
  background: #34d399;
}

.order-status.delivered {
  color: #a78bfa;

  background: rgba(139, 92, 246, 0.07);

  border: 1px solid rgba(139, 92, 246, 0.15);
}

.order-status.delivered > span {
  background: #a78bfa;
}

.order-price {
  color: #5eead4;

  font-size: 10px;
}

.observations-text {
  display: block;

  max-width: 210px;

  overflow: hidden;

  color: #8394a7;

  font-size: 9px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-observations {
  color: #44586e;

  font-size: 9px;
  font-style: italic;
}

/* =====================================================
   LOADING / EMPTY
===================================================== */

.loading-state,
.empty-state {
  min-height: 260px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  padding: 40px;

  text-align: center;
}

.spinner-custom {
  width: 27px;
  height: 27px;

  margin-bottom: 13px;

  color: #ff5a2a;
}

.loading-state p {
  color: #71839a;

  font-size: 10px;
}

.empty-icon {
  width: 54px;
  height: 54px;

  display: flex;
  align-items: center;
  justify-content: center;

  margin-bottom: 13px;

  border-radius: 14px;

  background: rgba(255, 90, 42, 0.09);

  color: #ff6537;

  font-size: 20px;
}

.empty-state h3 {
  margin-bottom: 5px;

  color: #dce5ef;

  font-size: 14px;
}

.empty-state p {
  color: #61758b;

  font-size: 10px;
}

.empty-button {
  display: flex;
  align-items: center;

  gap: 6px;

  margin-top: 10px;

  padding: 8px 12px;

  border: 1px solid rgba(255, 90, 42, 0.28);

  border-radius: 8px;

  background: rgba(255, 90, 42, 0.09);

  color: #ff6537;

  font-size: 10px;
}

/* =====================================================
   SCROLL
===================================================== */

.products-grid::-webkit-scrollbar,
.cart-items::-webkit-scrollbar {
  width: 5px;
}

.products-grid::-webkit-scrollbar-track,
.cart-items::-webkit-scrollbar-track {
  background: transparent;
}

.products-grid::-webkit-scrollbar-thumb,
.cart-items::-webkit-scrollbar-thumb {
  background: #26384c;

  border-radius: 10px;
}

/* =====================================================
   RESPONSIVE
===================================================== */

@media (max-width: 1250px) {
  .summary-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 1000px) {
  .pos-layout {
    grid-template-columns: 1fr;
  }

  .products-section {
    border-right: none;
    border-bottom: 1px solid #203044;
  }

  .cart-section {
    min-height: auto;
  }

  .order-form-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .observations {
    grid-column: 1 / -1;
  }
}

@media (max-width: 768px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .btn-nuevo,
  .btn-cerrar-pedido {
    width: 100%;
  }

  .summary-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .order-panel-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-total-mini {
    width: 100%;

    text-align: left;
  }

  .order-form-grid {
    grid-template-columns: 1fr;
  }

  .observations {
    grid-column: auto;
  }

  .section-header {
    align-items: stretch;
    flex-direction: column;
  }

  .product-search {
    width: 100%;
  }

  .products-grid {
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

  .orders-table {
    min-width: 850px;
  }

  .page-title {
    font-size: 30px;
  }
}
</style>
