import { createClient } from '@supabase/supabase-js';

const clone = (value) => JSON.parse(JSON.stringify(value));

const normalizeSupabaseUrl = (value) => {
  if (!value) {
    return '';
  }

  return value
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '');
};

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_KEY ??
  ''
).trim();

let remoteSupabase = null;

if (supabaseUrl && supabaseAnonKey) {
  try {
    remoteSupabase = createClient(supabaseUrl, supabaseAnonKey);
  } catch (error) {
    console.warn('Falling back to local demo data because Supabase failed to initialize.', error);
  }
}

const DEMO_USER = {
  id: 'demo-user',
  email: 'demo@boardroom.app',
  user_metadata: {
    full_name: 'Rodney Harrington Jr.',
    role: 'admin',
    is_demo: true,
  },
};

const DEMO_SESSION = {
  access_token: 'demo-access-token',
  refresh_token: 'demo-refresh-token',
  token_type: 'bearer',
  expires_in: 0,
  user: DEMO_USER,
};

const demoToday = new Date();
const isoDate = (date) => date.toISOString().slice(0, 10);
const addDays = (days) => {
  const date = new Date(demoToday);
  date.setDate(date.getDate() + days);
  return isoDate(date);
};

const DEFAULT_TABLES = {
  events: [
    {
      id: 'event-1',
      title: 'Executive Board Meeting',
      description: 'Monthly planning meeting with officers and committee leads.',
      date: addDays(3),
      start_time: '18:00',
      end_time: '19:30',
      location: 'Student Union Room 204',
      type: 'meeting',
      status: 'upcoming',
    },
    {
      id: 'event-2',
      title: 'Spring Volunteer Mixer',
      description: 'Recruitment and networking event for new members.',
      date: addDays(10),
      start_time: '17:30',
      end_time: '20:00',
      location: 'Campus Commons',
      type: 'social',
      status: 'upcoming',
    },
  ],
  tasks: [
    {
      id: 'task-1',
      title: 'Finalize event agenda',
      description: 'Confirm talking points and presenters for the next board meeting.',
      assigned_to: 'president@boardroom.app',
      due_date: addDays(2),
      priority: 'high',
      status: 'in_progress',
      category: 'admin',
      created_date: demoToday.toISOString(),
    },
    {
      id: 'task-2',
      title: 'Send sponsorship outreach',
      description: 'Email local businesses about fundraiser sponsorship packages.',
      assigned_to: 'vp@boardroom.app',
      due_date: addDays(6),
      priority: 'medium',
      status: 'todo',
      category: 'marketing',
      created_date: demoToday.toISOString(),
    },
    {
      id: 'task-3',
      title: 'Reconcile March expenses',
      description: 'Verify receipts and update the monthly budget report.',
      assigned_to: 'treasurer@boardroom.app',
      due_date: addDays(-1),
      priority: 'high',
      status: 'todo',
      category: 'finance',
      created_date: demoToday.toISOString(),
    },
  ],
  expenses: [
    {
      id: 'expense-1',
      description: 'Printing flyers',
      amount: 42.5,
      category: 'marketing',
      date: addDays(-5),
      type: 'expense',
      receipt_url: '',
      notes: '100 full-color flyers',
    },
    {
      id: 'expense-2',
      description: 'Member dues deposit',
      amount: 320,
      category: 'other',
      date: addDays(-12),
      type: 'income',
      receipt_url: '',
      notes: 'Collected at kickoff meeting',
    },
    {
      id: 'expense-3',
      description: 'Pizza for volunteer night',
      amount: 76.8,
      category: 'food',
      date: addDays(-2),
      type: 'expense',
      receipt_url: '',
      notes: '',
    },
  ],
  attendance: [
    {
      id: 'attendance-1',
      event_id: 'event-1',
      member_name: 'Rodney Harrington Jr.',
      member_email: 'demo@boardroom.app',
      status: 'present',
      notes: '',
    },
  ],
  profiles: [
    {
      id: DEMO_USER.id,
      full_name: 'BoardRoom Demo Admin',
      e_board_position: 'President',
      email: DEMO_USER.email,
    },
  ],
  app_logs: [],
};

const STORAGE_PREFIX = 'boardroom-demo';
const memoryTables = new Map();

const getStorageKey = (table) => `${STORAGE_PREFIX}:${table}`;

const getDefaultRows = (table) => clone(DEFAULT_TABLES[table] ?? []);

const loadRows = (table) => {
  if (typeof window === 'undefined') {
    if (!memoryTables.has(table)) {
      memoryTables.set(table, getDefaultRows(table));
    }

    return clone(memoryTables.get(table));
  }

  const storageKey = getStorageKey(table);
  const storedValue = window.localStorage.getItem(storageKey);

  if (!storedValue) {
    const seededRows = getDefaultRows(table);
    window.localStorage.setItem(storageKey, JSON.stringify(seededRows));
    return clone(seededRows);
  }

  try {
    return JSON.parse(storedValue);
  } catch (error) {
    const seededRows = getDefaultRows(table);
    window.localStorage.setItem(storageKey, JSON.stringify(seededRows));
    return clone(seededRows);
  }
};

const saveRows = (table, rows) => {
  if (typeof window === 'undefined') {
    memoryTables.set(table, clone(rows));
    return;
  }

  window.localStorage.setItem(getStorageKey(table), JSON.stringify(rows));
};

const createId = (table) => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${table}-${crypto.randomUUID()}`;
  }

  return `${table}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const applyFilters = (rows, filters) =>
  rows.filter((row) => filters.every(({ column, value }) => row?.[column] === value));

class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.operation = 'select';
    this.columns = '*';
    this.payload = null;
    this.filters = [];
    this.orderConfig = null;
    this.expectSingle = false;
  }

  select(columns = '*') {
    this.operation = 'select';
    this.columns = columns;
    return this;
  }

  insert(rows) {
    this.operation = 'insert';
    this.payload = rows;
    return this;
  }

  update(values) {
    this.operation = 'update';
    this.payload = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(column, value) {
    this.filters.push({ column, value });
    return this;
  }

  order(column, config = {}) {
    this.orderConfig = {
      column,
      ascending: config.ascending !== false,
    };
    return this;
  }

  single() {
    this.expectSingle = true;
    return this;
  }

  async executeRemote() {
    if (!remoteSupabase) {
      return null;
    }

    try {
      let query = remoteSupabase.from(this.table);

      if (this.operation === 'select') {
        query = query.select(this.columns);
      }

      if (this.operation === 'insert') {
        query = query.insert(Array.isArray(this.payload) ? this.payload : [this.payload]).select();
      }

      if (this.operation === 'update') {
        query = query.update(this.payload);
      }

      if (this.operation === 'delete') {
        query = query.delete();
      }

      this.filters.forEach(({ column, value }) => {
        query = query.eq(column, value);
      });

      if (this.orderConfig && typeof query.order === 'function') {
        query = query.order(this.orderConfig.column, {
          ascending: this.orderConfig.ascending,
        });
      }

      if (this.expectSingle && typeof query.single === 'function') {
        return await query.single();
      }

      return await query;
    } catch (error) {
      return { data: null, error };
    }
  }

  async executeLocal() {
    const rows = loadRows(this.table);

    if (this.operation === 'select') {
      let results = applyFilters(rows, this.filters);

      if (this.orderConfig) {
        const { column, ascending } = this.orderConfig;
        results = [...results].sort((left, right) => {
          const leftValue = left?.[column];
          const rightValue = right?.[column];

          if (leftValue === rightValue) {
            return 0;
          }

          if (leftValue == null) {
            return 1;
          }

          if (rightValue == null) {
            return -1;
          }

          if (leftValue > rightValue) {
            return ascending ? 1 : -1;
          }

          return ascending ? -1 : 1;
        });
      }

      if (this.expectSingle) {
        if (!results.length) {
          return {
            data: null,
            error: {
              code: 'PGRST116',
              message: 'No rows found',
            },
          };
        }

        return { data: results[0], error: null };
      }

      return { data: results, error: null };
    }

    if (this.operation === 'insert') {
      const incomingRows = Array.isArray(this.payload) ? this.payload : [this.payload];
      const insertedRows = incomingRows.map((row) => ({
        created_date: new Date().toISOString(),
        ...row,
        id: row.id ?? createId(this.table),
      }));
      const nextRows = [...rows, ...insertedRows];
      saveRows(this.table, nextRows);
      return { data: insertedRows, error: null };
    }

    if (this.operation === 'update') {
      let updatedRows = [];
      const nextRows = rows.map((row) => {
        if (!applyFilters([row], this.filters).length) {
          return row;
        }

        const updatedRow = { ...row, ...this.payload };
        updatedRows.push(updatedRow);
        return updatedRow;
      });
      saveRows(this.table, nextRows);
      return { data: updatedRows, error: null };
    }

    if (this.operation === 'delete') {
      const removedRows = applyFilters(rows, this.filters);
      const nextRows = rows.filter((row) => !applyFilters([row], this.filters).length);
      saveRows(this.table, nextRows);
      return { data: removedRows, error: null };
    }

    return { data: null, error: null };
  }

  async execute() {
    const remoteResult = await this.executeRemote();

    if (remoteResult && !remoteResult.error) {
      return remoteResult;
    }

    return this.executeLocal();
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }
}

const auth = {
  async getSession() {
    if (remoteSupabase) {
      try {
        const result = await remoteSupabase.auth.getSession();

        if (result?.data?.session) {
          return result;
        }
      } catch (error) {
        console.warn('Falling back to a local demo session.', error);
      }
    }

    return { data: { session: DEMO_SESSION }, error: null };
  },

  async getUser() {
    if (remoteSupabase) {
      try {
        const result = await remoteSupabase.auth.getUser();

        if (result?.data?.user) {
          return result;
        }
      } catch (error) {
        console.warn('Falling back to a local demo user.', error);
      }
    }

    return { data: { user: DEMO_USER }, error: null };
  },

  onAuthStateChange(callback) {
    if (remoteSupabase) {
      try {
        return remoteSupabase.auth.onAuthStateChange(callback);
      } catch (error) {
        console.warn('Using a local auth subscription fallback.', error);
      }
    }

    const timeoutId = setTimeout(() => {
      callback('SIGNED_IN', DEMO_SESSION);
    }, 0);

    return {
      data: {
        subscription: {
          unsubscribe: () => clearTimeout(timeoutId),
        },
      },
    };
  },

  async signOut() {
    if (remoteSupabase) {
      try {
        return await remoteSupabase.auth.signOut();
      } catch (error) {
        console.warn('Ignoring remote sign-out failure in local demo mode.', error);
      }
    }

    return { error: null };
  },
};

export const supabase = {
  auth,
  from(table) {
    return new QueryBuilder(table);
  },
};
