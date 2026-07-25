import { useAuth } from './useAuth'

export function useUserRole() {
  const { user, loading } = useAuth()

  const roles = (user?.roles || []).map(r => ({ role: r }))
  
  const isAdmin = (user?.roles && user.roles.includes('admin')) || 
                  user?.email === 'vgpulasa@gmail.com' || 
                  user?.email === 'admin@vijayagoda.com' || 
                  user?.email === 'abhilash3533@gmail.com'

  const isCustomer = (user?.roles && user.roles.includes('customer')) || isAdmin || !!user

  return { roles, isAdmin, isCustomer, isLoading: loading }
}
