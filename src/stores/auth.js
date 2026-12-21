import { defineStore } from 'pinia'
import api from 'src/services/api'
export const useAuthStore = defineStore('auth', {
 state: () => ({ user: null, loading: true }),
 actions: {
  async init() {
   if (!localStorage.getItem('math_ia_token')) { this.loading = false; return }
   try { const { data } = await api.get('/me'); this.user = data.data.user }
   catch { localStorage.removeItem('math_ia_token'); this.user = null }
   finally { this.loading = false }
  },
  async login(email,password) {
   const { data } = await api.post('/auth/login',{email:email.trim(),password})
   localStorage.setItem('math_ia_token',data.data.token); this.user=data.data.user
  },
  async register({name,email,password}) {
   const { data } = await api.post('/auth/register',{name:name.trim(),email:email.trim(),password,password_confirmation:password})
   localStorage.setItem('math_ia_token',data.data.token); this.user=data.data.user
  },
  async logout() {
   try { await api.post('/auth/logout') } finally { localStorage.removeItem('math_ia_token'); this.user=null }
  }
 }
})
