<template>
  <q-page class="practice-page">
    <div class="bg-bubbles">
      <span v-for="n in 12" :key="n" :class="`bubble bubble-${n}`"></span>
    </div>

    <div class="practice-header">
      <div class="header-top">
        <div class="practice-badge">
          <span class="badge-icon">{{ practiceIcon }}</span>
          <span class="badge-label">{{ practiceLabel }}</span>
        </div>
        <div class="lives">
          <span v-for="n in 3" :key="n" class="heart" :class="{ lost: n > hearts }">❤️</span>
        </div>
      </div>
      <div class="level-bar">
        <div class="level-info">
          <span class="level-badge">⭐ Nivel {{ level }}</span>
          <span class="xp-label">{{ (exercise - 1) * 20 }}/100 XP</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: progressPercent + '%' }">
            <span class="progress-glow"></span>
          </div>
        </div>
        <div class="step-indicators">
          <div v-for="n in 5" :key="n" class="step-dot"
            :class="{ done: n < exercise, active: n === exercise, pending: n > exercise }">
            <span v-if="n < exercise">✓</span>
            <span v-else>{{ n }}</span>
          </div>
        </div>
      </div>
    </div>

    <transition name="pop">
      <div v-if="loading" class="loading-card">
        <div class="loading-mascot">🤖</div>
        <div class="loading-dots"><span></span><span></span><span></span></div>
        <p class="loading-text">¡Preparando tu ejercicio!</p>
      </div>
    </transition>

    <transition name="zoom">
      <div v-if="showFeedback" class="feedback-overlay" :class="feedbackType">
        <div class="feedback-content">
          <div class="feedback-emoji">{{ feedbackType === 'correct' ? '🎉' : '😅' }}</div>
          <div class="feedback-title">{{ feedbackType === 'correct' ? '¡Correcto!' : '¡Casi!' }}</div>
          <div class="feedback-sub">{{ feedbackType === 'correct' ? `+${current.points} puntos` : `La respuesta era ${current.answer}` }}</div>
        </div>
      </div>
    </transition>

    <transition name="slide-up">
      <div v-if="!loading" class="exercise-card">
        <div class="card-header-deco">
          <span class="deco-star">⭐</span>
          <span class="deco-label">Ejercicio {{ exercise }} de 5</span>
          <span class="deco-star">⭐</span>
        </div>
        <div class="question-bubble">
          <div class="question-mascot">🧮</div>
          <h3 class="question">{{ current.question }}</h3>
        </div>
        <div class="options-grid">
          <button v-for="(opt, i) in current.options" :key="i"
            class="option-btn" :class="[`option-color-${i}`, { selected: selectedAnswer === opt, answered: showFeedback }]"
            :disabled="showFeedback" @click="selectAnswer(opt)">
            <span class="option-letter">{{ ['A', 'B', 'C', 'D'][i] }}</span>
            <span class="option-text">{{ opt }}</span>
          </button>
        </div>
        <div class="coin-display">
          <span class="coin-icon">🪙</span>
          <span class="coin-count">{{ totalPoints }}</span>
          <span class="coin-label">puntos totales</span>
        </div>
      </div>
    </transition>

    <transition name="zoom">
      <div v-if="showLevelUp" class="levelup-banner">
        <div class="levelup-content">
          <div class="levelup-burst">🌟</div>
          <h2>¡Nivel {{ level }} Completado!</h2>
          <p>Subiste al Nivel {{ level + 1 }} 🚀</p>
        </div>
      </div>
    </transition>
  </q-page>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import api from 'src/services/api'

const route = useRoute()
const practice = route.query.practice || 'sumas'
const level = ref(1)
const exercise = ref(1)
const loading = ref(false)
const hearts = ref(3)
const totalPoints = ref(0)
const selectedAnswer = ref(null)
const showFeedback = ref(false)
const feedbackType = ref('correct')
const showLevelUp = ref(false)
const current = ref({ id: null, question: '', options: [], answer: null, points: 20 })
const book = route.query.book || null

const progressPercent = computed(() => ((exercise.value - 1) / 5) * 100)
const practiceLabel = computed(() => ({ sumas: 'Sumas', restas: 'Restas', multiplicaciones: 'Multiplicaciones', divisiones: 'Divisiones' }[practice] || 'Práctica'))
const practiceIcon = computed(() => ({ sumas: '➕', restas: '➖', multiplicaciones: '✖️', divisiones: '➗' }[practice] || '📚'))

const generateExercise = async () => {
 loading.value = true
 selectedAnswer.value = null
 try {
  const { data } = await api.post('/exercises', { practice, difficulty: level.value, book_id: book })
  current.value = { ...data.data, answer: null }
 } catch (error) {
  console.error('Error generando ejercicio:', error)
  current.value = { id: null, question: error.response?.data?.message || 'No se pudo cargar el ejercicio. Comprueba tu conexión e inténtalo de nuevo.', options: [], answer: null, points: 0 }
 } finally { loading.value = false }
}
const selectAnswer = async (value) => {
 if (showFeedback.value || !current.value.id || hearts.value < 1) return
 selectedAnswer.value = value
 try {
  const { data } = await api.post('/exercises/' + current.value.id + '/answer', { answer: String(value) })
  const result = data.data
  current.value.answer = result.expected_answer
  current.value.points = result.points_awarded
  feedbackType.value = result.correct ? 'correct' : 'wrong'
  showFeedback.value = true
  if (result.correct) totalPoints.value = result.total_xp
  hearts.value = result.lives_remaining
  setTimeout(async () => {
   showFeedback.value = false
   if (hearts.value < 1) return
   if (exercise.value < 5) { exercise.value++; await generateExercise() }
   else {
    showLevelUp.value = true
    setTimeout(async () => {
     showLevelUp.value = false
     level.value++
     exercise.value = 1
     await generateExercise()
    }, 2200)
   }
  }, 1400)
 } catch (error) {
  console.error('Error validando respuesta:', error)
  feedbackType.value = 'wrong'
  current.value.answer = 'No se pudo validar'
  showFeedback.value = true
  setTimeout(() => { showFeedback.value = false }, 1400)
 }
}
onMounted(async () => {
 try {
  const [{ data: progressData }, { data: dashboardData }] = await Promise.all([api.get('/progress'), api.get('/dashboard')])
  const saved = (progressData.data || []).find(item => item.practice === practice)
  if (saved) { level.value = saved.level; exercise.value = (saved.completed_exercises % 5) + 1 }
  totalPoints.value = dashboardData.data.total_xp || 0
  hearts.value = dashboardData.data.lives ?? 3
  if (hearts.value < 1) { current.value.question = 'Has agotado tus vidas. Se recargará una vida cada hora.'; return }
 } catch (error) { console.error('No se pudo cargar el progreso:', error) }
 await generateExercise()
})
</script>