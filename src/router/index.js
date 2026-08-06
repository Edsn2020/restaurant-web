import { createRouter, createWebHistory } from 'vue-router'

import Login from '../views/LoginView.vue'

import AdminLayout from '../layouts/AdminLayout.vue'

import Dashboard from '../views/DashboardView.vue'
import Categorias from '../views/CategoriasView.vue'
import Productos from '../views/ProductosView.vue'
import Mesas from '../views/MesasView.vue'
import Pedidos from '../views/PedidosView.vue'
import Pagos from '../views/PagosView.vue'
import UsuariosView from '../views/UsuariosView.vue'

const router = createRouter({
  history: createWebHistory(),

  routes: [
    {
      path: '/',
      redirect: '/login',
    },

    {
      path: '/login',
      component: Login,
    },

    {
      path: '/',
      component: AdminLayout,

      children: [
        {
          path: 'dashboard',
          component: Dashboard,
        },

        {
          path: 'categorias',
          component: Categorias,
        },

        {
          path: 'productos',
          component: Productos,
        },

        {
          path: 'mesas',
          component: Mesas,
        },

        {
          path: 'pedidos',
          component: Pedidos,
        },

        {
          path: 'pagos',
          component: Pagos,
        },
        {
          path: '/usuarios',
          component: UsuariosView,
        },
      ],
    },
  ],
})

export default router
