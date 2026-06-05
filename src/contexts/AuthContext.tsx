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

  const signIn = useCallback(async (usernameOrEmail: string, password: string) => {
    if (!isSupabaseAvailable || !supabase) {
      return { error: "Supabase 未配置，无法登录" };
    }
    let email = usernameOrEmail;
    if (!usernameOrEmail.includes("@")) {
      email = `${usernameOrEmail}@propintel.local`;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        return { error: "用户名或密码错误" };
      }
      if (error.message.includes("Email not confirmed")) {
        return { error: "账户未确认，请先验证邮箱" };
      }
      return { error: error.message };
    }
    return {};
  }, []);

  const signUp = useCallback(async (usernameOrEmail: string, password: string) => {
    if (!isSupabaseAvailable || !supabase) {
      return { error: "Supabase 未配置，无法注册" };
    }
    let email = usernameOrEmail;
    if (!usernameOrEmail.includes("@")) {
      email = `${usernameOrEmail}@propintel.local`;
    }

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      if (error.message.includes("already registered")) {
        return { error: "该用户已存在，请直接登录" };
      }
      return { error: error.message };
    }
    // 如果注册后直接返回了 session（邮箱确认关闭时），自动登录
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
