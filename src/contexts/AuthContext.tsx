import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase, isSupabaseAvailable } from "@/lib/supabase";

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  session: null,
  loading: false,
  signIn: async () => ({ error: "Supabase 未配置" }),
  signUp: async () => ({ error: "Supabase 未配置" }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseAvailable || !supabase) {
      setLoading(false);
      return;
    }

    // 获取当前 session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    if (!isSupabaseAvailable || !supabase) {
      return { error: "服务未配置，无法登录" };
    }
    // 内部用用户名生成唯一标识（用户无感知）
    const email = `${username}@propintel.local`;

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        return { error: "用户名或密码错误" };
      }
      return { error: "登录失败，请重试" };
    }
    return {};
  }, []);

  const signUp = useCallback(async (username: string, password: string) => {
    if (!isSupabaseAvailable || !supabase) {
      return { error: "服务未配置，无法注册" };
    }
    const email = `${username}@propintel.local`;

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      if (error.message.includes("already registered")) {
        return { error: "该用户名已存在，请直接登录" };
      }
      return { error: "注册失败，请重试" };
    }
    // 注册成功后直接自动登录
    if (data.session) {
      setSession(data.session);
      setUser(data.session.user);
    }
    return {};
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseAvailable || !supabase) return;
    await supabase.auth.signOut();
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
