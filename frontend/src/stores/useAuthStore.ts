import { create } from "zustand";
import { queryClient } from "../lib/queryClient";
import {
  ApiRequestError,
  logoutSessionApi,
  refreshSessionApi,
  requestOtpApi,
  verifyOtpApi,
} from "../services/authApi";
import type {
  AuthSessionResponse,
  OtpRequestResponse,
  PublicUser,
} from "../types/auth";

interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  challenge: OtpRequestResponse | null;
  initializing: boolean;
  submitting: boolean;
  error: string | null;
  restoreSession: () => Promise<void>;
  requestOtp: (phone: string) => Promise<boolean>;
  verifyOtp: (otp: string) => Promise<boolean>;
  resetChallenge: () => void;
  clearError: () => void;
  syncUser: (user: PublicUser) => void;
  applySession: (session: AuthSessionResponse) => void;
  logout: () => Promise<void>;
}

let inFlightRestore: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  accessToken: null,
  challenge: null,
  initializing: true,
  submitting: false,
  error: null,

  restoreSession: async () => {
    if (inFlightRestore) {
      return inFlightRestore;
    }

    inFlightRestore = (async () => {
      try {
        const session = await refreshSessionApi();
        set({
          user: session.user,
          accessToken: session.accessToken,
          initializing: false,
          error: null,
        });
      } catch (err) {
        // 401 simply means no active refresh cookie yet (guest visitor).
        if (err instanceof ApiRequestError && err.status === 401) {
          set({
            user: null,
            accessToken: null,
            initializing: false,
            error: null,
          });
          return;
        }
        set({
          user: null,
          accessToken: null,
          initializing: false,
          error:
            err instanceof Error
              ? err.message
              : "Failed to restore member session",
        });
      } finally {
        inFlightRestore = null;
      }
    })();

    return inFlightRestore;
  },

  requestOtp: async (phone: string) => {
    set({ submitting: true, error: null });
    try {
      const challenge = await requestOtpApi(phone);
      set({ challenge, submitting: false, error: null });
      return true;
    } catch (err) {
      set({
        submitting: false,
        error: err instanceof Error ? err.message : "Failed to send OTP",
      });
      return false;
    }
  },

  verifyOtp: async (otp: string) => {
    const challenge = get().challenge;
    if (!challenge) {
      set({ error: "Request a verification code first" });
      return false;
    }

    set({ submitting: true, error: null });
    try {
      const session = await verifyOtpApi({
        challengeId: challenge.challengeId,
        phone: challenge.phone,
        otp: otp.trim(),
      });
      set({
        user: session.user,
        accessToken: session.accessToken,
        challenge: null,
        submitting: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        submitting: false,
        error: err instanceof Error ? err.message : "Invalid verification code",
      });
      return false;
    }
  },

  resetChallenge: () => {
    set({ challenge: null, error: null });
  },

  clearError: () => {
    if (get().error) {
      set({ error: null });
    }
  },

  syncUser: (user) => set({ user }),

  applySession: (session) => {
    queryClient.clear();
    set({
      user: session.user,
      accessToken: session.accessToken,
      challenge: null,
      initializing: false,
      submitting: false,
      error: null,
    });
  },

  logout: async () => {
    set({ submitting: true, error: null });
    try {
      await logoutSessionApi();
    } catch {
      // Clear in-memory state even if server session already expired.
    } finally {
      queryClient.clear();
      set({
        user: null,
        accessToken: null,
        challenge: null,
        submitting: false,
        error: null,
      });
    }
  },
}));
