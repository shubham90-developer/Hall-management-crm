import { useAppSelector } from '@/hooks/useAppSelector'
import { PermissionAction, PermissionModuleKey } from '@/store/permissionModules'

// Usage: const canCreateBooking = usePermission('booking', 'create')
export const usePermission = (moduleKey: PermissionModuleKey, action: PermissionAction): boolean => {
  const user = useAppSelector((state) => state.auth.user)

  if (!user) return false
  // Admin (tenant owner) always has full access — mirrors the backend check.
  if (user.role === 'admin') return true

  return Boolean(user.permissions?.[moduleKey]?.[action])
}

// Usage in JSX: <Can module="booking" action="create"><Button/></Can>
export const useCan = () => {
  const user = useAppSelector((state) => state.auth.user)
  return (moduleKey: PermissionModuleKey, action: PermissionAction) => {
    if (!user) return false
    if (user.role === 'admin') return true
    return Boolean(user.permissions?.[moduleKey]?.[action])
  }
}
