import { useEffect, useState } from 'react';
import { supabase } from '@/api/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import {
  BOARD_POSITIONS,
  getAllRoles,
  getRoleByName,
  getRoleOverride,
  setRoleOverride,
  subscribeToRoleChanges,
} from '@/lib/roles';

export function useCurrentUser() {
  const { user: authUser } = useAuth();
  const [user, setUser] = useState(authUser ?? null);
  const [availableRoles, setAvailableRoles] = useState(getAllRoles);
  const [roleOverride, setRoleOverrideState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();

        if (profileError) {
          console.error('Error fetching profile:', profileError);
          setUser(authUser);
        } else {
          setUser({ ...authUser, ...profile });
        }
      } catch (error) {
        console.error('Unexpected error:', error);
        setUser(authUser);
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, [authUser]);

  useEffect(() => {
    const syncRoles = () => {
      const nextRoles = getAllRoles();
      setAvailableRoles(nextRoles);

      if (!user?.id) {
        setRoleOverrideState(null);
        return;
      }

      const nextOverride = getRoleOverride(user.id);
      const hasOverrideRole = nextOverride
        ? nextRoles.some((role) => role.name === nextOverride)
        : false;

      if (nextOverride && !hasOverrideRole) {
        setRoleOverride(user.id, null);
        setRoleOverrideState(null);
        return;
      }

      setRoleOverrideState(nextOverride || null);
    };

    syncRoles();
    return subscribeToRoleChanges(syncRoles);
  }, [user?.id]);

  const basePosition = user?.e_board_position || user?.eBoardPosition || 'Member';
  const baseRole =
    getRoleByName(basePosition, availableRoles) ||
    getRoleByName('Member', availableRoles) || {
      name: basePosition,
      type: BOARD_POSITIONS.includes(basePosition) ? 'preset' : 'custom',
      permissions: {},
    };
  const activeRole =
    (roleOverride && getRoleByName(roleOverride, availableRoles)) || baseRole;
  const permissions = activeRole.permissions || {};
  const position = activeRole.name;

  const handleSetPosition = (nextPosition) => {
    if (!user?.id) {
      return;
    }

    if (!nextPosition || nextPosition === baseRole.name) {
      setRoleOverride(user.id, null);
      setRoleOverrideState(null);
      return;
    }

    const nextRole = getRoleByName(nextPosition, availableRoles);

    if (!nextRole) {
      return;
    }

    setRoleOverride(user.id, nextRole.name);
    setRoleOverrideState(nextRole.name);
  };

  return {
    user,
    loading,
    position,
    basePosition: baseRole.name,
    activeRole,
    availableRoles,
    availablePositions: availableRoles.map((role) => role.name),
    isRoleOverridden: Boolean(roleOverride && roleOverride !== baseRole.name),
    setPosition: handleSetPosition,
    permissions,
    canViewDashboard: Boolean(permissions.viewDashboard),
    canViewEvents: Boolean(permissions.viewEvents),
    canManageEvents: Boolean(permissions.manageEvents),
    canViewTasks: Boolean(permissions.viewTasks),
    canManageTasks: Boolean(permissions.manageTasks),
    canDeleteTasks: Boolean(permissions.deleteTasks),
    canViewBudget: Boolean(permissions.viewBudget),
    canManageBudget: Boolean(permissions.manageBudget),
    isPresident: position === 'President',
    isVicePresident: position === 'Vice President',
    isTreasurer: position === 'Treasurer',
    isSecretary: position === 'Secretary',
    isEventCoordinator: position === 'Event Coordinator',
  };
}
