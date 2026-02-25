// ~/middleware/auth.js
import { useAuthStore } from '~/stores/auth'

export default defineNuxtRouteMiddleware((to, from) => {
  if (process.server) return

  const auth = useAuthStore()
  auth.hydrateFromStorage()

  if (!auth.isLogged) {
    return navigateTo('/login')
  }
})
