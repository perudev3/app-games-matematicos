import axios from 'axios'

const api = axios.create({
  baseURL: (process.env.API_BASE_URL || 'http://127.0.0.1:8000/api') + '/v1',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: 40000
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('math_ia_token')
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('math_ia_token')
      if (window.location.pathname !== '/') window.location.assign('/')
    }
    return Promise.reject(error)
  }
)

export function apiError(error, fallback = 'No se pudo completar la solicitud.') {
  return error.response?.data?.message || error.response?.data?.errors
    ? (error.response.data.message || Object.values(error.response.data.errors).flat()[0])
    : fallback
}
export default api
