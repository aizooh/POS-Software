import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react/src/generated/api.schemas";
import { useLocation } from "wouter";

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [, setLocation] = useLocation();

  const { data: fetchedUser, isLoading, error } = useGetCurrentUser({
    query: {
      retry: false,
    }
  });

  const logoutMutation = useLogout();

  useEffect(() => {
    if (fetchedUser) {
      setUser(fetchedUser);
    } else if (error) {
      setUser(null);
    }
  }, [fetchedUser, error]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        setUser(null);
        setLocation("/");
      }
    });
  };

  return (
    <AuthContext.Provider value={{ user, setUser, isLoading, logout: handleLogout }}>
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
