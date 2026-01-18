import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { MessageCircle, X, ArrowLeft, HelpCircle } from 'lucide-react';

export default function FloatingChatbot() {
  const [location, navigate] = useLocation();
  const [isVisible, setIsVisible] = useState(true);

  const handleNavigate = (path: string) => {
    setIsVisible(true);
    if (path.includes('type=qa')) {
      // Dispatch event to show QA
      window.dispatchEvent(new CustomEvent('showChatbotQA'));
      navigate('/chatbot');
    } else {
      // Dispatch event to show chat
      window.dispatchEvent(new CustomEvent('showChatbot'));
      navigate('/chatbot');
    }
  };

  return (
    <>
      {/* Floating Chatbot Button - Fixed on right side */}
      {isVisible && (
        <div 
          className="fixed right-2 sm:right-4 md:right-6 bottom-24 sm:bottom-auto sm:top-1/2 transform sm:-translate-y-1/2 z-50 animate-in fade-in slide-in-from-right duration-300"
          data-testid="floating-chatbot-container"
        >
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
            {/* Back Button */}
            <Button
              onClick={() => window.history.back()}
              className="rounded-full h-10 w-10 sm:h-12 sm:w-12 p-0 shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 bg-slate-500 hover:bg-slate-600 text-white flex-shrink-0"
              data-testid="button-floating-back"
              title="Go back"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>

            {/* Question Type Button */}
            <Button
              onClick={() => handleNavigate('/chatbot?type=qa')}
              className="rounded-full h-10 w-10 sm:h-12 sm:w-12 p-0 shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 bg-orange-500 hover:bg-orange-600 text-white flex-shrink-0"
              data-testid="button-floating-qa"
              title="Question types"
            >
              <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>

            {/* Main Chat Button */}
            <Button
              onClick={() => handleNavigate('/chatbot')}
              className="rounded-full h-12 w-12 sm:h-14 sm:w-14 p-0 shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 flex-shrink-0"
              data-testid="button-floating-chatbot"
              title="Open chatbot"
            >
              <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
            </Button>

            {/* Tooltip - Hidden on Mobile */}
            <div className="hidden sm:block absolute right-32 top-1/2 transform -translate-y-1/2 bg-foreground text-background px-3 py-1 rounded-md text-xs whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
              24/7 크루즈 상담
            </div>
          </div>
        </div>
      )}

      {/* Show buttons when hidden */}
      {!isVisible && (
        <div className="fixed right-2 sm:right-4 md:right-6 bottom-24 sm:bottom-auto sm:top-1/2 transform sm:-translate-y-1/2 z-50 flex flex-col sm:flex-row items-center gap-2 sm:gap-3 animate-in fade-in slide-in-from-right duration-300">
          <Button
            onClick={() => window.history.back()}
            className="rounded-full h-10 w-10 sm:h-12 sm:w-12 p-0 shadow-lg hover:shadow-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center flex-shrink-0"
            data-testid="button-floating-back-hidden"
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>

          <Button
            onClick={() => handleNavigate('/chatbot?type=qa')}
            className="rounded-full h-10 w-10 sm:h-12 sm:w-12 p-0 shadow-lg hover:shadow-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center flex-shrink-0"
            data-testid="button-floating-qa-hidden"
            title="Question types"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>
          
          <Button
            onClick={() => setIsVisible(true)}
            className="w-12 h-12 sm:w-12 sm:h-12 rounded-full bg-gradient-to-r from-primary to-secondary shadow-lg hover:shadow-xl flex items-center justify-center animate-pulse hover:animate-none transition-all duration-300 flex-shrink-0"
            data-testid="button-show-chatbot"
            title="Open chatbot"
          >
            <MessageCircle className="w-5 h-5 sm:w-5 sm:h-5 text-white" />
          </Button>
        </div>
      )}
    </>
  );
}
