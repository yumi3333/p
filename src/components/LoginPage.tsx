import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { PackageIcon, ShieldCheckIcon } from "./icons";

interface LoginPageProps {
  onSkipLogin?: () => void;
}

export function LoginPage({ onSkipLogin }: LoginPageProps) {
  const { signIn, signUp } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!username.trim() || !password.trim()) {
      setError("请填写用户名和密码");
      return;
    }
    if (password.length < 6) {
      setError("密码至少需要 6 位");
      return;
    }

    setLoading(true);
    try {
        if (isRegister) {
        const result = await signUp(username.trim(), password);
        if (result.error) {
          setError(result.error);
        } else {
          setSuccess("注册成功！正在登录...");
          // 注册成功后手动登录
          const loginResult = await signIn(username.trim(), password);
          if (loginResult.error) {
            setSuccess("");
            setError(loginResult.error);
          }
        }
      } else {
        const result = await signIn(username.trim(), password);
        if (result.error) {
          setError(result.error);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4">
      <div className="w-full max-w-sm">
        {/* Logo 区域 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 backdrop-blur mb-4">
            <PackageIcon size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">家当情报局</h1>
          <p className="text-sm text-slate-400 mt-1">你的物品过期管理助手</p>
        </div>

        {/* 登录卡片 */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            {isRegister ? "创建账户" : "欢迎回来"}
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            {isRegister ? "输入以下信息创建新账户" : "登录以查看你的物品"}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {isRegister ? "用户名" : "用户名 / 邮箱"}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isRegister ? "输入用户名" : "输入用户名或邮箱"}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="输入密码（至少 6 位）"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-600">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? "处理中..." : isRegister ? "注册" : "登录"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setSuccess("");
              }}
              className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              {isRegister ? "已有账户？去登录" : "没有账户？去注册"}
            </button>
          </div>

          {onSkipLogin && (
            <div className="mt-3 pt-3 border-t border-slate-100 text-center">
              <button
                onClick={onSkipLogin}
                className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                跳过登录，直接使用
              </button>
            </div>
          )}
        </div>

        {/* 底部信息 */}
        <p className="text-center text-xs text-slate-500 mt-6">
          <ShieldCheckIcon size={12} className="inline mr-1" />
          登录后可在任意设备查看你的物品
        </p>
      </div>
    </div>
  );
}
