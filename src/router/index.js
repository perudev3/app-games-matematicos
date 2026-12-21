import { route } from 'quasar/wrappers'
import { createRouter, createWebHistory } from 'vue-router'
import routes from './routes'
import { useAuthStore } from 'stores/auth'

export default route(function () {
  const Router = createRouter({ history: createWebHistory(), routes })
  Router.beforeEach(async (to) => {
    const auth = useAuthStore()
    if (auth.loading) await auth.init()
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
    if (requiresAuth && !auth.user) return '/'
    if (to.path === '/' && auth.user) return '/app/dashboard'
    return true
  })
  return Router
})
