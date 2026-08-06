<template>
  <div class="login-page">
    <!-- =====================================================
         FONDO
    ====================================================== -->
    <div class="background"></div>
    <div class="background-overlay"></div>
    <div class="background-glow glow-one"></div>
    <div class="background-glow glow-two"></div>

    <!-- =====================================================
         LOGIN
    ====================================================== -->
    <main class="login-container">
      <!-- Marca superior -->
      <div class="brand-area">
        <div class="logo-wrapper">
          <div class="logo-glow"></div>

          <img :src="logo" alt="RestaurantPro" class="logo-img" />
        </div>

        <div class="brand-name">Restaurant<span>Pro</span></div>

        <div class="admin-badge">
          <span class="badge-line"></span>
          ADMIN PANEL
          <span class="badge-line"></span>
        </div>
      </div>

      <!-- Tarjeta -->
      <section class="login-card">
        <!-- Decoración superior -->
        <div class="card-accent"></div>

        <div class="card-header-login">
          <span class="section-label">
            <span class="material-symbols-rounded"> shield_person </span>

            ACCESO SEGURO
          </span>

          <h1>Bienvenido de nuevo</h1>

          <p>Ingresa tus credenciales para acceder al panel administrativo de RestaurantPro.</p>
        </div>

        <!-- =================================================
             FORMULARIO
        ================================================== -->
        <form @submit.prevent="login">
          <!-- EMAIL -->
          <div class="form-group">
            <label for="email"> Correo electrónico </label>

            <div class="input-wrapper" :class="{ 'input-active': email }">
              <span class="material-symbols-rounded input-icon"> mail </span>

              <input
                id="email"
                v-model="email"
                type="email"
                autocomplete="email"
                placeholder="admin@restaurantpro.com"
                required
              />
            </div>
          </div>

          <!-- CONTRASEÑA -->
          <div class="form-group">
            <div class="password-label">
              <label for="password"> Contraseña </label>

              <button type="button" class="forgot-password">¿Olvidaste tu contraseña?</button>
            </div>

            <div class="input-wrapper" :class="{ 'input-active': password }">
              <span class="material-symbols-rounded input-icon"> lock </span>

              <input
                id="password"
                v-model="password"
                :type="mostrarPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Ingresa tu contraseña"
                required
              />

              <button
                type="button"
                class="password-toggle"
                @click="mostrarPassword = !mostrarPassword"
                :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              >
                <span class="material-symbols-rounded">
                  {{ mostrarPassword ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <!-- RECORDAR -->
          <div class="form-options">
            <label class="remember-option">
              <input v-model="recordarme" type="checkbox" />

              <span class="custom-checkbox">
                <span class="material-symbols-rounded"> check </span>
              </span>

              <span>Recordarme</span>
            </label>

            <div class="secure-indicator">
              <span class="material-symbols-rounded"> lock </span>

              Conexión segura
            </div>
          </div>

          <!-- LOGIN -->
          <button type="submit" class="login-button" :disabled="loading">
            <template v-if="!loading">
              <span> Iniciar sesión </span>

              <span class="material-symbols-rounded arrow-icon"> arrow_forward </span>
            </template>

            <template v-else>
              <span class="loader"></span>

              <span> Ingresando... </span>
            </template>
          </button>
        </form>

        <!-- =================================================
             DIVISOR
        ================================================== -->
        <div class="divider">
          <span></span>

          <p>O CONTINÚA CON</p>

          <span></span>
        </div>

        <!-- GOOGLE -->
        <button type="button" class="google-button" @click="loginGoogle" :disabled="loadingGoogle">
          <template v-if="!loadingGoogle">
            <div class="google-icon">
              <svg viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.42 3.44 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            </div>

            <span> Continuar con Google </span>
          </template>

          <template v-else>
            <span class="loader google-loader"></span>

            <span> Conectando... </span>
          </template>
        </button>

        <!-- Footer tarjeta -->
        <div class="card-footer-login">
          <span class="material-symbols-rounded"> verified_user </span>

          Acceso exclusivo para personal autorizado
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="login-footer">
        <div class="system-status">
          <span class="status-dot"></span>
          Sistema operativo
        </div>

        <span class="footer-separator">•</span>

        <span> RestaurantPro © {{ anioActual }} </span>
      </footer>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import api from '../services/api'
import logo from '../assets/images/logo.png'

import { auth, provider, signInWithPopup } from '../services/firebase'

const router = useRouter()

const email = ref('')
const password = ref('')

const loading = ref(false)
const loadingGoogle = ref(false)

const mostrarPassword = ref(false)
const recordarme = ref(false)

const anioActual = new Date().getFullYear()

/* =========================================================
   LOGIN NORMAL
========================================================= */

const login = async () => {
  if (!email.value || !password.value) {
    alert('Ingrese su correo y contraseña')
    return
  }

  loading.value = true

  try {
    const response = await api.post('/login', {
      email: email.value,
      password: password.value,
    })

    localStorage.setItem('token', response.data.token)

    localStorage.setItem('user', JSON.stringify(response.data.user))

    router.push('/dashboard')
  } catch (error) {
    console.error(error)

    alert('Correo o contraseña incorrectos')
  } finally {
    loading.value = false
  }
}

/* =========================================================
   GOOGLE
========================================================= */

const loginGoogle = async () => {
  loadingGoogle.value = true

  try {
    const result = await signInWithPopup(auth, provider)

    const firebaseToken = await result.user.getIdToken()

    const response = await api.post('/login/google', {
      firebase_token: firebaseToken,
    })

    localStorage.setItem('token', response.data.token)

    localStorage.setItem('user', JSON.stringify(response.data.user))

    router.push('/dashboard')
  } catch (error) {
    console.error(error)

    if (error.response) {
      console.log(error.response.data)

      alert(error.response.data.message || 'No se pudo iniciar sesión con Google')
    } else if (error.code !== 'auth/popup-closed-by-user') {
      alert(error.message || 'No se pudo iniciar sesión con Google')
    }
  } finally {
    loadingGoogle.value = false
  }
}
</script>

<style scoped>
/* =========================================================
   PÁGINA
========================================================= */

.login-page {
  width: 100%;
  min-height: 100vh;

  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  overflow: hidden;

  background: #080d13;

  color: #ffffff;
}

/* =========================================================
   FONDO
========================================================= */

.background {
  position: absolute;
  inset: 0;

  background-image: url('../assets/images/fondo.jpg');

  background-size: cover;
  background-position: center;

  transform: scale(1.03);
}

.background-overlay {
  position: absolute;
  inset: 0;

  background:
    linear-gradient(
      90deg,
      rgba(5, 9, 14, 0.94) 0%,
      rgba(5, 9, 14, 0.82) 42%,
      rgba(5, 9, 14, 0.72) 100%
    ),
    linear-gradient(180deg, rgba(7, 11, 17, 0.25), rgba(7, 11, 17, 0.88));
}

/* TEXTURA */

.background-overlay::after {
  content: '';

  position: absolute;
  inset: 0;

  opacity: 0.17;

  background-image:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);

  background-size: 45px 45px;

  mask-image: linear-gradient(to bottom, black, transparent 85%);
}

/* GLOWS */

.background-glow {
  position: absolute;

  border-radius: 50%;

  filter: blur(100px);

  pointer-events: none;
}

.glow-one {
  width: 420px;
  height: 420px;

  left: -150px;
  bottom: -180px;

  background: rgba(255, 90, 31, 0.13);
}

.glow-two {
  width: 380px;
  height: 380px;

  right: -160px;
  top: -150px;

  background: rgba(255, 90, 31, 0.08);
}

/* =========================================================
   CONTENEDOR
========================================================= */

.login-container {
  width: 100%;
  max-width: 455px;

  position: relative;

  z-index: 5;

  margin: 35px 20px;

  animation: loginAppear 0.65s ease;
}

@keyframes loginAppear {
  from {
    opacity: 0;
    transform: translateY(18px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* =========================================================
   MARCA
========================================================= */

.brand-area {
  display: flex;
  flex-direction: column;
  align-items: center;

  margin-bottom: 20px;
}

.logo-wrapper {
  width: 105px;
  height: 105px;

  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-glow {
  width: 70px;
  height: 70px;

  position: absolute;

  border-radius: 50%;

  background: rgba(255, 90, 31, 0.18);

  filter: blur(25px);
}

.logo-img {
  width: 105px;
  height: 105px;

  position: relative;

  z-index: 2;

  object-fit: contain;

  filter: drop-shadow(0 8px 20px rgba(0, 0, 0, 0.35));
}

.brand-name {
  margin-top: -5px;

  font-size: 25px;
  font-weight: 750;

  letter-spacing: -0.8px;

  color: #f5f7fa;
}

.brand-name span {
  color: #ff5a1f;
}

.admin-badge {
  display: flex;
  align-items: center;

  gap: 8px;

  margin-top: 5px;

  color: #ff6a35;

  font-size: 8px;
  font-weight: 800;

  letter-spacing: 2.2px;
}

.badge-line {
  width: 17px;
  height: 1px;

  background: rgba(255, 90, 31, 0.55);
}

/* =========================================================
   CARD
========================================================= */

.login-card {
  position: relative;

  overflow: hidden;

  padding: 32px 34px 25px;

  border: 1px solid rgba(148, 163, 184, 0.13);

  border-radius: 20px;

  background: linear-gradient(145deg, rgba(18, 27, 38, 0.96), rgba(11, 17, 25, 0.97));

  box-shadow:
    0 30px 70px rgba(0, 0, 0, 0.45),
    0 0 0 1px rgba(255, 255, 255, 0.015);

  backdrop-filter: blur(22px);
}

.card-accent {
  width: 105px;
  height: 3px;

  position: absolute;

  top: 0;
  left: 50%;

  transform: translateX(-50%);

  border-radius: 0 0 8px 8px;

  background: linear-gradient(90deg, transparent, #ff5a1f, transparent);

  box-shadow: 0 0 18px rgba(255, 90, 31, 0.65);
}

/* =========================================================
   HEADER
========================================================= */

.card-header-login {
  margin-bottom: 25px;
}

.section-label {
  display: flex;
  align-items: center;

  gap: 6px;

  margin-bottom: 10px;

  color: #ff6630;

  font-size: 9px;
  font-weight: 800;

  letter-spacing: 1.5px;
}

.section-label .material-symbols-rounded {
  font-size: 15px;
}

.card-header-login h1 {
  margin: 0 0 7px;

  color: #f8fafc;

  font-size: 25px;
  font-weight: 700;

  letter-spacing: -0.5px;
}

.card-header-login p {
  max-width: 350px;

  margin: 0;

  color: #718096;

  font-size: 11.5px;
  line-height: 1.65;
}

/* =========================================================
   FORM
========================================================= */

.form-group {
  margin-bottom: 18px;
}

.form-group label {
  display: block;

  margin-bottom: 8px;

  color: #cbd5e1;

  font-size: 11px;
  font-weight: 600;
}

.password-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.forgot-password {
  margin-bottom: 8px;

  padding: 0;

  border: none;

  color: #6d7c8e;

  background: transparent;

  font-size: 9.5px;

  cursor: pointer;

  transition: 0.2s ease;
}

.forgot-password:hover {
  color: #ff6a35;
}

/* =========================================================
   INPUTS
========================================================= */

.input-wrapper {
  width: 100%;
  height: 49px;

  position: relative;

  display: flex;
  align-items: center;

  border: 1px solid rgba(148, 163, 184, 0.13);

  border-radius: 11px;

  background: #0c141e;

  transition: 0.22s ease;
}

.input-wrapper:hover {
  border-color: rgba(148, 163, 184, 0.23);
}

.input-wrapper:focus-within {
  border-color: rgba(255, 90, 31, 0.65);

  background: #0e1722;

  box-shadow: 0 0 0 3px rgba(255, 90, 31, 0.07);
}

.input-icon {
  position: absolute;

  left: 14px;

  color: #596879;

  font-size: 19px;

  transition: 0.2s ease;
}

.input-wrapper:focus-within .input-icon,
.input-active .input-icon {
  color: #ff6530;
}

.input-wrapper input {
  width: 100%;
  height: 100%;

  padding: 0 45px 0 43px;

  border: none;
  outline: none;

  color: #e7edf4;

  background: transparent;

  font-size: 12px;
}

.input-wrapper input::placeholder {
  color: #465465;
}

/* AUTOFILL CHROME */

.input-wrapper input:-webkit-autofill,
.input-wrapper input:-webkit-autofill:hover,
.input-wrapper input:-webkit-autofill:focus {
  -webkit-text-fill-color: #e7edf4;

  -webkit-box-shadow: 0 0 0 1000px #0c141e inset;

  transition: background-color 9999s ease-in-out 0s;
}

/* PASSWORD */

.password-toggle {
  width: 40px;
  height: 100%;

  position: absolute;

  right: 3px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: none;

  color: #586777;

  background: transparent;

  cursor: pointer;

  transition: 0.2s ease;
}

.password-toggle:hover {
  color: #ff6530;
}

.password-toggle .material-symbols-rounded {
  font-size: 19px;
}

/* =========================================================
   OPCIONES
========================================================= */

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;

  margin: 3px 0 20px;
}

.remember-option {
  display: flex !important;
  align-items: center;

  gap: 8px;

  margin: 0 !important;

  color: #8290a0 !important;

  cursor: pointer;
}

.remember-option input {
  display: none;
}

.custom-checkbox {
  width: 17px;
  height: 17px;

  display: flex;
  align-items: center;
  justify-content: center;

  border: 1px solid rgba(148, 163, 184, 0.25);

  border-radius: 5px;

  background: #0c141e;

  transition: 0.2s ease;
}

.custom-checkbox .material-symbols-rounded {
  opacity: 0;

  color: white;

  font-size: 13px;

  transform: scale(0.5);

  transition: 0.18s ease;
}

.remember-option input:checked + .custom-checkbox {
  border-color: #ff5a1f;

  background: #ff5a1f;

  box-shadow: 0 0 10px rgba(255, 90, 31, 0.2);
}

.remember-option input:checked + .custom-checkbox .material-symbols-rounded {
  opacity: 1;

  transform: scale(1);
}

.secure-indicator {
  display: flex;
  align-items: center;

  gap: 4px;

  color: #526273;

  font-size: 9px;
}

.secure-indicator .material-symbols-rounded {
  color: #22c55e;

  font-size: 12px;
}

/* =========================================================
   BOTÓN LOGIN
========================================================= */

.login-button {
  width: 100%;
  height: 50px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 10px;

  position: relative;

  overflow: hidden;

  border: none;

  border-radius: 11px;

  color: white;

  background: linear-gradient(135deg, #ff6a32, #ff4d18);

  box-shadow: 0 10px 25px rgba(255, 78, 24, 0.18);

  font-size: 12px;
  font-weight: 700;

  cursor: pointer;

  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.login-button::before {
  content: '';

  width: 100px;
  height: 100%;

  position: absolute;

  top: 0;
  left: -120px;

  transform: skewX(-20deg);

  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent);

  transition: 0.5s ease;
}

.login-button:hover:not(:disabled) {
  transform: translateY(-1px);

  box-shadow: 0 14px 30px rgba(255, 78, 24, 0.28);
}

.login-button:hover::before {
  left: 120%;
}

.arrow-icon {
  font-size: 17px;

  transition: transform 0.2s ease;
}

.login-button:hover .arrow-icon {
  transform: translateX(3px);
}

.login-button:disabled {
  opacity: 0.7;

  cursor: not-allowed;
}

/* =========================================================
   LOADER
========================================================= */

.loader {
  width: 17px;
  height: 17px;

  border: 2px solid rgba(255, 255, 255, 0.35);

  border-top-color: white;

  border-radius: 50%;

  animation: loadingSpin 0.7s linear infinite;
}

@keyframes loadingSpin {
  to {
    transform: rotate(360deg);
  }
}

/* =========================================================
   DIVISOR
========================================================= */

.divider {
  display: flex;
  align-items: center;

  gap: 13px;

  margin: 23px 0 18px;
}

.divider span {
  flex: 1;

  height: 1px;

  background: rgba(148, 163, 184, 0.12);
}

.divider p {
  margin: 0;

  color: #4e5c6c;

  font-size: 7.5px;
  font-weight: 700;

  letter-spacing: 1.3px;
}

/* =========================================================
   GOOGLE
========================================================= */

.google-button {
  width: 100%;
  height: 49px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 10px;

  border: 1px solid rgba(148, 163, 184, 0.15);

  border-radius: 11px;

  color: #cbd5e1;

  background: rgba(255, 255, 255, 0.025);

  font-size: 11.5px;
  font-weight: 600;

  cursor: pointer;

  transition: 0.22s ease;
}

.google-button:hover:not(:disabled) {
  color: white;

  border-color: rgba(148, 163, 184, 0.28);

  background: rgba(255, 255, 255, 0.055);

  transform: translateY(-1px);
}

.google-button:disabled {
  opacity: 0.6;

  cursor: not-allowed;
}

.google-icon {
  width: 19px;
  height: 19px;

  display: flex;
}

.google-icon svg {
  width: 100%;
  height: 100%;
}

.google-loader {
  border-color: rgba(148, 163, 184, 0.25);

  border-top-color: #ff5a1f;
}

/* =========================================================
   FOOTER CARD
========================================================= */

.card-footer-login {
  display: flex;
  align-items: center;
  justify-content: center;

  gap: 5px;

  margin-top: 21px;
  padding-top: 18px;

  border-top: 1px solid rgba(148, 163, 184, 0.09);

  color: #465566;

  font-size: 8.5px;
}

.card-footer-login .material-symbols-rounded {
  color: #526273;

  font-size: 13px;
}

/* =========================================================
   FOOTER PÁGINA
========================================================= */

.login-footer {
  display: flex;
  align-items: center;
  justify-content: center;

  gap: 8px;

  margin-top: 17px;

  color: #526171;

  font-size: 8.5px;
}

.system-status {
  display: flex;
  align-items: center;

  gap: 5px;
}

.status-dot {
  width: 6px;
  height: 6px;

  border-radius: 50%;

  background: #22c55e;

  box-shadow: 0 0 7px rgba(34, 197, 94, 0.7);
}

.footer-separator {
  color: #334155;
}

/* =========================================================
   RESPONSIVE
========================================================= */

@media (max-width: 600px) {
  .login-page {
    align-items: flex-start;

    overflow-y: auto;
  }

  .login-container {
    max-width: 100%;

    margin: 25px 16px;
  }

  .login-card {
    padding: 28px 23px 23px;

    border-radius: 17px;
  }

  .logo-wrapper,
  .logo-img {
    width: 90px;
    height: 90px;
  }

  .brand-name {
    font-size: 23px;
  }

  .card-header-login h1 {
    font-size: 23px;
  }
}

@media (max-width: 380px) {
  .form-options {
    align-items: flex-start;
    flex-direction: column;

    gap: 10px;
  }

  .login-footer {
    flex-wrap: wrap;
  }
}
</style>
