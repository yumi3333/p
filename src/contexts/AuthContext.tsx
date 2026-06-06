import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/clerk-react";
import { supabase, isSupabaseAvailable, getSupabase } from "@/lib/supabase";

interface AuthState {
  /** 是否已登录 */
  isSignedIn: boolean;
  /** 是否正在加载 */
  isLoaded: boolean;
  /** Clerk 用户 ID（也是 Supabase items.user_id） */
  userId: string | null;
  /** 用户名 */
  username: string | null;
  /** 退出登录 */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  isSignedIn: false,
  isLoaded: false,
  userId: null,
  username: null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useClerkAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (isSignedIn && user) {
      setUserId(user.id);

      const name =
        user.fullName ||
        user.primaryEmailAddress?.emailAddress?.split("@")[0] ||
        user.username ||
        "用户";
      setUsername(name);

      // 首次 Clerk 登录成功后，尝试与 Supabase 建立连接
      if (!initializedRef.current && isSupabaseAvailable) {
        initializedRef.current = true;
      }
    } else if (!isSignedIn && userLoaded) {
      setUserId(null);
      setUsername(null);
      initializedRef.current = false;
    }
  }, [isSignedIn, user, userLoaded]);

  return (
    <AuthContext.Provider
      value={{
        isSignedIn: isSignedIn && !!userId,
        isLoaded,
        userId,
        username,
        signOut: async () => {
          setUserId(null);
          setUsername(null);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
