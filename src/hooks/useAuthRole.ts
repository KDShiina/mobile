import { useEffect, useState, useCallback } from "react";
import { onAuthStateChanged, type User as FbUser } from "firebase/auth";
import { auth } from "@/config/firebase";
import { getUserProfile } from "@/lib/auth";
import type { AppUser, Role } from "@/types/role";

type AuthState = {
  firebaseUser: FbUser | null;
  profile: AppUser | null;
  loading: boolean;
};

export function useAuthRole(): AuthState & { hasRole: (r: Role[] | Role) => boolean } {
  const [state, setState] = useState<AuthState>({
    firebaseUser: null,
    profile: null,
    loading: true,
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setState({ firebaseUser: null, profile: null, loading: false });
        return;
      }
      const p = await getUserProfile(u.uid);
      setState({ firebaseUser: u, profile: p, loading: false });
    });
    return unsub;
  }, []);

  const hasRole = useCallback((roles: Role[] | Role) => {
    const arr = Array.isArray(roles) ? roles : [roles];
    return !!state.profile && arr.includes(state.profile.role);
  }, [state.profile]);

  return { ...state, hasRole };
}
