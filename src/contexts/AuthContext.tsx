import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase, isSupabaseAvailable } from "@/lib/supabase";
import {
  localSignIn,
  localSignUp,
  saveLocalSession,
  getLocalSession,
  clearLocalSession,
} from "@/utils/local-auth";

/** 本地用户对象，兼容 Supabase User 接口 */
export interface LocalUser {
  id: string;
  email: string;
  isLocal: true;
}

export function isLocalUser(user: User | LocalUser | null): user is LocalUser {
  return user !== null && "isLocal" in user && user.isLocal === true;
}

interface AuthState {
  user: User | LocalUser | null;
  session: Session | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  signUp: (username: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  session: null,
  loading: false,
  signIn: async () => ({ error: "未初始化" }),
  signUp: async () => ({ error: "未初始化" }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | LocalUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      // 1. 先检查 Supabase session
      if (isSupabaseAvailable && supabase) {
        const { data: { session: s } } = await supabase.auth.getSession();
        if (s?.user) {
          setSession(s);
          setUser(s.user);
          setLoading(false);
          return;
        }
      }

      // 2. 再检查本地 session
      const localSession = getLocalSession();
      if (localSession) {
        setUser({
          id: `local_${localSession.username}`,
          email: `${localSession.username}@local`,
          isLocal: true,
        });
      }

      setLoading(false);
    }

    initAuth();

    // 监听 Supabase 认证状态变化
    if (isSupabaseAvailable && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
        if (s?.user) {
          setSession(s);
          setUser(s.user);
        }
      });
      return () => subscription.unsubscribe();
    }
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const email = `${username}@propintel.local`;

    // 1. 先尝试 Supabase 登录
    if (isSupabaseAvailable && supabase) {
      const { error, data } = await supabase.auth.signInWithPassword({ email, password });
      if (!error && data.session) {
        setSession(data.session);
        setUser(data.session.user);
        return {};
      }
    }

    // 2. Supabase 失败 → 尝试本地登录
    const result = await localSignIn(username, password);
    if (result.error) {
      return { error: "用户名或密码错误" };
    }

    saveLocalSession(username);
    setUser({
      id: `local_${username}`,
      email: `${username}@local`,
      isLocal: true,
    });
    return {};
  }, []);

  const signUp = useCallback(async (username: string, password: string) => {
    const email = `${username}@propintel.local`;

    // 1. 先创建本地账户（保底，确保用户能立即使用）
    const localResult = await localSignUp(username, password);
    if (localResult.error && !localResult.error.includes("已存在")) {
      return localResult;
    }

    // 2. 静默尝试 Supabase 注册（后台进行，不阻塞用户）
    if (isSupabaseAvailable && supabase) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (!error) {
        if (data.session) {
          // Supabase 注册成功且自动登录（邮件确认已关闭）
          setSession(data.session);
          setUser(data.session.user);
          return {};
        }
        // Supabase 注册成功但需要邮件确认 → 先用本地账户
      } else if (error.message.includes("already registered")) {
        // 用户已在 Supabase 存在，尝试直接登录
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (!signInError && signInData.session) {
          setSession(signInData.session);
          setUser(signInData.session.user);
          return {};
        }
      }
    }

    // 3. 回退到本地登录状态
    saveLocalSession(username);
    setUser({
      id: `local_${username}`,
      email: `${username}@local`,
      isLocal: true,
    });
    return {};
  }, []);

  const signOut = useCallback(async () => {
    clearLocalSession();
    if (isSupabaseAvailable && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
