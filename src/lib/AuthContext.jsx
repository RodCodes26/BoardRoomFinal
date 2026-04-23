import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '@/lib/supabase'; // Using the client we created

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState(null);

  const checkUserAuth = async () => {
    setIsLoadingAuth(true);

    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        setAuthError(error);
        setUser(null);
        setIsAuthenticated(false);
      } else {
        setAuthError(null);
        setUser(session?.user ?? null);
        setIsAuthenticated(!!session?.user);
      }
    } catch (error) {
      setAuthError(error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    checkUserAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthError(null);
      setUser(session?.user ?? null);
      setIsAuthenticated(!!session?.user);
      setIsLoadingAuth(false);
      setAuthChecked(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setAuthError(null);
      setUser(null);
      setIsAuthenticated(false);
      setAuthChecked(true);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const navigateToLogin = () => {
    window.location.href = '/'; 
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authChecked,
      authError,
      checkUserAuth,
      logout,
      navigateToLogin
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
