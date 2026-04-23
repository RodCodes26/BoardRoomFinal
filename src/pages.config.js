
import Dashboard from '@/pages/Dashboard';
import Events from '@/pages/Events';
import Tasks from '@/pages/Tasks';
import Budget from '@/pages/Budget';
import AppLayout from '@/Layout.jsx';


export const PAGES = {
  dashboard: Dashboard,
  events: Events,
  tasks: Tasks,
  budget: Budget,
};

export const pagesConfig = {
  mainPage: 'dashboard',
  Pages: PAGES,
  Layout: AppLayout,
};
