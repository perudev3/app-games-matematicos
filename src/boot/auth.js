import { useAuthStore } from 'stores/auth'
export default async ({ store }) => { const auth = useAuthStore(store); await auth.init() }
