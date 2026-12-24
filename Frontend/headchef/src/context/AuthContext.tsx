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
import OnboardingModal from "@/components/Onboarding/OnboardingModal";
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
  openOnboardingModal: () => void;
  closeOnboardingModal: () => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthTab>("signup");
  const [onboardingOpen, setOnboardingOpen] = useState(false);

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
    setOnboardingOpen(false);
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const openOnboardingModal = useCallback(() => setOnboardingOpen(true), []);
  const closeOnboardingModal = useCallback(() => setOnboardingOpen(false), []);

  // Central post-login router: new users go to OnboardingModal, returning users go to /home
  const handleAuthenticated = useCallback(
    (authedUser: AuthUser, tokens: AuthTokens) => {
      setStoredTokens(tokens);
      setUser(authedUser);
      setAuthModalOpen(false);

      if (!authedUser.onboarding_completed) {
        setOnboardingOpen(true);
      } else {
        router.push("/home");
      }
    },
    [router]
  );

  const handleOnboardingCompleted = useCallback((updatedUser: AuthUser) => {
    setUser(updatedUser);
    setOnboardingOpen(false);
  }, []);

  const logout = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    setOnboardingOpen(false);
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
        openOnboardingModal,
        closeOnboardingModal,
        refreshUser,
        logout,
      }}
    >
      {children}

      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        onClose={closeAuthModal}
        onAuthenticated={handleAuthenticated}
      />

      <OnboardingModal
        isOpen={onboardingOpen}
        user={user}
        onClose={closeOnboardingModal}
        onCompleted={handleOnboardingCompleted}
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