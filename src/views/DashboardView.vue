<template>
  <div class="dashboard">
    <!-- ENCABEZADO -->
    <div class="dashboard-header">
      <div>
        <p class="dashboard-label">RESUMEN GENERAL</p>

        <h1>
          Bienvenido, <span>{{ nombreAdmin }}</span> 👋
        </h1>

        <p class="dashboard-description">
          Aquí tienes un resumen de la actividad de RestaurantPro.
        </p>
      </div>

      <div class="header-status">
        <span class="status-dot"></span>
        Sistema operativo
      </div>
    </div>

    <!-- TARJETAS -->
    <div class="stats-grid">
      <!-- PRODUCTOS -->
      <router-link to="/productos" class="stat-card">
        <div class="stat-top">
          <div class="stat-icon orange">
            <i class="bi bi-box-seam"></i>
          </div>

          <span class="stat-link">
            Ver detalles
            <i class="bi bi-arrow-up-right"></i>
          </span>
        </div>

        <div class="stat-content">
          <p>Productos</p>
          <h2>—</h2>
          <span>Productos registrados</span>
        </div>

        <div class="card-glow orange-glow"></div>
      </router-link>

      <!-- CATEGORÍAS -->
      <router-link to="/categorias" class="stat-card">
        <div class="stat-top">
          <div class="stat-icon purple">
            <i class="bi bi-grid"></i>
          </div>

          <span class="stat-link">
            Ver detalles
            <i class="bi bi-arrow-up-right"></i>
          </span>
        </div>

        <div class="stat-content">
          <p>Categorías</p>
          <h2>—</h2>
          <span>Categorías disponibles</span>
        </div>

        <div class="card-glow purple-glow"></div>
      </router-link>

      <!-- MESAS -->
      <router-link to="/mesas" class="stat-card">
        <div class="stat-top">
          <div class="stat-icon blue">
            <i class="bi bi-shop-window"></i>
          </div>

          <span class="stat-link">
            Ver detalles
            <i class="bi bi-arrow-up-right"></i>
          </span>
        </div>

        <div class="stat-content">
          <p>Mesas</p>
          <h2>—</h2>
          <span>Mesas registradas</span>
        </div>

        <div class="card-glow blue-glow"></div>
      </router-link>

      <!-- PAGOS -->
      <router-link to="/pagos" class="stat-card">
        <div class="stat-top">
          <div class="stat-icon green">
            <i class="bi bi-cash-stack"></i>
          </div>

          <span class="stat-link">
            Ver detalles
            <i class="bi bi-arrow-up-right"></i>
          </span>
        </div>

        <div class="stat-content">
          <p>Pagos</p>
          <h2>—</h2>
          <span>Pagos registrados</span>
        </div>

        <div class="card-glow green-glow"></div>
      </router-link>
    </div>

    <!-- PARTE INFERIOR -->
    <div class="dashboard-bottom">
      <!-- ACCESOS RÁPIDOS -->
      <div class="panel quick-panel">
        <div class="panel-header">
          <div>
            <h3>Accesos rápidos</h3>
            <p>Gestiona las principales funciones</p>
          </div>

          <div class="panel-icon">
            <i class="bi bi-lightning-charge"></i>
          </div>
        </div>

        <div class="quick-grid">
          <router-link to="/productos" class="quick-item">
            <div class="quick-icon">
              <i class="bi bi-plus-lg"></i>
            </div>

            <div>
              <strong>Productos</strong>
              <span>Gestionar productos</span>
            </div>

            <i class="bi bi-chevron-right arrow"></i>
          </router-link>

          <router-link to="/categorias" class="quick-item">
            <div class="quick-icon">
              <i class="bi bi-grid"></i>
            </div>

            <div>
              <strong>Categorías</strong>
              <span>Administrar categorías</span>
            </div>

            <i class="bi bi-chevron-right arrow"></i>
          </router-link>

          <router-link to="/mesas" class="quick-item">
            <div class="quick-icon">
              <i class="bi bi-shop-window"></i>
            </div>

            <div>
              <strong>Mesas</strong>
              <span>Controlar mesas</span>
            </div>

            <i class="bi bi-chevron-right arrow"></i>
          </router-link>

          <router-link to="/pedidos" class="quick-item">
            <div class="quick-icon">
              <i class="bi bi-receipt"></i>
            </div>

            <div>
              <strong>Pedidos</strong>
              <span>Revisar pedidos</span>
            </div>

            <i class="bi bi-chevron-right arrow"></i>
          </router-link>
        </div>
      </div>

      <!-- INFORMACIÓN -->
      <div class="panel info-panel">
        <div class="panel-header">
          <div>
            <h3>RestaurantPro</h3>
            <p>Panel administrativo</p>
          </div>

          <div class="panel-icon orange-panel">
            <i class="bi bi-cup-hot"></i>
          </div>
        </div>

        <div class="system-info">
          <div class="info-row">
            <div class="info-icon">
              <i class="bi bi-person"></i>
            </div>

            <div>
              <span>Administrador</span>
              <strong>{{ nombreAdmin }}</strong>
            </div>
          </div>

          <div class="info-row">
            <div class="info-icon">
              <i class="bi bi-shield-check"></i>
            </div>

            <div>
              <span>Estado del sistema</span>

              <strong class="online">
                <span></span>
                En línea
              </strong>
            </div>
          </div>

          <div class="info-row">
            <div class="info-icon">
              <i class="bi bi-calendar3"></i>
            </div>

            <div>
              <span>Fecha</span>
              <strong>{{ fechaActual }}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const user = JSON.parse(localStorage.getItem('user') || '{}')

const nombreAdmin = computed(() => {
  return user.nombre || 'Administrador'
})

const fechaActual = computed(() => {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
})
</script>

<style scoped>
.dashboard {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
}

/* =========================
   ENCABEZADO
========================= */

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 28px;
}

.dashboard-label {
  color: #ff642f;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
  margin: 0 0 9px;
}

.dashboard-header h1 {
  color: #f7f9fc;
  font-size: 29px;
  font-weight: 700;
  margin: 0 0 7px;
}

.dashboard-header h1 span {
  color: #ff642f;
}

.dashboard-description {
  color: #718096;
  font-size: 14px;
  margin: 0;
}

.header-status {
  height: 37px;
  padding: 0 14px;

  display: flex;
  align-items: center;
  gap: 8px;

  border: 1px solid #1e2a37;
  border-radius: 10px;

  background: #111923;

  color: #8290a3;
  font-size: 12px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #26c281;
  box-shadow: 0 0 8px rgba(38, 194, 129, 0.6);
}

/* =========================
   ESTADÍSTICAS
========================= */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  margin-bottom: 22px;
}

.stat-card {
  position: relative;
  overflow: hidden;

  min-height: 180px;
  padding: 21px;

  background: #111923;
  border: 1px solid #1e2936;
  border-radius: 15px;

  text-decoration: none;

  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  border-color: #334152;
  box-shadow: 0 14px 35px rgba(0, 0, 0, 0.22);
}

.stat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-icon {
  width: 43px;
  height: 43px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 11px;
  font-size: 19px;
}

.orange {
  color: #ff642f;
  background: rgba(255, 100, 47, 0.12);
}

.purple {
  color: #a78bfa;
  background: rgba(167, 139, 250, 0.12);
}

.blue {
  color: #60a5fa;
  background: rgba(96, 165, 250, 0.12);
}

.green {
  color: #34d399;
  background: rgba(52, 211, 153, 0.12);
}

.stat-link {
  color: #536174;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.stat-card:hover .stat-link {
  color: #9aa6b5;
}

.stat-content {
  margin-top: 20px;
}

.stat-content p {
  color: #8996a8;
  font-size: 13px;
  margin: 0 0 2px;
}

.stat-content h2 {
  color: #f4f7fa;
  font-size: 30px;
  font-weight: 700;
  margin: 2px 0;
}

.stat-content span {
  color: #536174;
  font-size: 11px;
}

/* BRILLO DECORATIVO */

.card-glow {
  position: absolute;
  width: 80px;
  height: 80px;
  right: -35px;
  bottom: -35px;
  border-radius: 50%;
  filter: blur(35px);
  opacity: 0.18;
}

.orange-glow {
  background: #ff642f;
}

.purple-glow {
  background: #a78bfa;
}

.blue-glow {
  background: #60a5fa;
}

.green-glow {
  background: #34d399;
}

/* =========================
   ZONA INFERIOR
========================= */

.dashboard-bottom {
  display: grid;
  grid-template-columns: 1.7fr 1fr;
  gap: 18px;
}

.panel {
  background: #111923;
  border: 1px solid #1e2936;
  border-radius: 15px;
  padding: 22px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  padding-bottom: 17px;
  margin-bottom: 15px;

  border-bottom: 1px solid #1d2834;
}

.panel-header h3 {
  color: #eef2f7;
  font-size: 15px;
  font-weight: 650;
  margin: 0 0 3px;
}

.panel-header p {
  color: #596779;
  font-size: 11px;
  margin: 0;
}

.panel-icon {
  width: 34px;
  height: 34px;

  display: flex;
  justify-content: center;
  align-items: center;

  color: #ff642f;
  background: rgba(255, 100, 47, 0.1);

  border-radius: 9px;
}

/* =========================
   ACCESOS RÁPIDOS
========================= */

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.quick-item {
  min-height: 65px;
  padding: 11px;

  display: flex;
  align-items: center;
  gap: 11px;

  background: #0d141d;
  border: 1px solid #1b2632;
  border-radius: 11px;

  text-decoration: none;

  transition: 0.2s ease;
}

.quick-item:hover {
  background: #131c27;
  border-color: rgba(255, 100, 47, 0.3);
}

.quick-icon {
  width: 36px;
  height: 36px;

  flex-shrink: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  color: #ff642f;
  background: rgba(255, 100, 47, 0.1);
}

.quick-item div:nth-child(2) {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.quick-item strong {
  color: #dce3eb;
  font-size: 12px;
  font-weight: 600;
}

.quick-item span {
  color: #526174;
  font-size: 10px;
  margin-top: 2px;
}

.arrow {
  color: #3d4b5c;
  font-size: 11px;
}

/* =========================
   INFORMACIÓN
========================= */

.system-info {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 12px;

  padding: 10px;

  background: #0d141d;
  border-radius: 10px;
}

.info-icon {
  width: 34px;
  height: 34px;

  flex-shrink: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 8px;

  color: #728196;
  background: #151f2a;
}

.info-row > div:last-child {
  display: flex;
  flex-direction: column;
}

.info-row span {
  color: #536174;
  font-size: 10px;
}

.info-row strong {
  color: #dce3eb;
  font-size: 12px;
  margin-top: 2px;
}

.info-row .online {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;

  color: #34d399;
}

.online span {
  width: 6px;
  height: 6px;
  background: #34d399;
  border-radius: 50%;
}

/* =========================
   RESPONSIVE
========================= */

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .dashboard-bottom {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 650px) {
  .dashboard-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 15px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .quick-grid {
    grid-template-columns: 1fr;
  }

  .dashboard-header h1 {
    font-size: 24px;
  }
}
</style>
