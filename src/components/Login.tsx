import React, { useState } from "react";
import { Lock, User, RefreshCw, KeyRound, CheckCircle } from "lucide-react";
import { motion } from "motion/react";

interface LoginProps {
  onLoginSuccess: (username: string, role: "admin" | "staff", token: string) => void;
  apiLogin: (u: string, p: string) => Promise<any>;
}

export default function Login({ onLoginSuccess, apiLogin }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const session = await apiLogin(username, password);
      onLoginSuccess(session.username, session.role, session.token);
    } catch (err: any) {
      setError(err.message || "Failed secure authentication request. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const autofillUser = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError(null);
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-radial from-slate-900 via-slate-950 to-neutral-950 p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 space-y-8"
      >
        <div className="text-center space-y-2">
          {/* Decorative Logo Icon */}
          <div className="mx-auto w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-inner">
            <Lock className="w-6 h-6 text-indigo-400" />
          </div>
          <h2 className="text-2xl font-black tracking-widest text-indigo-400 font-sans">
            SHINV
          </h2>
          <p className="text-sm text-slate-400">
            Sign in to access your cloud synchronized stock dashboard
          </p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-xl flex items-start gap-2.5"
          >
            <span className="font-semibold select-none">✕</span>
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              User Login Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <User className="w-4.5 h-4.5" />
              </span>
              <input
                id="username-input"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username (e.g., admin)"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Access Secret Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <KeyRound className="w-4.5 h-4.5" />
              </span>
              <input
                id="password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Secret key"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>
          </div>

          <button
            id="login-submit-button"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-xl cursor-pointer hover:shadow-indigo-500/10 hover:shadow-lg focus:outline-none active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                Authenticating Session...
              </>
            ) : (
              "Sign In Securely"
            )}
          </button>
        </form>

        {/* Secure Passwords Credentials Seed Guidance */}
        <div className="pt-6 border-t border-slate-800/60 bg-slate-900/30 rounded-b-2xl space-y-3">
          <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5 px-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Default credentials for seamless access:
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              id="autofill-admin-btn"
              type="button"
              onClick={() => autofillUser("admin", "admin123")}
              className="text-left p-2.5 bg-slate-950/50 hover:bg-slate-950 border border-slate-800 hover:border-slate-750 rounded-xl transition-all cursor-pointer group"
            >
              <div className="text-xs font-semibold text-slate-300 group-hover:text-indigo-400 transition-colors">Administrator</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">U: admin</div>
              <div className="text-[10px] text-slate-500 font-mono">P: admin123</div>
            </button>
            <button
              id="autofill-staff-btn"
              type="button"
              onClick={() => autofillUser("staff", "staff123")}
              className="text-left p-2.5 bg-slate-950/50 hover:bg-slate-950 border border-slate-800 hover:border-slate-750 rounded-xl transition-all cursor-pointer group"
            >
              <div className="text-xs font-semibold text-slate-300 group-hover:text-amber-400 transition-colors">Warehouse Staff</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">U: staff</div>
              <div className="text-[10px] text-slate-500 font-mono">P: staff123</div>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
