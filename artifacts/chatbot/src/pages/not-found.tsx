import { Link } from "wouter";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
      <div className="text-center max-w-md">
        <h1 className="text-8xl font-bold text-slate-200 font-display mb-4">404</h1>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Page Not Found</h2>
        <p className="text-slate-500 mb-8">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link href="/chat" className="inline-block">
          <Button size="lg">
            <Home className="w-4 h-4 mr-2" />
            Back to Chat
          </Button>
        </Link>
      </div>
    </div>
  );
}
