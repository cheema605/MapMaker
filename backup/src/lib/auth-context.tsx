"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

interface AuthUser {
  email: string;
  isAdmin: boolean;
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  login: (token: string, email: string, isAdmin: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Load token from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("mapmaker_token");
    const savedEmail = localStorage.getItem("mapmaker_email");
    const savedIsAdmin = localStorage.getItem("mapmaker_is_admin");

    if (savedToken && savedEmail) {
      setToken(savedToken);
      setUser({
        email: savedEmail,
        isAdmin: savedIsAdmin === "true",
      });
    }
    setLoading(false);
  }, []);

  const login = (newToken: string, email: string, isAdmin: boolean) => {
    localStorage.setItem("mapmaker_token", newToken);
    localStorage.setItem("mapmaker_email", email);
    localStorage.setItem("mapmaker_is_admin", isAdmin ? "true" : "false");
    
    setToken(newToken);
    setUser({ email, isAdmin });
  };

  const logout = () => {
    localStorage.removeItem("mapmaker_token");
    localStorage.removeItem("mapmaker_email");
    localStorage.removeItem("mapmaker_is_admin");
    
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
