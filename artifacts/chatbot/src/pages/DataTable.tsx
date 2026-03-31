import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, RefreshCw, MessageSquare, Activity, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { useGetAdminData } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

type Tab = "messages" | "interactions";

const INTERACTION_LABELS: Record<string, { label: string; color: string }> = {
  understand: { label: "I Understand", color: "bg-green-100 text-green-700" },
  dont_understand: { label: "Don't Understand", color: "bg-orange-100 text-orange-700" },
  translate: { label: "Translate to English", color: "bg-blue-100 text-blue-700" },
  tutor_request: { label: "Ask for Tutor", color: "bg-purple-100 text-purple-700" },
};

function truncate(str: string, max: number) {
  return str.length > max ? str.slice(0, max) + "…" : str;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString();
}

export default function DataTable() {
  const [, setLocation] = useLocation();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("messages");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data, isLoading, refetch, isFetching } = useGetAdminData({
    query: { enabled: !!user, retry: false },
  });

  useEffect(() => {
    if (!isAuthLoading && !user) {
      setLocation("/login");
    }
  }, [isAuthLoading, user, setLocation]);

  if (isAuthLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const messages = data?.messages ?? [];
  const interactions = data?.interactions ?? [];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/chat")}
            className="text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Data Records</h1>
            <p className="text-xs text-slate-500">All stored chatbot activity</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{messages.length}</p>
              <p className="text-sm text-slate-500">Total Messages</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
              <Activity className="w-6 h-6 text-violet-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{interactions.length}</p>
              <p className="text-sm text-slate-500">Total Interactions</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab("messages")}
              className={`flex-1 px-6 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                activeTab === "messages"
                  ? "text-primary border-b-2 border-primary bg-blue-50/50"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Chat Messages ({messages.length})
            </button>
            <button
              onClick={() => setActiveTab("interactions")}
              className={`flex-1 px-6 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                activeTab === "interactions"
                  ? "text-primary border-b-2 border-primary bg-blue-50/50"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Activity className="w-4 h-4" />
              Interactions ({interactions.length})
            </button>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          ) : activeTab === "messages" ? (
            <div className="overflow-x-auto">
              {messages.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No messages recorded yet</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">Time</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">User ID</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">Session ID</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">Role</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Content</th>
                    </tr>
                  </thead>
                  <tbody>
                    {messages.map((msg, i) => {
                      const expanded = expandedRows.has(msg.id);
                      return (
                        <motion.tr
                          key={msg.id}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.02 }}
                          className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap font-mono text-xs">
                            {formatDate(msg.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap max-w-[120px] truncate" title={msg.userId}>
                            {truncate(msg.userId, 12)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap max-w-[100px] truncate" title={msg.sessionId}>
                            {truncate(msg.sessionId, 8)}…
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                msg.role === "user"
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-blue-100 text-blue-700"
                              }`}
                            >
                              {msg.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-700 max-w-sm">
                            <button
                              onClick={() => toggleRow(msg.id)}
                              className="flex items-start gap-1 text-left w-full hover:text-slate-900"
                            >
                              <span className="flex-1">
                                {expanded ? msg.content : truncate(msg.content, 120)}
                              </span>
                              {msg.content.length > 120 && (
                                expanded
                                  ? <ChevronUp className="w-3 h-3 mt-1 shrink-0 text-slate-400" />
                                  : <ChevronDown className="w-3 h-3 mt-1 shrink-0 text-slate-400" />
                              )}
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              {interactions.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No interactions recorded yet</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">Time</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">User ID</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">Session ID</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Type</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {interactions.map((item, i) => {
                      const badge = INTERACTION_LABELS[item.interactionType] ?? {
                        label: item.interactionType,
                        color: "bg-slate-100 text-slate-600",
                      };
                      const detail = item.clarificationNeeded || item.tutorReason || "—";
                      const expanded = expandedRows.has(item.id);
                      return (
                        <motion.tr
                          key={item.id}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.02 }}
                          className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap font-mono text-xs">
                            {formatDate(item.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap max-w-[120px] truncate" title={item.userId}>
                            {truncate(item.userId, 12)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap max-w-[100px] truncate" title={item.sessionId}>
                            {truncate(item.sessionId, 8)}…
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-700 max-w-sm">
                            {detail === "—" ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <button
                                onClick={() => toggleRow(item.id)}
                                className="flex items-start gap-1 text-left w-full hover:text-slate-900"
                              >
                                <span className="flex-1">
                                  {expanded ? detail : truncate(detail, 100)}
                                </span>
                                {detail.length > 100 && (
                                  expanded
                                    ? <ChevronUp className="w-3 h-3 mt-1 shrink-0 text-slate-400" />
                                    : <ChevronDown className="w-3 h-3 mt-1 shrink-0 text-slate-400" />
                                )}
                              </button>
                            )}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
