import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Send, LogOut, Loader2, Sparkles, Bot, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGetChatHistory, useSendMessage } from "@workspace/api-client-react";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { useQueryClient } from "@tanstack/react-query";

export default function Chat() {
  const { user, isLoading: isAuthLoading, sessionId, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: historyData, isLoading: isHistoryLoading } = useGetChatHistory({
    query: {
      enabled: !!user,
      retry: false
    }
  });

  const sendMut = useSendMessage();

  useEffect(() => {
    if (!isAuthLoading && !user) {
      setLocation("/login");
    }
  }, [user, isAuthLoading, setLocation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [historyData?.messages]);

  if (isAuthLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sendMut.isPending) return;

    const userText = input.trim();
    setInput("");

    // Optimistic user message
    const tempId = crypto.randomUUID();
    const userMsg = { 
      id: tempId, 
      role: "user" as const, 
      content: userText, 
      sessionId, 
      createdAt: new Date().toISOString() 
    };

    queryClient.setQueryData(['/api/chat/history'], (old: any) => ({
      ...old,
      messages: [...(old?.messages || []), userMsg]
    }));

    try {
      const res = await sendMut.mutateAsync({ data: { message: userText, sessionId } });
      // Add assistant response
      queryClient.setQueryData(['/api/chat/history'], (old: any) => ({
        ...old,
        messages: [...(old?.messages || []), res.message]
      }));
    } catch (err) {
      console.error("Failed to send", err);
      // Remove optimistic message on fail (simplified)
      queryClient.setQueryData(['/api/chat/history'], (old: any) => ({
        ...old,
        messages: (old?.messages || []).filter((m: any) => m.id !== tempId)
      }));
    }
  };

  const messages = historyData?.messages || [];

  const handleClearChat = () => {
    queryClient.setQueryData(['/api/chat/history'], { messages: [] });
  };

  return (
    <div className="flex flex-col h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 glass-panel sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-900 leading-tight">AI Assistant</h1>
            <p className="text-xs text-slate-500 font-medium">Session Active</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-sm text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{user.username}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClearChat} title="Clear chat" disabled={messages.length === 0} className="text-slate-500 hover:text-orange-600 hover:bg-orange-50 disabled:opacity-30">
            <Trash2 className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={logout} title="Log out" className="text-slate-500 hover:text-red-600 hover:bg-red-50">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto scrollbar-hide p-4 md:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          {isHistoryLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center h-[50vh] text-center px-4"
            >
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                <Bot className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold font-display text-slate-800 mb-2">How can I help you today?</h2>
              <p className="text-slate-500 max-w-md">
                I'm ready to answer your questions, explain complex topics, or just chat. 
                If you ever get stuck, use the buttons below my responses!
              </p>
            </motion.div>
          ) : (
            <div className="py-4">
              {messages.map((msg) => (
                <ChatBubble key={msg.id} message={msg} />
              ))}
              {sendMut.isPending && (
                <div className="flex items-center gap-2 text-slate-400 ml-12 mb-6">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* Input Area */}
      <div className="p-4 md:p-6 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent">
        <div className="max-w-4xl mx-auto relative">
          <form onSubmit={handleSend} className="relative flex items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message the assistant..."
              className="pr-14 h-14 rounded-2xl bg-white shadow-[0_2px_20px_rgba(0,0,0,0.04)] border-slate-200 text-base"
              disabled={sendMut.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-1.5 h-11 w-11 rounded-xl shadow-none hover:shadow-md"
              disabled={!input.trim() || sendMut.isPending}
            >
              <Send className="w-5 h-5 ml-0.5" />
            </Button>
          </form>
          <div className="text-center mt-3 text-xs text-slate-400 font-medium">
            AI can make mistakes. Consider verifying important information.
          </div>
        </div>
      </div>
    </div>
  );
}
