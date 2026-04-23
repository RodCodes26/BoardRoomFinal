import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from '@/pages.config'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from '@/lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import AccessDenied from '@/components/AccessDenied';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const { Pages = {}, Layout, mainPage } = pagesConfig;
const pageEntries = Object.entries(Pages);
const mainPageKey = mainPage ?? pageEntries[0]?.[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : null;

const PAGE_ACCESS = {
  dashboard: { permissionKey: 'canViewDashboard', label: 'Dashboard' },
  events: { permissionKey: 'canViewEvents', label: 'Events' },
  tasks: { permissionKey: 'canViewTasks', label: 'Tasks' },
  budget: { permissionKey: 'canViewBudget', label: 'Budget' },
};

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const PermissionBoundary = ({ pageKey, children }) => {
  const {
    loading,
    canViewDashboard,
    canViewEvents,
    canViewTasks,
    canViewBudget,
  } = useCurrentUser();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  const accessConfig = PAGE_ACCESS[pageKey];

  if (!accessConfig) {
    return children;
  }

  const permissions = {
    canViewDashboard,
    canViewEvents,
    canViewTasks,
    canViewBudget,
  };

  if (permissions[accessConfig.permissionKey]) {
    return children;
  }

  const fallbackPage =
    (canViewDashboard && { path: '/dashboard', label: 'Open Dashboard' }) ||
    (canViewEvents && { path: '/events', label: 'Open Events' }) ||
    (canViewTasks && { path: '/tasks', label: 'Open Tasks' }) ||
    (canViewBudget && { path: '/budget', label: 'Open Budget' }) ||
    null;

  return (
    <AccessDenied
      pageName={accessConfig.label}
      fallbackPath={fallbackPage?.path ?? null}
      fallbackLabel={fallbackPage?.label ?? 'Open an available page'}
    />
  );
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <PermissionBoundary pageKey={mainPageKey}>
            {MainPage ? <MainPage /> : <PageNotFound />}
          </PermissionBoundary>
        </LayoutWrapper>
      } />
      {pageEntries.map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <PermissionBoundary pageKey={path}>
                <Page />
              </PermissionBoundary>
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
