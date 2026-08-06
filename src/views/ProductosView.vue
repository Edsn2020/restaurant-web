<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'
import { Modal } from 'bootstrap'

const productos = ref([])
const categorias = ref([])

const id = ref(null)

const categoria_id = ref('')
const nombre = ref('')
const descripcion = ref('')
const precio = ref('')
const stock = ref('')
const estado = ref(true)

const imagen = ref(null)
const imagenPreview = ref(null)
const imagenActual = ref(null)

const busqueda = ref('')
const filtroCategoria = ref('')
const filtroEstado = ref('')

const cargando = ref(false)
const guardando = ref(false)

let modal = null

/* =====================================================
   PRODUCTOS FILTRADOS
===================================================== */

const productosFiltrados = computed(() => {
  return productos.value.filter((producto) => {
    const texto = busqueda.value.toLowerCase().trim()

    const coincideBusqueda =
      !texto ||
      producto.nombre?.toLowerCase().includes(texto) ||
      producto.descripcion?.toLowerCase().includes(texto) ||
      producto.categoria?.nombre?.toLowerCase().includes(texto)

    const coincideCategoria =
      !filtroCategoria.value || String(producto.categoria_id) === String(filtroCategoria.value)

    const coincideEstado =
      filtroEstado.value === '' || String(Number(producto.estado)) === filtroEstado.value

    return coincideBusqueda && coincideCategoria && coincideEstado
  })
})

/* =====================================================
   ESTADÍSTICAS
===================================================== */

const productosActivos = computed(() => {
  return productos.value.filter((producto) => producto.estado === true || producto.estado === 1)
    .length
})

const productosSinStock = computed(() => {
  return productos.value.filter((producto) => Number(producto.stock) <= 0).length
})

/* =====================================================
   CARGAR DATOS
===================================================== */

async function cargarProductos() {
  cargando.value = true

  try {
    const res = await api.get('/productos')

    productos.value = res.data
  } catch (error) {
    console.error('Error al cargar productos:', error)
  } finally {
    cargando.value = false
  }
}

async function cargarCategorias() {
  try {
    const res = await api.get('/categorias')

    categorias.value = res.data
  } catch (error) {
    console.error('Error al cargar categorías:', error)
  }
}

/* =====================================================
   IMAGEN DEL PRODUCTO
===================================================== */

function seleccionarImagen(event) {
  const archivo = event.target.files[0]

  if (!archivo) return

  const tiposPermitidos = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

  if (!tiposPermitidos.includes(archivo.type)) {
    alert('Selecciona una imagen JPG, PNG o WEBP.')
    event.target.value = ''
    return
  }

  if (archivo.size > 5 * 1024 * 1024) {
    alert('La imagen no puede superar los 5 MB.')
    event.target.value = ''
    return
  }

  imagen.value = archivo

  if (imagenPreview.value?.startsWith('blob:')) {
    URL.revokeObjectURL(imagenPreview.value)
  }

  imagenPreview.value = URL.createObjectURL(archivo)
}

function quitarImagenSeleccionada() {
  if (imagenPreview.value?.startsWith('blob:')) {
    URL.revokeObjectURL(imagenPreview.value)
  }

  imagen.value = null
  imagenPreview.value = imagenActual.value
}

function urlImagen(ruta) {
  if (!ruta) return null

  if (ruta.startsWith('http://') || ruta.startsWith('https://')) {
    return ruta
  }

  return `https://restaurant-api-production-bcac.up.railway.app/storage/${ruta}`
}

/* =====================================================
   NUEVO PRODUCTO
===================================================== */

function nuevo() {
  id.value = null

  categoria_id.value = ''
  nombre.value = ''
  descripcion.value = ''
  precio.value = ''
  stock.value = ''
  estado.value = true

  imagen.value = null
  imagenPreview.value = null
  imagenActual.value = null

  modal.show()
}

/* =====================================================
   EDITAR PRODUCTO
===================================================== */

function editar(producto) {
  id.value = producto.id

  categoria_id.value = producto.categoria_id
  nombre.value = producto.nombre
  descripcion.value = producto.descripcion || ''
  precio.value = producto.precio
  stock.value = producto.stock

  estado.value = producto.estado === true || producto.estado === 1

  imagen.value = null
  imagenActual.value = producto.imagen || null
  imagenPreview.value = producto.imagen ? urlImagen(producto.imagen) : null

  modal.show()
}

/* =====================================================
   GUARDAR
===================================================== */

async function guardar() {
  if (!categoria_id.value) {
    alert('Selecciona una categoría.')
    return
  }

  if (!nombre.value.trim()) {
    alert('Ingresa el nombre del producto.')
    return
  }

  if (precio.value === '' || Number(precio.value) < 0) {
    alert('Ingresa un precio válido.')
    return
  }

  if (stock.value === '' || Number(stock.value) < 0) {
    alert('Ingresa un stock válido.')
    return
  }

  guardando.value = true

  try {
    const datos = new FormData()

    datos.append('categoria_id', categoria_id.value)
    datos.append('nombre', nombre.value.trim())
    datos.append('descripcion', descripcion.value.trim())
    datos.append('precio', precio.value)
    datos.append('stock', stock.value)
    datos.append('estado', estado.value ? '1' : '0')

    if (imagen.value) {
      datos.append('imagen', imagen.value)
    }

    if (id.value === null) {
      await api.post('/productos', datos)
    } else {
      // Laravel maneja mejor archivos usando POST + _method
      datos.append('_method', 'PUT')

      await api.post('/productos/' + id.value, datos)
    }

    modal.hide()

    await cargarProductos()
  } catch (error) {
    console.error('Error al guardar producto:', error)

    if (error.response?.data?.errors) {
      const errores = Object.values(error.response.data.errors).flat().join('\n')

      alert(errores)
    } else if (error.response?.data?.message) {
      alert(error.response.data.message)
    } else {
      alert('No se pudo guardar el producto.')
    }
  } finally {
    guardando.value = false
  }
}

/* =====================================================
   ELIMINAR
===================================================== */

async function eliminar(productoId) {
  const confirmar = confirm(
    '¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer.',
  )

  if (!confirmar) return

  try {
    await api.delete('/productos/' + productoId)

    await cargarProductos()
  } catch (error) {
    console.error('Error al eliminar producto:', error)

    alert('No se pudo eliminar el producto.')
  }
}

/* =====================================================
   STOCK
===================================================== */

function claseStock(stockProducto) {
  const cantidad = Number(stockProducto)

  if (cantidad <= 0) {
    return 'stock-empty'
  }

  if (cantidad <= 5) {
    return 'stock-low'
  }

  return 'stock-good'
}

function textoStock(stockProducto) {
  const cantidad = Number(stockProducto)

  if (cantidad <= 0) {
    return 'Sin stock'
  }

  if (cantidad <= 5) {
    return 'Stock bajo'
  }

  return 'Disponible'
}

/* =====================================================
   MONTO
===================================================== */

function formatearPrecio(precioProducto) {
  const numero = Number(precioProducto)

  if (Number.isNaN(numero)) {
    return '0.00'
  }

  return numero.toFixed(2)
}

/* =====================================================
   LIMPIAR FILTROS
===================================================== */

function limpiarFiltros() {
  filtroCategoria.value = ''
  filtroEstado.value = ''
  busqueda.value = ''
}

/* =====================================================
   MOUNT
===================================================== */

onMounted(() => {
  cargarProductos()

  cargarCategorias()

  modal = new Modal(document.getElementById('modalProducto'))
})
</script>

<template>
  <div class="productos-page">
    <!-- =================================================
         CABECERA
    ================================================== -->

    <div class="page-header">
      <div>
        <span class="page-label"> GESTIÓN DEL MENÚ </span>

        <h1 class="page-title">Productos</h1>

        <p class="page-description">
          Administra los productos, precios, stock y disponibilidad del menú.
        </p>
      </div>

      <button class="btn-nuevo" @click="nuevo">
        <i class="bi bi-plus-lg"></i>

        <span> Nuevo producto </span>
      </button>
    </div>

    <!-- =================================================
         RESUMEN
    ================================================== -->

    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-icon orange">
          <i class="bi bi-box-seam"></i>
        </div>

        <div>
          <span>Total productos</span>

          <strong>
            {{ productos.length }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon green">
          <i class="bi bi-check-circle"></i>
        </div>

        <div>
          <span>Productos activos</span>

          <strong>
            {{ productosActivos }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon blue">
          <i class="bi bi-grid"></i>
        </div>

        <div>
          <span>Categorías</span>

          <strong>
            {{ categorias.length }}
          </strong>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon red">
          <i class="bi bi-exclamation-triangle"></i>
        </div>

        <div>
          <span>Sin stock</span>

          <strong>
            {{ productosSinStock }}
          </strong>
        </div>
      </div>
    </div>

    <!-- =================================================
         PANEL PRINCIPAL
    ================================================== -->

    <div class="products-panel">
      <!-- HEADER PANEL -->

      <div class="panel-header">
        <div class="panel-title-container">
          <div class="panel-icon">
            <i class="bi bi-box-seam"></i>
          </div>

          <div>
            <h2>Catálogo de productos</h2>

            <p>
              {{ productosFiltrados.length }}
              {{
                productosFiltrados.length === 1 ? 'producto encontrado' : 'productos encontrados'
              }}
            </p>
          </div>
        </div>

        <!-- BUSCADOR -->

        <div class="search-box">
          <i class="bi bi-search"></i>

          <input v-model="busqueda" type="text" placeholder="Buscar producto..." />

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

          <span> Filtros </span>
        </div>

        <div class="filter-select">
          <i class="bi bi-grid"></i>

          <select v-model="filtroCategoria">
            <option value="">Todas las categorías</option>

            <option v-for="categoria in categorias" :key="categoria.id" :value="categoria.id">
              {{ categoria.nombre }}
            </option>
          </select>
        </div>

        <div class="filter-select">
          <i class="bi bi-toggle-on"></i>

          <select v-model="filtroEstado">
            <option value="">Todos los estados</option>

            <option value="1">Activos</option>

            <option value="0">Inactivos</option>
          </select>
        </div>

        <button
          v-if="filtroCategoria || filtroEstado || busqueda"
          class="clear-filters"
          @click="limpiarFiltros"
        >
          <i class="bi bi-x-circle"></i>
          Limpiar filtros
        </button>
      </div>

      <!-- =================================================
           TABLA
      ================================================== -->

      <div class="table-container">
        <!-- CARGANDO -->

        <div v-if="cargando" class="loading-state">
          <div class="spinner-border spinner-custom" role="status"></div>

          <p>Cargando productos...</p>
        </div>

        <!-- TABLA -->

        <table v-else-if="productosFiltrados.length" class="products-table">
          <thead>
            <tr>
              <th class="column-id">ID</th>

              <th>PRODUCTO</th>

              <th>CATEGORÍA</th>

              <th>PRECIO</th>

              <th>STOCK</th>

              <th>ESTADO</th>

              <th class="column-actions">ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="producto in productosFiltrados" :key="producto.id">
              <!-- ID -->

              <td>
                <span class="id-badge"> #{{ producto.id }} </span>
              </td>

              <!-- PRODUCTO -->

              <td>
                <div class="product-info">
                  <div class="product-icon">
                    <img
                      v-if="producto.imagen"
                      :src="urlImagen(producto.imagen)"
                      :alt="producto.nombre"
                      class="product-thumbnail"
                    />

                    <i v-else class="bi bi-box-seam"></i>
                  </div>

                  <div class="product-text">
                    <strong>
                      {{ producto.nombre }}
                    </strong>

                    <span>
                      {{ producto.descripcion || 'Sin descripción' }}
                    </span>
                  </div>
                </div>
              </td>

              <!-- CATEGORÍA -->

              <td>
                <span class="category-badge">
                  <i class="bi bi-tag"></i>

                  {{ producto.categoria?.nombre || 'Sin categoría' }}
                </span>
              </td>

              <!-- PRECIO -->

              <td>
                <div class="price">
                  <span>S/</span>

                  {{ formatearPrecio(producto.precio) }}
                </div>
              </td>

              <!-- STOCK -->

              <td>
                <div class="stock-container" :class="claseStock(producto.stock)">
                  <strong>
                    {{ producto.stock }}
                  </strong>

                  <span>
                    {{ textoStock(producto.stock) }}
                  </span>
                </div>
              </td>

              <!-- ESTADO -->

              <td>
                <span
                  v-if="producto.estado === true || producto.estado === 1"
                  class="status active"
                >
                  <span class="status-dot"></span>

                  Activo
                </span>

                <span v-else class="status inactive">
                  <span class="status-dot"></span>

                  Inactivo
                </span>
              </td>

              <!-- ACCIONES -->

              <td>
                <div class="action-buttons">
                  <button
                    class="action-btn edit-btn"
                    title="Editar producto"
                    @click="editar(producto)"
                  >
                    <i class="bi bi-pencil-square"></i>
                  </button>

                  <button
                    class="action-btn delete-btn"
                    title="Eliminar producto"
                    @click="eliminar(producto.id)"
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
            <i class="bi bi-box-seam"></i>
          </div>

          <h3>
            {{
              busqueda || filtroCategoria || filtroEstado
                ? 'No encontramos productos'
                : 'Aún no hay productos'
            }}
          </h3>

          <p v-if="busqueda || filtroCategoria || filtroEstado">
            Intenta cambiar los filtros o la búsqueda.
          </p>

          <p v-else>Registra tu primer producto para comenzar a construir el menú.</p>

          <button
            v-if="!busqueda && !filtroCategoria && !filtroEstado"
            class="empty-button"
            @click="nuevo"
          >
            <i class="bi bi-plus-lg"></i>

            Crear producto
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================
         MODAL PRODUCTO
    ================================================== -->

    <div id="modalProducto" class="modal fade" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-lg">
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
                  {{ id === null ? 'Nuevo producto' : 'Editar producto' }}
                </h5>
              </div>
            </div>

            <button class="modal-close" data-bs-dismiss="modal">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <!-- BODY -->

          <div class="custom-modal-body">
            <div class="form-row">
              <!-- NOMBRE -->

              <div class="form-group-custom">
                <label>
                  Nombre del producto
                  <span>*</span>
                </label>

                <div class="input-container">
                  <i class="bi bi-box-seam"></i>

                  <input v-model="nombre" type="text" placeholder="Ej. Hamburguesa clásica" />
                </div>
              </div>

              <!-- CATEGORÍA -->

              <div class="form-group-custom">
                <label>
                  Categoría
                  <span>*</span>
                </label>

                <div class="select-container">
                  <i class="bi bi-grid"></i>

                  <select v-model="categoria_id">
                    <option value="">Seleccione categoría</option>

                    <option
                      v-for="categoria in categorias"
                      :key="categoria.id"
                      :value="categoria.id"
                    >
                      {{ categoria.nombre }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <!-- DESCRIPCIÓN -->

            <div class="form-group-custom">
              <label> Descripción </label>

              <div class="textarea-container">
                <textarea
                  v-model="descripcion"
                  rows="3"
                  placeholder="Describe brevemente el producto..."
                ></textarea>
              </div>

              <small> La descripción es opcional. </small>
            </div>
            <!-- IMAGEN DEL PRODUCTO -->

            <div class="form-group-custom">
              <label>Imagen del producto</label>

              <div class="product-image-uploader">
                <!-- SIN IMAGEN -->
                <div v-if="!imagenPreview" class="image-empty">
                  <div class="image-empty-icon">
                    <i class="bi bi-image"></i>
                  </div>

                  <div>
                    <strong>Agrega una foto del producto</strong>
                    <span>JPG, PNG o WEBP · Máximo 5 MB</span>
                  </div>
                </div>

                <!-- VISTA PREVIA -->
                <div v-else class="image-preview-container">
                  <img :src="imagenPreview" alt="Vista previa del producto" class="image-preview" />

                  <button
                    v-if="imagen"
                    type="button"
                    class="remove-image"
                    @click="quitarImagenSeleccionada"
                    title="Quitar imagen seleccionada"
                  >
                    <i class="bi bi-x-lg"></i>
                  </button>
                </div>

                <!-- BOTONES -->
                <div class="image-actions">
                  <label class="image-action-btn">
                    <i class="bi bi-upload"></i>

                    <span>
                      {{ imagenPreview ? 'Cambiar imagen' : 'Subir imagen' }}
                    </span>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      @change="seleccionarImagen"
                    />
                  </label>

                  <label class="image-action-btn camera-btn">
                    <i class="bi bi-camera"></i>

                    <span>Tomar foto</span>

                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      hidden
                      @change="seleccionarImagen"
                    />
                  </label>
                </div>
              </div>

              <small>
                Puedes seleccionar una imagen de tu dispositivo o tomar una fotografía.
              </small>
            </div>

            <div class="form-row">
              <!-- PRECIO -->

              <div class="form-group-custom">
                <label>
                  Precio
                  <span>*</span>
                </label>

                <div class="input-container">
                  <span class="input-prefix"> S/ </span>

                  <input v-model="precio" type="number" min="0" step="0.01" placeholder="0.00" />
                </div>
              </div>

              <!-- STOCK -->

              <div class="form-group-custom">
                <label>
                  Stock
                  <span>*</span>
                </label>

                <div class="input-container">
                  <i class="bi bi-boxes"></i>

                  <input v-model="stock" type="number" min="0" placeholder="0" />
                </div>
              </div>
            </div>

            <!-- ESTADO -->

            <div class="status-form">
              <div>
                <div class="status-form-icon">
                  <i class="bi bi-power"></i>
                </div>

                <div>
                  <strong> Producto activo </strong>

                  <span> El producto estará disponible en el sistema. </span>
                </div>
              </div>

              <label class="switch">
                <input v-model="estado" type="checkbox" />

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

              {{ guardando ? 'Guardando...' : id === null ? 'Crear producto' : 'Guardar cambios' }}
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

.productos-page {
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

.summary-icon.blue {
  color: #60a5fa;
  background: rgba(59, 130, 246, 0.11);
}

.summary-icon.red {
  color: #f87171;
  background: rgba(239, 68, 68, 0.1);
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

.products-panel {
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

  border: 1px solid #24364a;
  border-radius: 9px;

  background: #0b141f;

  overflow: hidden;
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

.products-table {
  width: 100%;

  border-collapse: collapse;
}

.products-table thead {
  background: #0d1722;
}

.products-table th {
  padding: 14px 18px;

  color: #61748b;

  font-size: 9px;
  font-weight: 750;

  letter-spacing: 1px;

  border-bottom: 1px solid #1d2b3b;

  white-space: nowrap;
}

.products-table td {
  padding: 16px 18px;

  vertical-align: middle;

  color: #aab8c8;

  font-size: 12px;

  border-bottom: 1px solid rgba(32, 48, 68, 0.65);
}

.products-table tbody tr {
  transition: 0.2s;
}

.products-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.018);
}

.products-table tbody tr:last-child td {
  border-bottom: none;
}

.column-id {
  width: 70px;
}

.column-actions {
  width: 110px;

  text-align: center;
}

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
   PRODUCTO
===================================================== */

.product-info {
  min-width: 190px;

  display: flex;
  align-items: center;

  gap: 11px;
}

.product-icon {
  width: 45px;
  height: 45px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 10px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 16px;

  /* Para que la imagen respete los bordes redondeados */
  overflow: hidden;
}

/* FOTO DEL PRODUCTO */
.product-thumbnail {
  width: 100%;
  height: 100%;

  display: block;

  object-fit: cover;
}

.product-text {
  min-width: 0;
}

.product-text strong {
  display: block;

  color: #e9eef5;

  font-size: 12px;
  font-weight: 650;
}

.product-text span {
  display: block;

  max-width: 220px;

  margin-top: 3px;

  overflow: hidden;

  color: #53677e;

  font-size: 10px;

  white-space: nowrap;

  text-overflow: ellipsis;
}

/* =====================================================
   CATEGORÍA
===================================================== */

.category-badge {
  display: inline-flex;
  align-items: center;

  gap: 6px;

  padding: 6px 9px;

  border: 1px solid rgba(139, 92, 246, 0.2);

  border-radius: 8px;

  background: rgba(139, 92, 246, 0.08);

  color: #a78bfa;

  font-size: 10px;

  white-space: nowrap;
}

/* =====================================================
   PRECIO
===================================================== */

.price {
  color: #e7edf4;

  font-size: 13px;
  font-weight: 700;

  white-space: nowrap;
}

.price span {
  margin-right: 2px;

  color: #34d399;

  font-size: 10px;
}

/* =====================================================
   STOCK
===================================================== */

.stock-container {
  display: flex;
  flex-direction: column;

  gap: 2px;
}

.stock-container strong {
  font-size: 13px;
}

.stock-container span {
  font-size: 9px;
}

.stock-good strong {
  color: #dce6ef;
}

.stock-good span {
  color: #65788e;
}

.stock-low strong {
  color: #fbbf24;
}

.stock-low span {
  color: #a97d20;
}

.stock-empty strong {
  color: #f87171;
}

.stock-empty span {
  color: #a94d54;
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

.status.active {
  background: rgba(52, 211, 153, 0.08);

  color: #34d399;

  border: 1px solid rgba(52, 211, 153, 0.16);
}

.status.active .status-dot {
  background: #34d399;

  box-shadow: 0 0 7px rgba(52, 211, 153, 0.6);
}

.status.inactive {
  background: rgba(239, 68, 68, 0.07);

  color: #f87171;

  border: 1px solid rgba(239, 68, 68, 0.15);
}

.status.inactive .status-dot {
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
   VACÍO / LOADING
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

.form-row {
  display: grid;

  grid-template-columns: repeat(2, minmax(0, 1fr));

  gap: 16px;
}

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

.input-container,
.select-container {
  height: 44px;

  display: flex;
  align-items: center;

  border: 1px solid #26374a;
  border-radius: 10px;

  background: #0b141f;

  transition: 0.2s;
}

.input-container:focus-within,
.select-container:focus-within,
.textarea-container:focus-within {
  border-color: rgba(255, 90, 42, 0.65);

  box-shadow: 0 0 0 3px rgba(255, 90, 42, 0.07);
}

.input-container i,
.select-container i {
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

.input-prefix {
  margin-left: 13px;

  color: #34d399;

  font-size: 11px;
  font-weight: 700;
}

.select-container select {
  width: 100%;
  height: 100%;

  padding: 0 12px 0 9px;

  border: none;
  outline: none;

  background: #0b141f;

  color: #c1ccda;

  font-size: 12px;
}

.textarea-container {
  overflow: hidden;

  border: 1px solid #26374a;
  border-radius: 10px;

  background: #0b141f;
}

.textarea-container textarea {
  width: 100%;

  padding: 12px 13px;

  resize: none;

  border: none;
  outline: none;

  background: transparent;

  color: white;

  font-size: 12px;
}

.input-container input::placeholder,
.textarea-container textarea::placeholder {
  color: #4e6075;
}

.form-group-custom small {
  display: block;

  margin-top: 6px;

  color: #53667c;

  font-size: 9px;
}

/* =====================================================
   SWITCH ESTADO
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
   IMAGEN PRODUCTO
===================================================== */

.product-image-uploader {
  padding: 14px;

  border: 1px solid #26374a;
  border-radius: 12px;

  background: #0b141f;
}

.image-empty {
  min-height: 100px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 13px;

  border: 1px dashed #30445b;
  border-radius: 10px;

  background: #0c1621;
}

.image-empty-icon {
  width: 42px;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 10px;

  background: rgba(255, 90, 42, 0.1);

  color: #ff5a2a;

  font-size: 18px;
}

.image-empty strong {
  display: block;

  color: #dce5ef;

  font-size: 11px;
}

.image-empty span {
  display: block;

  margin-top: 4px;

  color: #5c7087;

  font-size: 9px;
}

.image-preview-container {
  position: relative;

  width: 100%;
  height: 180px;

  overflow: hidden;

  border-radius: 10px;

  background: #080f17;
}

.image-preview {
  width: 100%;
  height: 100%;

  object-fit: contain;
}

.remove-image {
  position: absolute;

  top: 10px;
  right: 10px;

  width: 32px;
  height: 32px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 8px;

  background: rgba(15, 23, 32, 0.9);

  color: #f87171;
}

.image-actions {
  display: flex;

  gap: 9px;

  margin-top: 11px;
}

.image-action-btn {
  height: 38px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  gap: 7px;

  padding: 0 14px;

  cursor: pointer;

  border: 1px solid rgba(255, 90, 42, 0.3);
  border-radius: 9px;

  background: rgba(255, 90, 42, 0.08);

  color: #ff6b3c;

  font-size: 10px;
  font-weight: 650;

  transition: 0.2s;
}

.image-action-btn:hover {
  background: rgba(255, 90, 42, 0.16);

  border-color: rgba(255, 90, 42, 0.55);
}

.camera-btn {
  border-color: rgba(59, 130, 246, 0.3);

  background: rgba(59, 130, 246, 0.08);

  color: #60a5fa;
}

.camera-btn:hover {
  background: rgba(59, 130, 246, 0.15);

  border-color: rgba(59, 130, 246, 0.5);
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

  .form-row {
    grid-template-columns: 1fr;
  }

  .products-table {
    min-width: 950px;
  }

  .page-title {
    font-size: 30px;
  }
}
</style>
