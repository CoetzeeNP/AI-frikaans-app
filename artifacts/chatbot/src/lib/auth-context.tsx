import React, { createContext, useContext, useEffect, useState } from "react";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { v4 as uuidv4 } from "uuid";

interface User {
  id: string;
  username: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  sessionId: string;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { data, isLoading, refetch } = useGetMe({ 
    query: { retry: false, refetchOnWindowFocus: false } 
  });
  
  const logoutMutation = useLogout();

  // Manage stable session ID per browser session
  const [sessionId] = useState(() => {
    const existing = sessionStorage.getItem("chat_session_id");
    if (existing) return existing;
    const newId = uuidv4();
    sessionStorage.setItem("chat_session_id", newId);
    return newId;
  });

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      sessionStorage.removeItem("chat_session_id");
      await refetch();
      setLocation("/login");
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  return (
    <AuthContext.Provider value={{
      user: data?.user || null,
      isLoading,
      sessionId,
      logout: handleLogout
    }}>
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
