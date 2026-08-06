<template>
  <div class="admin-layout">
    <!-- =====================================================
         SIDEBAR
    ====================================================== -->
    <aside class="sidebar">
      <!-- LOGO -->
      <div class="sidebar-brand">
        <img :src="logo" alt="RestaurantPro" class="sidebar-logo" />

        <div class="brand-text">
          <h2>RestaurantPro</h2>
          <span>ADMIN PANEL</span>
        </div>
      </div>

      <!-- MENÚ -->
      <div class="sidebar-menu">
        <p class="menu-title">PRINCIPAL</p>

        <router-link to="/dashboard" class="menu-item">
          <span class="material-symbols-rounded"> grid_view </span>

          <span>Dashboard</span>
        </router-link>

        <p class="menu-title second-title">GESTIÓN</p>

        <router-link to="/categorias" class="menu-item">
          <span class="material-symbols-rounded"> category </span>

          <span>Categorías</span>
        </router-link>

        <router-link to="/productos" class="menu-item">
          <span class="material-symbols-rounded"> restaurant_menu </span>

          <span>Productos</span>
        </router-link>

        <router-link to="/mesas" class="menu-item">
          <span class="material-symbols-rounded"> table_restaurant </span>

          <span>Mesas</span>
        </router-link>

        <router-link to="/pedidos" class="menu-item">
          <span class="material-symbols-rounded"> receipt_long </span>

          <span>Pedidos</span>

          <span v-if="pedidosPendientes > 0" class="menu-badge">
            {{ pedidosPendientes }}
          </span>
        </router-link>

        <router-link to="/pagos" class="menu-item">
          <span class="material-symbols-rounded"> payments </span>

          <span>Pagos</span>
        </router-link>

        <!-- Más adelante crearemos esta pantalla -->
        <router-link to="/usuarios" class="menu-item">
          <span class="material-symbols-rounded"> group </span>

          <span>Usuarios</span>
        </router-link>
      </div>

      <!-- =================================================
           PERFIL ADMIN
      ================================================== -->
      <div class="sidebar-bottom">
        <div class="admin-profile">
          <div class="admin-avatar">
            <img v-if="fotoAdmin" :src="fotoAdmin" alt="Administrador" @error="errorFoto" />

            <span v-else class="material-symbols-rounded"> person </span>

            <div class="online-dot"></div>
          </div>

          <div class="admin-info">
            <strong>
              {{ nombreAdmin }}
            </strong>

            <span> Administrador </span>
          </div>
        </div>

        <button class="logout-button" @click="logout">
          <span class="material-symbols-rounded"> logout </span>

          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <!-- =====================================================
         ZONA DERECHA
    ====================================================== -->
    <div class="main-area">
      <!-- =================================================
           TOPBAR
      ================================================== -->
      <header class="topbar">
        <!-- IZQUIERDA -->
        <div class="topbar-left">
          <button class="mobile-menu-button" aria-label="Abrir menú">
            <span class="material-symbols-rounded"> menu </span>
          </button>

          <div class="search-box">
            <span class="material-symbols-rounded search-icon"> search </span>

            <input type="text" placeholder="Buscar en RestaurantPro..." />

            <div class="search-shortcut">Ctrl K</div>
          </div>
        </div>

        <!-- DERECHA -->
        <div class="topbar-right">
          <!-- FECHA -->
          <div class="date-box">
            <span class="material-symbols-rounded"> calendar_today </span>

            <span>
              {{ fechaActual }}
            </span>
          </div>

          <!-- PERFIL -->
          <div class="topbar-profile">
            <div class="topbar-avatar">
              <img v-if="fotoAdmin" :src="fotoAdmin" alt="Administrador" @error="errorFoto" />

              <span v-else class="material-symbols-rounded"> person </span>
            </div>

            <div class="topbar-user-data">
              <strong>
                {{ nombreAdmin }}
              </strong>

              <span>
                {{ emailAdmin }}
              </span>
            </div>

            <span class="material-symbols-rounded arrow-down"> keyboard_arrow_down </span>
          </div>
        </div>
      </header>

      <!-- =================================================
           CONTENIDO DE LAS VISTAS
      ================================================== -->
      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import logo from '../assets/images/logo.png'

const router = useRouter()

/* =========================================================
   USUARIO
========================================================= */

let usuario = {}

try {
  usuario = JSON.parse(localStorage.getItem('user') || '{}')
} catch {
  usuario = {}
}

const nombreAdmin = computed(() => {
  if (usuario.nombre) {
    return usuario.nombre
  }

  return 'Administrador'
})

const emailAdmin = computed(() => {
  return usuario.email || 'admin@restaurantpro.com'
})

/* =========================================================
   FOTO
========================================================= */

const fotoError = ref(false)

const fotoAdmin = computed(() => {
  if (fotoError.value || !usuario.foto) {
    return null
  }

  /*
   * Foto proveniente de Google
   */
  if (usuario.foto.startsWith('http://') || usuario.foto.startsWith('https://')) {
    return usuario.foto
  }

  /*
   * Foto almacenada por Laravel
   *
   * IMPORTANTE:
   * Laravel actualmente corre en localhost:8000
   */
  return `https://restaurant-api-production-bcac.up.railway.app/storage/${usuario.foto}`
})

const errorFoto = () => {
  fotoError.value = true
}

/* =========================================================
   FECHA
========================================================= */

const fechaActual = computed(() => {
  const fecha = new Date()

  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(fecha)
})

/* =========================================================
   PEDIDOS

   Luego conectaremos este valor con Laravel.
========================================================= */

const pedidosPendientes = ref(0)

/* =========================================================
   LOGOUT
========================================================= */

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')

  router.push('/login')
}
</script>

<style scoped>
/* =========================================================
   LAYOUT
========================================================= */

.admin-layout {
  width: 100%;
  min-height: 100vh;

  display: flex;

  background: var(--rp-bg);

  color: var(--rp-text);
}

/* =========================================================
   SIDEBAR
========================================================= */

.sidebar {
  width: var(--rp-sidebar-width);
  height: 100vh;

  position: fixed;

  top: 0;
  left: 0;

  z-index: 100;

  display: flex;
  flex-direction: column;

  background: linear-gradient(180deg, rgba(255, 255, 255, 0.018), transparent), var(--rp-sidebar);

  border-right: 1px solid var(--rp-border);

  box-shadow: 10px 0 35px rgba(0, 0, 0, 0.15);
}

/* =========================================================
   LOGO
========================================================= */

.sidebar-brand {
  height: 90px;

  display: flex;
  align-items: center;

  gap: 12px;

  padding: 15px 20px;

  border-bottom: 1px solid var(--rp-border);
}

.sidebar-logo {
  width: 52px;
  height: 52px;

  object-fit: contain;

  flex-shrink: 0;
}

.brand-text h2 {
  margin: 0;

  color: white;

  font-size: 18px;

  font-weight: 700;

  letter-spacing: -0.3px;
}

.brand-text span {
  display: block;

  margin-top: 3px;

  color: var(--rp-primary);

  font-size: 9px;

  font-weight: 700;

  letter-spacing: 1.6px;
}

/* =========================================================
   MENÚ
========================================================= */

.sidebar-menu {
  flex: 1;

  padding: 20px 13px;

  overflow-y: auto;
}

.menu-title {
  padding: 0 12px;

  margin: 0 0 9px;

  color: #526070;

  font-size: 10px;

  font-weight: 700;

  letter-spacing: 1.4px;
}

.second-title {
  margin-top: 23px;
}

.menu-item {
  width: 100%;

  min-height: 47px;

  position: relative;

  display: flex;

  align-items: center;

  gap: 13px;

  padding: 0 13px;

  margin-bottom: 5px;

  border-radius: 12px;

  color: #8f9baa;

  text-decoration: none;

  font-size: 13.5px;

  font-weight: 500;

  transition: 0.22s ease;
}

.menu-item > .material-symbols-rounded {
  font-size: 21px;
}

.menu-item:hover {
  color: white;

  background: rgba(255, 255, 255, 0.045);

  transform: translateX(2px);
}

/* ACTIVO */

.menu-item.router-link-active {
  color: #ff7542;

  background: linear-gradient(90deg, rgba(255, 90, 31, 0.16), rgba(255, 90, 31, 0.06));

  font-weight: 600;
}

.menu-item.router-link-active::before {
  content: '';

  position: absolute;

  left: 0;

  width: 3px;
  height: 23px;

  border-radius: 0 6px 6px 0;

  background: var(--rp-primary);

  box-shadow: 0 0 14px rgba(255, 90, 31, 0.5);
}

.menu-item.router-link-active .material-symbols-rounded {
  color: var(--rp-primary);
}

/* PEDIDOS BADGE */

.menu-badge {
  margin-left: auto;

  min-width: 21px;

  height: 21px;

  padding: 0 6px;

  display: flex;

  align-items: center;
  justify-content: center;

  border-radius: 20px;

  background: var(--rp-primary);

  color: white;

  font-size: 10px;

  font-weight: 700;
}

/* =========================================================
   PARTE INFERIOR SIDEBAR
========================================================= */

.sidebar-bottom {
  padding: 15px 13px 17px;

  border-top: 1px solid var(--rp-border);
}

.admin-profile {
  display: flex;

  align-items: center;

  gap: 11px;

  padding: 10px;

  margin-bottom: 8px;

  border-radius: 12px;

  background: rgba(255, 255, 255, 0.025);
}

.admin-avatar {
  width: 38px;
  height: 38px;

  position: relative;

  display: flex;

  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 50%;

  overflow: visible;

  color: var(--rp-primary);

  background: var(--rp-primary-soft);

  border: 1px solid rgba(255, 90, 31, 0.18);
}

.admin-avatar img {
  width: 100%;
  height: 100%;

  object-fit: cover;

  border-radius: 50%;
}

.admin-avatar .material-symbols-rounded {
  font-size: 22px;
}

.online-dot {
  width: 9px;
  height: 9px;

  position: absolute;

  right: -1px;
  bottom: 1px;

  border-radius: 50%;

  background: #22c55e;

  border: 2px solid var(--rp-sidebar);
}

.admin-info {
  min-width: 0;

  display: flex;

  flex-direction: column;
}

.admin-info strong {
  max-width: 140px;

  overflow: hidden;

  color: #e7edf4;

  font-size: 12px;

  font-weight: 600;

  text-overflow: ellipsis;

  white-space: nowrap;
}

.admin-info span {
  margin-top: 2px;

  color: #64748b;

  font-size: 10px;
}

/* =========================================================
   LOGOUT
========================================================= */

.logout-button {
  width: 100%;

  height: 42px;

  display: flex;

  align-items: center;

  gap: 12px;

  padding: 0 12px;

  border: none;

  border-radius: 11px;

  color: #7f8b99;

  background: transparent;

  font-size: 12.5px;

  cursor: pointer;

  transition: 0.2s ease;
}

.logout-button .material-symbols-rounded {
  font-size: 19px;
}

.logout-button:hover {
  color: #fb7185;

  background: rgba(239, 68, 68, 0.08);
}

/* =========================================================
   ÁREA PRINCIPAL
========================================================= */

.main-area {
  width: calc(100% - var(--rp-sidebar-width));

  min-height: 100vh;

  margin-left: var(--rp-sidebar-width);

  background:
    radial-gradient(circle at 75% -10%, rgba(255, 90, 31, 0.045), transparent 25%), var(--rp-bg);
}

/* =========================================================
   TOPBAR
========================================================= */

.topbar {
  height: 72px;

  position: sticky;

  top: 0;

  z-index: 80;

  display: flex;

  align-items: center;

  justify-content: space-between;

  padding: 0 30px;

  background: rgba(11, 16, 23, 0.88);

  backdrop-filter: blur(15px);

  border-bottom: 1px solid var(--rp-border);
}

.topbar-left,
.topbar-right {
  display: flex;

  align-items: center;
}

.topbar-left {
  gap: 12px;
}

.topbar-right {
  gap: 11px;
}

/* =========================================================
   BUSCADOR
========================================================= */

.search-box {
  width: 340px;

  height: 42px;

  display: flex;

  align-items: center;

  position: relative;
}

.search-box input {
  width: 100%;
  height: 100%;

  padding: 0 68px 0 42px;

  border: 1px solid var(--rp-border);

  border-radius: 11px;

  outline: none;

  color: #dce4ec;

  background: #111923;

  font-size: 12px;

  transition: 0.2s ease;
}

.search-box input::placeholder {
  color: #566474;
}

.search-box input:focus {
  border-color: rgba(255, 90, 31, 0.45);

  box-shadow: 0 0 0 3px rgba(255, 90, 31, 0.06);
}

.search-icon {
  position: absolute;

  left: 13px;

  z-index: 2;

  color: #637181;

  font-size: 19px;
}

.search-shortcut {
  position: absolute;

  right: 9px;

  padding: 3px 7px;

  border: 1px solid var(--rp-border);

  border-radius: 6px;

  color: #667586;

  background: rgba(255, 255, 255, 0.025);

  font-size: 9px;
}

/* =========================================================
   FECHA
========================================================= */

.date-box {
  display: flex;

  align-items: center;

  gap: 7px;

  padding: 0 9px;

  color: #718093;

  font-size: 11px;
}

.date-box .material-symbols-rounded {
  font-size: 17px;
}

/* =========================================================
   BOTÓN TOPBAR
========================================================= */

.topbar-icon-button {
  width: 38px;
  height: 38px;

  position: relative;

  display: flex;

  align-items: center;
  justify-content: center;

  border: 1px solid var(--rp-border);

  border-radius: 10px;

  color: #8190a0;

  background: #111923;

  cursor: pointer;

  transition: 0.2s ease;
}

.topbar-icon-button:hover {
  color: white;

  border-color: rgba(255, 255, 255, 0.12);

  background: #18222e;
}

.topbar-icon-button .material-symbols-rounded {
  font-size: 19px;
}

.notification-dot {
  width: 6px;
  height: 6px;

  position: absolute;

  top: 8px;
  right: 8px;

  border-radius: 50%;

  background: var(--rp-primary);

  box-shadow: 0 0 7px rgba(255, 90, 31, 0.7);
}

.topbar-separator {
  width: 1px;
  height: 28px;

  margin: 0 3px;

  background: var(--rp-border);
}

/* =========================================================
   PERFIL TOPBAR
========================================================= */

.topbar-profile {
  display: flex;

  align-items: center;

  gap: 9px;

  padding: 5px 8px;

  border-radius: 11px;

  cursor: pointer;

  transition: 0.2s ease;
}

.topbar-profile:hover {
  background: rgba(255, 255, 255, 0.035);
}

.topbar-avatar {
  width: 35px;
  height: 35px;

  display: flex;

  align-items: center;
  justify-content: center;

  overflow: hidden;

  border-radius: 50%;

  color: var(--rp-primary);

  background: var(--rp-primary-soft);

  border: 1px solid rgba(255, 90, 31, 0.2);
}

.topbar-avatar img {
  width: 100%;
  height: 100%;

  object-fit: cover;
}

.topbar-avatar .material-symbols-rounded {
  font-size: 20px;
}

.topbar-user-data {
  display: flex;

  flex-direction: column;
}

.topbar-user-data strong {
  max-width: 130px;

  overflow: hidden;

  color: #e7edf4;

  font-size: 11.5px;

  font-weight: 600;

  text-overflow: ellipsis;

  white-space: nowrap;
}

.topbar-user-data span {
  max-width: 150px;

  margin-top: 2px;

  overflow: hidden;

  color: #596879;

  font-size: 9px;

  text-overflow: ellipsis;

  white-space: nowrap;
}

.arrow-down {
  color: #5d6b7a;

  font-size: 17px;
}

/* =========================================================
   BOTÓN MENÚ MÓVIL
========================================================= */

.mobile-menu-button {
  display: none;

  width: 40px;
  height: 40px;

  align-items: center;
  justify-content: center;

  border: 1px solid var(--rp-border);

  border-radius: 10px;

  color: white;

  background: var(--rp-card);
}

/* =========================================================
   CONTENIDO
========================================================= */

.admin-content {
  min-height: calc(100vh - 72px);

  padding: 28px 30px 45px;
}

/* =========================================================
   RESPONSIVE
========================================================= */

@media (max-width: 1050px) {
  .search-box {
    width: 260px;
  }

  .date-box {
    display: none;
  }
}

@media (max-width: 850px) {
  .sidebar {
    transform: translateX(-100%);
  }

  .main-area {
    width: 100%;

    margin-left: 0;
  }

  .mobile-menu-button {
    display: flex;
  }

  .topbar {
    padding: 0 18px;
  }

  .search-box {
    width: 230px;
  }

  .topbar-user-data,
  .arrow-down {
    display: none;
  }

  .admin-content {
    padding: 22px 18px 35px;
  }
}

@media (max-width: 550px) {
  .search-box {
    display: none;
  }
}
</style>
