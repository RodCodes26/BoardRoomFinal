export const PERMISSION_DEFINITIONS = [
  {
    key: 'viewDashboard',
    label: 'Dashboard access',
    description: 'View the organization overview and summary cards.',
  },
  {
    key: 'viewEvents',
    label: 'Events access',
    description: 'Open the events page and browse meetings and activities.',
  },
  {
    key: 'manageEvents',
    label: 'Manage events',
    description: 'Create, edit, and delete events.',
  },
  {
    key: 'viewTasks',
    label: 'Tasks access',
    description: 'Open the tasks page and see assignments.',
  },
  {
    key: 'manageTasks',
    label: 'Manage tasks',
    description: 'Create tasks, edit them, and update status.',
  },
  {
    key: 'deleteTasks',
    label: 'Delete tasks',
    description: 'Remove tasks from the board.',
  },
  {
    key: 'viewBudget',
    label: 'Budget access',
    description: 'Open the budget page and review transactions.',
  },
  {
    key: 'manageBudget',
    label: 'Manage budget',
    description: 'Add, edit, and delete budget transactions.',
  },
];

export const PERMISSION_KEYS = PERMISSION_DEFINITIONS.map((permission) => permission.key);

export const createEmptyPermissions = () =>
  Object.fromEntries(PERMISSION_KEYS.map((key) => [key, false]));

const withDerivedPermissions = (permissions = {}) => {
  const nextPermissions = {
    ...createEmptyPermissions(),
    ...permissions,
  };

  if (nextPermissions.manageEvents) {
    nextPermissions.viewEvents = true;
  }

  if (nextPermissions.manageTasks || nextPermissions.deleteTasks) {
    nextPermissions.viewTasks = true;
  }

  if (nextPermissions.manageBudget) {
    nextPermissions.viewBudget = true;
  }

  return nextPermissions;
};

const PRESET_ROLE_CONFIGS = {
  President: withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    manageEvents: true,
    viewTasks: true,
    manageTasks: true,
    deleteTasks: true,
    viewBudget: true,
    manageBudget: true,
  }),
  'Vice President': withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    manageEvents: true,
    viewTasks: true,
    manageTasks: true,
    deleteTasks: true,
    viewBudget: true,
  }),
  Treasurer: withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    viewTasks: true,
    manageTasks: true,
    viewBudget: true,
    manageBudget: true,
  }),
  Secretary: withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    viewTasks: true,
    manageTasks: true,
    viewBudget: true,
  }),
  'Event Coordinator': withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    manageEvents: true,
    viewTasks: true,
    manageTasks: true,
    viewBudget: true,
  }),
  Member: withDerivedPermissions({
    viewDashboard: true,
    viewEvents: true,
    viewTasks: true,
    manageTasks: true,
    viewBudget: true,
  }),
};

export const BOARD_POSITIONS = Object.keys(PRESET_ROLE_CONFIGS);

const ROLE_OVERRIDE_EVENT = 'boardroom:role-override';
const CUSTOM_ROLES_EVENT = 'boardroom:custom-roles';
const ACTIVE_ROLE_STORAGE_PREFIX = 'boardroom-active-role';
const CUSTOM_ROLES_STORAGE_KEY = 'boardroom-custom-roles';
const isBrowser = typeof window !== 'undefined';

const getStorageKey = (userId) => `${ACTIVE_ROLE_STORAGE_PREFIX}:${userId ?? 'anonymous'}`;

const cloneRole = (role) => ({
  ...role,
  permissions: { ...role.permissions },
});

const normalizeRoleName = (value) => value?.trim().replace(/\s+/g, ' ') ?? '';

const sanitizeRole = (role) => {
  const name = normalizeRoleName(role?.name);

  if (!name || BOARD_POSITIONS.includes(name)) {
    return null;
  }

  return {
    name,
    type: 'custom',
    permissions: withDerivedPermissions(role?.permissions),
  };
};

const dispatchRolesEvent = (eventName, detail) => {
  if (!isBrowser) {
    return;
  }

  window.dispatchEvent(new CustomEvent(eventName, { detail }));
};

const loadCustomRolesFromStorage = () => {
  if (!isBrowser) {
    return [];
  }

  const storedValue = window.localStorage.getItem(CUSTOM_ROLES_STORAGE_KEY);

  if (!storedValue) {
    return [];
  }

  try {
    const parsedRoles = JSON.parse(storedValue);

    if (!Array.isArray(parsedRoles)) {
      return [];
    }

    return parsedRoles
      .map((role) => sanitizeRole(role))
      .filter(Boolean)
      .sort((left, right) => left.name.localeCompare(right.name));
  } catch (error) {
    console.warn('Unable to load custom roles from storage.', error);
    return [];
  }
};

const saveCustomRolesToStorage = (roles) => {
  if (!isBrowser) {
    return [];
  }

  const sanitizedRoles = roles
    .map((role) => sanitizeRole(role))
    .filter(Boolean)
    .sort((left, right) => left.name.localeCompare(right.name));

  window.localStorage.setItem(CUSTOM_ROLES_STORAGE_KEY, JSON.stringify(sanitizedRoles));
  dispatchRolesEvent(CUSTOM_ROLES_EVENT, { roles: sanitizedRoles });
  return sanitizedRoles;
};

export function getPresetRoles() {
  return BOARD_POSITIONS.map((name) => ({
    name,
    type: 'preset',
    permissions: { ...PRESET_ROLE_CONFIGS[name] },
  }));
}

export function getCustomRoles() {
  return loadCustomRolesFromStorage().map((role) => cloneRole(role));
}

export function getAllRoles() {
  return [...getPresetRoles(), ...getCustomRoles()];
}

export function getRoleByName(name, roles = getAllRoles()) {
  const normalizedName = normalizeRoleName(name);
  return roles.find((role) => role.name === normalizedName) ?? null;
}

export function getRoleOverride(userId) {
  if (!isBrowser || !userId) {
    return null;
  }

  return normalizeRoleName(window.localStorage.getItem(getStorageKey(userId)));
}

export function setRoleOverride(userId, roleName) {
  if (!isBrowser || !userId) {
    return;
  }

  const storageKey = getStorageKey(userId);
  const normalizedRoleName = normalizeRoleName(roleName);

  if (!normalizedRoleName) {
    window.localStorage.removeItem(storageKey);
  } else {
    window.localStorage.setItem(storageKey, normalizedRoleName);
  }

  dispatchRolesEvent(ROLE_OVERRIDE_EVENT, {
    userId,
    roleName: normalizedRoleName || null,
  });
}

export function upsertCustomRole(role, previousName = null) {
  const nextRole = sanitizeRole(role);

  if (!nextRole) {
    throw new Error('Choose a unique custom role name.');
  }

  const normalizedPreviousName = normalizeRoleName(previousName);
  const currentRoles = getCustomRoles().filter((customRole) => customRole.name !== normalizedPreviousName);

  if (
    currentRoles.some(
      (customRole) => customRole.name.toLowerCase() === nextRole.name.toLowerCase()
    )
  ) {
    throw new Error('That role name is already in use.');
  }

  saveCustomRolesToStorage([...currentRoles, nextRole]);
  return nextRole;
}

export function deleteCustomRole(name) {
  const normalizedName = normalizeRoleName(name);

  if (!normalizedName) {
    return;
  }

  const nextRoles = getCustomRoles().filter((role) => role.name !== normalizedName);
  saveCustomRolesToStorage(nextRoles);
}

export function subscribeToRoleChanges(listener) {
  if (!isBrowser) {
    return () => {};
  }

  const handleChange = (event) => {
    if (
      event.type === 'storage' &&
      event.key &&
      !String(event.key).startsWith(ACTIVE_ROLE_STORAGE_PREFIX) &&
      event.key !== CUSTOM_ROLES_STORAGE_KEY
    ) {
      return;
    }

    listener();
  };

  window.addEventListener(ROLE_OVERRIDE_EVENT, handleChange);
  window.addEventListener(CUSTOM_ROLES_EVENT, handleChange);
  window.addEventListener('storage', handleChange);

  return () => {
    window.removeEventListener(ROLE_OVERRIDE_EVENT, handleChange);
    window.removeEventListener(CUSTOM_ROLES_EVENT, handleChange);
    window.removeEventListener('storage', handleChange);
  };
}
