import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { PackageIcon } from "./icons";

export function LoginPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("请输入邮箱和密码");
      return;
    }
    if (!email.includes("@")) {
      setError("请输入有效的邮箱地址");
      return;
    }
    setLoading(true);
    const result = mode === "sign-in"
      ? await signIn(email.trim(), password)
      : await signUp(email.trim(), password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 backdrop-blur mb-3">
            <PackageIcon size={28} className="text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">家当情报局</h1>
          <p className="text-xs text-slate-400 mt-1">记录每一件家当</p>
        </div>

        {/* 登录/注册卡片 */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            {mode === "sign-in" ? "登录" : "注册"}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {mode === "sign-in" ? "欢迎回来" : "创建新账户，数据将同步到云端"}
          </p>

          {error && (
            <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="输入邮箱地址"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="输入密码"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {loading ? "处理中..." : mode === "sign-in" ? "登录" : "注册"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setError(""); }}
              className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              {mode === "sign-in" ? "没有账户？去注册" : "已有账户？去登录"}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-4">
          登录后数据将自动同步到云端，多设备共享
        </p>
      </div>
    </div>
  );
}
