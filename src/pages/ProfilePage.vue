<template>
  <q-page class="profile-page">

    <!-- AMBIENT BACKGROUND -->
    <div class="ambient">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
      <div class="grid-overlay"></div>
    </div>

    <!-- ══════════════════════════════
         HERO HEADER
    ══════════════════════════════ -->
    <header class="hero">
      <div class="avatar-ring">
        <div class="avatar-inner">
          <span class="avatar-initial">{{ userName.charAt(0).toUpperCase() }}</span>
        </div>
      </div>
      <h3 class="hero-name">{{ userName }}</h3>
      <p class="hero-email">{{ userEmail }}</p>

      <q-btn
        v-if="!editing"
        unelevated
        class="edit-btn"
        @click="editing = true"
      >
        <span class="edit-btn-inner">✏️ Editar Perfil</span>
      </q-btn>
    </header>

    <!-- ══════════════════════════════
         FORMULARIO DE EDICIÓN
    ══════════════════════════════ -->
    <transition name="slide-fade">
      <div v-if="editing" class="glass-card form-card">
        <div class="card-title-row">
          <span class="card-icon">⚙️</span>
          <span class="card-title">Editar Perfil</span>
        </div>

        <div class="field-wrap">
          <label class="field-label">NOMBRE</label>
          <input
            v-model="form.name"
            class="field-input"
            placeholder="Tu nombre"
          />
        </div>

        <div class="field-wrap">
          <label class="field-label">EMAIL</label>
          <input
            v-model="form.email"
            class="field-input"
            readonly
            type="email"
            placeholder="tu@email.com"
          />
        </div>

        <div class="form-buttons">
          <button class="btn-save" @click="updateProfile">
            <span>💾 Guardar</span>
          </button>
          <button class="btn-cancel" @click="cancelEdit">
            <span>✕ Cancelar</span>
          </button>
        </div>
      </div>
    </transition>

    <!-- ══════════════════════════════
         STATS RÁPIDAS
    ══════════════════════════════ -->
    <div v-if="!editing" class="stats-strip">
      <div class="stat-pill">
        <span class="stat-pill-icon">⭐</span>
        <div class="stat-pill-info">
          <span class="stat-pill-val">{{ progress.total_score }}</span>
          <span class="stat-pill-label">XP Total</span>
        </div>
      </div>
      <div class="stat-pill">
        <span class="stat-pill-icon">🔥</span>
        <div class="stat-pill-info">
          <span class="stat-pill-val">{{ progress.streak }}</span>
          <span class="stat-pill-label">Racha</span>
        </div>
      </div>
      <div class="stat-pill">
        <span class="stat-pill-icon">🏅</span>
        <div class="stat-pill-info">
          <span class="stat-pill-val">{{ Object.keys(practiceProgress).length }}</span>
          <span class="stat-pill-label">Prácticas</span>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════
         PROGRESO
    ══════════════════════════════ -->
    <section v-if="!editing" class="section">
      <div class="section-head">
        <span class="section-icon">📊</span>
        <h2 class="section-title">Progreso General</h2>
      </div>

      <div class="progress-list">
        <div
          v-for="(p, key) in practiceProgress"
          :key="key"
          class="prow"
          :class="themeFor(key)"
        >
          <div class="prow-shine"></div>
          <div class="prow-left">
            <span class="prow-icon">{{ iconFor(key) }}</span>
            <div class="prow-info">
              <span class="prow-name">{{ labelFor(key) }}</span>
              <span class="prow-sub">Nivel {{ p.level }} · Ejercicio {{ p.exercise }}/5</span>
            </div>
          </div>
          <div class="prow-right">
            <div class="prow-bar-track">
              <div
                class="prow-bar-fill"
                :style="{ width: `${(p.exercise - 1) / 5 * 100}%` }"
              ></div>
            </div>
            <span class="prow-percent">{{ Math.round((p.exercise - 1) / 5 * 100) }}%</span>
          </div>
          <div class="prow-bottom-shadow"></div>
        </div>

        <div v-if="Object.keys(practiceProgress).length === 0" class="empty-state">
          <span class="empty-icon">🎯</span>
          <span class="empty-text">Aún no has iniciado ninguna práctica</span>
        </div>
      </div>
    </section>

    <!-- ══════════════════════════════
         CERRAR SESIÓN
    ══════════════════════════════ -->
    <div class="logout-wrap">
      <button class="btn-logout" @click="logout">
        <span class="logout-icon">🚪</span>
        <span>Cerrar Sesión</span>
      </button>
    </div>

  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from 'src/services/api'
import { useAuthStore } from 'stores/auth'
import { useRouter } from 'vue-router'
const router=useRouter()
const auth=useAuthStore()
const userName=ref('Alumno')
const userEmail=ref('')
const editing=ref(false)
const form=ref({name:'',email:''})
const progress=ref({total_score:0,streak:0})
const practiceProgress=ref({})
const icons={sumas:'➕',restas:'➖',series:'🔢',mixto:'🎲'}
const labels={sumas:'Sumas',restas:'Restas',series:'Series',mixto:'Mixto'}
const themes={sumas:'pr-blue',restas:'pr-red',series:'pr-teal',mixto:'pr-purple'}
const iconFor=(k)=>icons[k]||'📘'
const labelFor=(k)=>labels[k]||k.toUpperCase()
const themeFor=(k)=>themes[k]||'pr-blue'
const loadProfile=async()=>{
 try {
  const [{data:me},{data:dash},{data:prog}]=await Promise.all([api.get('/me'),api.get('/dashboard'),api.get('/progress')])
  const user=me.data.user
  userName.value=user.name||'Alumno'; userEmail.value=user.email||''
  form.value={name:user.name||'',email:user.email||''}
  progress.value.total_score=dash.data.total_xp||0
  progress.value.streak=dash.data.streak||0
  ;(prog.data||[]).forEach(p=>{practiceProgress.value[p.practice]={level:p.level,exercise:p.completed_exercises}})
 } catch(error) { console.error('No se pudo cargar el perfil:',error) }
}
const updateProfile=async()=>{
 try {
  const {data}=await api.patch('/me',{name:form.value.name})
  userName.value=data.data.user.name
  form.value.name=data.data.user.name
  editing.value=false
  auth.user=data.data.user
 } catch(error) { alert(error.response?.data?.message||'Error al actualizar el perfil.') }
}
const cancelEdit=()=>{form.value.name=userName.value;form.value.email=userEmail.value;editing.value=false}
const logout=async()=>{await auth.logout();router.replace('/')}
onMounted(loadProfile)
</script>