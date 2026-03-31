import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useLogin } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, LogIn, AlertCircle } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const loginMut = useLogin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMut.mutateAsync({ data: { username, password } });
      // Redirect hard to reload context cleanly, or just setLocation
      window.location.href = `${import.meta.env.BASE_URL}chat`;
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-slate-50">
      {/* Abstract Background Image */}
      <img 
        src={`${import.meta.env.BASE_URL}images/auth-bg.png`}
        alt="Abstract gradient background"
        className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-multiply"
      />
      
      <div className="relative z-10 w-full max-w-md px-4">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="glass-panel p-8 md:p-10 rounded-[2rem]"
        >
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center shadow-xl shadow-primary/20 mb-6">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-display font-bold text-slate-900">Welcome Back</h1>
            <p className="text-slate-500 mt-2">Sign in to continue your conversation</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {loginMut.isError && (
              <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm flex items-start gap-2 border border-red-100">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>Invalid credentials. Please check your username and password.</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 ml-1">Username</label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                className="bg-white/80 h-14"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 ml-1">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="bg-white/80 h-14"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-14 mt-4 text-base"
              disabled={loginMut.isPending || !username || !password}
            >
              {loginMut.isPending ? "Signing in..." : (
                <>
                  Sign In <LogIn className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
