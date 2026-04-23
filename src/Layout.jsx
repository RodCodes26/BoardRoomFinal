import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckSquare,
  DollarSign,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import RoleManagerDialog from '@/components/RoleManagerDialog';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAuth } from '@/lib/AuthContext';

const NAV_ITEMS = [
  {
    key: 'dashboard',
    name: 'Dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
    permissionKey: 'canViewDashboard',
  },
  {
    key: 'events',
    name: 'Events',
    icon: Calendar,
    path: '/events',
    permissionKey: 'canViewEvents',
  },
  {
    key: 'tasks',
    name: 'Tasks',
    icon: CheckSquare,
    path: '/tasks',
    permissionKey: 'canViewTasks',
  },
  {
    key: 'budget',
    name: 'Budget',
    icon: DollarSign,
    path: '/budget',
    permissionKey: 'canViewBudget',
  },
];

export default function Layout({ children, currentPageName }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    user: currentUser,
    loading: isLoadingRole,
    position,
    activeRole,
    basePosition,
    availableRoles,
    isRoleOverridden,
    setPosition,
    canViewDashboard,
    canViewEvents,
    canViewTasks,
    canViewBudget,
  } = useCurrentUser();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const allowedNavItems = NAV_ITEMS.filter((item) => {
    if (item.permissionKey === 'canViewDashboard') {
      return canViewDashboard;
    }

    if (item.permissionKey === 'canViewEvents') {
      return canViewEvents;
    }

    if (item.permissionKey === 'canViewTasks') {
      return canViewTasks;
    }

    if (item.permissionKey === 'canViewBudget') {
      return canViewBudget;
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-50 border-b border-gray-300 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 items-center space-x-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600">
                <LayoutDashboard className="h-6 w-6 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-gray-900">BoardRoom</h1>
                <p className="text-xs text-gray-500">E-Board Management</p>
              </div>
            </div>

            {user && (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-medium text-gray-900">
                    {currentUser?.full_name || user.user_metadata?.full_name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500">{currentUser?.email || user.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-300 bg-gray-50 px-3 py-2">
                  <div className="hidden text-right sm:block">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                      Role
                    </p>
                    <p
                      className={`text-xs ${
                        isRoleOverridden ? 'text-indigo-600' : 'text-gray-500'
                      }`}
                    >
                      {isRoleOverridden
                        ? `Default: ${basePosition}`
                        : activeRole?.type === 'custom'
                          ? 'Custom permissions'
                          : 'Preset permissions'}
                    </p>
                  </div>

                  <Select value={position} onValueChange={setPosition} disabled={isLoadingRole}>
                    <SelectTrigger className="w-[210px] bg-white">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      sideOffset={12}
                      align="start"
                      collisionPadding={16}
                    >
                      {availableRoles.map((role) => (
                        <SelectItem key={role.name} value={role.name}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <RoleManagerDialog />
                </div>

                {user.user_metadata?.is_demo ? (
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                    Demo Mode
                  </span>
                ) : (
                  <button
                    onClick={handleLogout}
                    className="p-2 text-gray-400 transition-colors hover:text-gray-600"
                    title="Logout"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="border-b border-gray-300 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 overflow-x-auto whitespace-nowrap">
            {allowedNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPageName === item.key;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
