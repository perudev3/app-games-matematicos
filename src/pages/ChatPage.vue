<template>
  <q-page class="chat-page">

    <!-- Floating background bubbles -->
    <div class="bg-bubbles">
      <span v-for="n in 10" :key="n" :class="`bubble bubble-${n}`"></span>
    </div>

    <!-- HEADER -->
    <div class="chat-header">
      <div class="header-avatar">
        <div class="avatar-ring">
          <img src="/logo-sin-fondo.png" class="avatar-img" />
          <span class="avatar-status"></span>
        </div>
      </div>
      <div class="header-info">
        <span class="header-name">MathBot 🤖</span>
        <span class="header-status">
          <span class="status-dot" :class="{ typing: loading }"></span>
          {{ loading ? 'Escribiendo...' : 'En línea' }}
        </span>
      </div>
      <div class="header-xp">
        <span class="xp-gem">💎</span>
        <span class="xp-num">{{ xpCount }}</span>
      </div>
    </div>

    <!-- MESSAGES AREA -->
    <div class="chat-scroll" ref="scrollRef">

      <!-- BIENVENIDA -->
      <transition name="pop">
        <div v-if="messages.length === 0" class="welcome-screen">
          <div class="welcome-mascot-wrap">
            <div class="mascot-glow"></div>
            <img src="/logo-sin-fondo.png" class="welcome-mascot" />
          </div>
          <h3 class="welcome-title">¡Hola! 👋</h3>
          <p class="welcome-subtitle">
            Soy tu asistente de matemáticas.<br />
            Pregúntame lo que quieras.
          </p>
          <div class="quick-chips">
            <button
              v-for="chip in quickSuggestions"
              :key="chip"
              class="chip"
              @click="sendQuick(chip)"
            >{{ chip }}</button>
          </div>
        </div>
      </transition>

      <!-- MENSAJES -->
      <div class="messages-list">
        <transition-group name="msg-pop">
          <div
            v-for="(msg, index) in messages"
            :key="index"
            class="msg-row"
            :class="msg.from === 'user' ? 'msg-row-user' : 'msg-row-ai'"
          >
            <!-- Avatar IA -->
            <div v-if="msg.from === 'ai'" class="msg-avatar">
              <img src="/logo-sin-fondo.png" />
            </div>

            <div class="msg-bubble" :class="msg.from === 'user' ? 'bubble-user' : 'bubble-ai'">
              {{ msg.text }}
            </div>

            <!-- Avatar usuario -->
            <div v-if="msg.from === 'user'" class="msg-avatar user-avatar">
              🧑‍🎓
            </div>
          </div>
        </transition-group>

        <!-- Typing indicator -->
        <transition name="msg-pop">
          <div v-if="loading" class="msg-row msg-row-ai">
            <div class="msg-avatar">
              <img :src="logo" />
            </div>
            <div class="msg-bubble bubble-ai bubble-typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        </transition>
      </div>

    </div>

    <!-- INPUT AREA -->
    <div class="chat-input-area">
      <div class="input-wrapper">
        <input
          v-model="message"
          class="chat-input-field"
          placeholder="Escribe tu pregunta…"
          :disabled="loading"
          @keyup.enter="sendMessage"
        />
        <button
          class="send-btn"
          :class="{ active: message.trim().length > 0 }"
          :disabled="loading || !message.trim()"
          @click="sendMessage"
        >
          <span v-if="!loading" class="send-icon">🚀</span>
          <span v-else class="send-loading"></span>
        </button>
      </div>
    </div>

  </q-page>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import api from 'src/services/api'

const message = ref('')
const loading = ref(false)
const messages = ref([])
const conversationId = ref(null)
const scrollRef = ref(null)
const xpCount = ref(0)
const logo = '/logo-sin-fondo.png'
const quickSuggestions = ['¿Qué es una fracción?', 'Explícame la multiplicación', '¿Cómo resuelvo restas?', 'Pon un ejercicio difícil']

const scrollToBottom = async () => {
 await nextTick()
 if (scrollRef.value) scrollRef.value.scrollTo({ top: scrollRef.value.scrollHeight, behavior: 'smooth' })
}
const sendQuick = (text) => { message.value = text; sendMessage() }
const createConversation = async () => {
 const { data: dashboard } = await api.get('/dashboard')
 xpCount.value = dashboard.data.total_xp || 0
 const { data: list } = await api.get('/chat/conversations')
 const existing = list.data.data.data?.[0]
 if (existing) conversationId.value = existing.id
 else {
  const { data } = await api.post('/chat/conversations')
  conversationId.value = data.data.id
 }
 const history = await api.get('/chat/conversations/' + conversationId.value + '/messages')
 messages.value = (history.data.data.data || []).map(item => ({ from: item.sender, text: item.message }))
 await scrollToBottom()
}
const sendMessage = async () => {
 const userText = message.value.trim()
 if (!userText || !conversationId.value || loading.value) return
 message.value = ''
 loading.value = true
 messages.value.push({ from: 'user', text: userText })
 await scrollToBottom()
 try {
  const { data } = await api.post('/chat/conversations/' + conversationId.value + '/messages', { message: userText })
  messages.value.push({ from: 'ai', text: data.data.assistant_message.message })
 } catch (error) {
  messages.value.push({ from: 'ai', text: error.response?.data?.message || 'No se pudo procesar tu mensaje. Inténtalo nuevamente.' })
 } finally {
  loading.value = false
  await scrollToBottom()
 }
}
onMounted(async () => {
 try { await createConversation() }
 catch (error) { console.error('No se pudo iniciar MathBot:', error) }
})
</script>