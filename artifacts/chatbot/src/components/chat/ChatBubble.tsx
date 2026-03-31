import React, { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, HelpCircle, Languages, GraduationCap, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionModal } from "./ActionModal";
import { useToast } from "@/hooks/use-toast";
import { 
  useRecordUnderstand, 
  useRecordDontUnderstand, 
  useTranslateToEnglish, 
  useRequestTutor 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sessionId: string;
  createdAt: string;
}

export function ChatBubble({ message }: { message: ChatMessage }) {
  const isAssistant = message.role === "assistant";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [dontUnderstandOpen, setDontUnderstandOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);

  // Mutations
  const understandMut = useRecordUnderstand();
  const dontUnderstandMut = useRecordDontUnderstand();
  const translateMut = useTranslateToEnglish();
  const tutorMut = useRequestTutor();

  const appendAiMessage = (newMsg: ChatMessage) => {
    queryClient.setQueryData(['/api/chat/history'], (old: any) => ({
      ...old,
      messages: [...(old?.messages || []), newMsg]
    }));
  };

  const handleUnderstand = async () => {
    try {
      await understandMut.mutateAsync({ data: { messageId: message.id, sessionId: message.sessionId } });
      toast({
        title: "Recorded",
        description: "Great! Let's continue.",
        duration: 3000,
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "Failed to record." });
    }
  };

  const handleDontUnderstand = async (clarificationNeeded: string) => {
    try {
      const res = await dontUnderstandMut.mutateAsync({ 
        data: { messageId: message.id, sessionId: message.sessionId, clarificationNeeded } 
      });
      setDontUnderstandOpen(false);
      appendAiMessage(res.message);
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "Failed to request clarification." });
    }
  };

  const handleTranslate = async () => {
    try {
      const res = await translateMut.mutateAsync({ data: { messageId: message.id, sessionId: message.sessionId } });
      appendAiMessage(res.message);
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "Translation failed." });
    }
  };

  const handleTutor = async (reason: string) => {
    try {
      await tutorMut.mutateAsync({ data: { messageId: message.id, sessionId: message.sessionId, reason } });
      setTutorOpen(false);
      toast({
        title: "Request Submitted",
        description: "Your tutor request has been recorded.",
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Error", description: "Failed to request tutor." });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex w-full ${isAssistant ? "justify-start" : "justify-end"} mb-6`}
    >
      <div className={`flex flex-col gap-2 max-w-[85%] ${isAssistant ? "items-start" : "items-end"}`}>
        
        {/* The Chat Bubble */}
        <div className="flex items-end gap-3">
          {isAssistant && (
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center border border-indigo-200 shadow-sm">
              <Bot className="w-5 h-5 text-indigo-600" />
            </div>
          )}
          
          <div className={`
            px-6 py-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed
            ${isAssistant 
              ? "bg-white border border-slate-100 text-slate-800 rounded-bl-sm prose prose-sm max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-strong:text-slate-900 prose-code:bg-slate-100 prose-code:px-1 prose-code:rounded prose-code:text-xs" 
              : "bg-primary text-white shadow-primary/20 rounded-br-sm"
            }
          `}>
            {isAssistant
              ? <div dangerouslySetInnerHTML={{ __html: message.content }} />
              : message.content
            }
          </div>

          {!isAssistant && (
             <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border border-blue-200 shadow-sm">
             <User className="w-5 h-5 text-blue-600" />
           </div>
          )}
        </div>

        {/* The Action Buttons (Only for Assistant) */}
        {isAssistant && (
          <div className="flex flex-wrap gap-2 mt-1 ml-11">
            <Button 
              variant="success" 
              size="sm" 
              onClick={handleUnderstand}
              disabled={understandMut.isPending}
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              I Understand
            </Button>
            
            <Button 
              variant="warning" 
              size="sm" 
              onClick={() => setDontUnderstandOpen(true)}
            >
              <HelpCircle className="w-4 h-4 mr-1.5" />
              I Don't Understand
            </Button>
            
            <Button 
              variant="info" 
              size="sm" 
              onClick={handleTranslate}
              disabled={translateMut.isPending}
            >
              <Languages className="w-4 h-4 mr-1.5" />
              Translate
            </Button>
            
            <Button 
              variant="purple" 
              size="sm" 
              onClick={() => setTutorOpen(true)}
            >
              <GraduationCap className="w-4 h-4 mr-1.5" />
              Ask for Tutor
            </Button>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <ActionModal
        isOpen={dontUnderstandOpen}
        onClose={() => setDontUnderstandOpen(false)}
        title="What didn't you understand?"
        description="Please let me know which part was confusing so I can explain it better."
        placeholder="I didn't understand the part about..."
        onSubmit={handleDontUnderstand}
        isPending={dontUnderstandMut.isPending}
      />

      <ActionModal
        isOpen={tutorOpen}
        onClose={() => setTutorOpen(false)}
        title="Request a Tutor"
        description="We'll connect you with a human tutor. Why do you need help?"
        placeholder="I'm struggling with the overall concept because..."
        onSubmit={handleTutor}
        isPending={tutorMut.isPending}
      />
    </motion.div>
  );
}
