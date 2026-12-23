"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import AuthModal, { AuthTab } from "@/components/Auth/AuthModal";
import {
  apiFetch,
  AuthTokens,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  auth_provider: "EMAIL_OTP" | "GOOGLE";
  onboarding_step: number;
  onboarding_completed: boolean;
  household_servings: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  openAuthModal: (tab?: AuthTab) => void;
  closeAuthModal: () => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<AuthTab>("signup");

  const refreshUser = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const me = await apiFetch<AuthUser>("/auth/me/");
      setUser(me);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuthModal = useCallback((tab: AuthTab = "signup") => {
    setModalTab(tab);
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleAuthenticated = useCallback(
    (authedUser: AuthUser, tokens: AuthTokens) => {
      setStoredTokens(tokens);
      setUser(authedUser);
    },
    []
  );

  const logout = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    router.push("/");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        openAuthModal,
        closeAuthModal,
        refreshUser,
        logout,
      }}
    >
      {children}
      <AuthModal
        isOpen={modalOpen}
        initialTab={modalTab}
        onClose={closeAuthModal}
        onAuthenticated={handleAuthenticated}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}