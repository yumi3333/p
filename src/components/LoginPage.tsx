import React from "react";
import { SignIn, SignUp } from "@clerk/clerk-react";
import { PackageIcon } from "./icons";

export function LoginPage() {
  const [mode, setMode] = React.useState<"sign-in" | "sign-up">("sign-in");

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

        {/* Clerk 登录/注册卡片 */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {mode === "sign-in" ? (
            <>
              <SignIn
                routing="virtual"
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    card: "shadow-none rounded-none p-4",
                    headerTitle: "text-base font-bold",
                    headerSubtitle: "text-xs",
                    formButtonPrimary:
                      "bg-slate-900 hover:bg-slate-800 text-sm font-semibold",
                    formFieldInput:
                      "rounded-lg border-slate-200 text-sm",
                    footerAction: "text-xs",
                  },
                }}
              />
              <div className="px-4 pb-4 text-center">
                <button
                  onClick={() => setMode("sign-up")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                >
                  没有账户？去注册
                </button>
              </div>
            </>
          ) : (
            <>
              <SignUp
                routing="virtual"
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    card: "shadow-none rounded-none p-4",
                    headerTitle: "text-base font-bold",
                    headerSubtitle: "text-xs",
                    formButtonPrimary:
                      "bg-slate-900 hover:bg-slate-800 text-sm font-semibold",
                    formFieldInput:
                      "rounded-lg border-slate-200 text-sm",
                    footerAction: "text-xs",
                  },
                }}
              />
              <div className="px-4 pb-4 text-center">
                <button
                  onClick={() => setMode("sign-in")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                >
                  已有账户？去登录
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-xs text-slate-500 mt-4">
          登录后数据将自动同步到云端，多设备共享
        </p>
      </div>
    </div>
  );
}
