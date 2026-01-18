import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Send, MessageCircle, Home, Plane, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCruiseTranslations } from '@/hooks/useCruiseTranslations';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  category?: string;
  question?: string;
}

interface QAItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  priority: number;
  keywords?: string[];
}

const CATEGORIES = [
  { value: 'booking', label: 'Booking (예약)', labelKo: '예약' },
  { value: 'schedule', label: 'Schedule (일정)', labelKo: '일정' },
  { value: 'amenities', label: 'Amenities (편의시설)', labelKo: '편의시설' },
  { value: 'pricing', label: 'Pricing (가격)', labelKo: '가격' },
  { value: 'general', label: 'General (일반)', labelKo: '일반' },
  { value: 'policies', label: 'Policies (정책)', labelKo: '정책' },
];

export default function ChatbotPage() {
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const { translateUI } = useCruiseTranslations();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('booking');
  const [showQA, setShowQA] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Listen for custom events from floating chatbot
  useEffect(() => {
    const handleShowQA = () => setShowQA(true);
    const handleShowChat = () => setShowQA(false);

    window.addEventListener('showChatbotQA', handleShowQA);
    window.addEventListener('showChatbot', handleShowChat);

    return () => {
      window.removeEventListener('showChatbotQA', handleShowQA);
      window.removeEventListener('showChatbot', handleShowChat);
    };
  }, []);

  const { isLoading: isLoadingHistory } = useQuery<ChatMessage[]>({
    queryKey: ['/api/chat/history'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/chat/history');
      const data: ChatMessage[] = await res.json();
      setMessages(data);
      return data;
    },
  });

  const { data: qaList = [], isLoading: isLoadingQA, error: qaError, isError: isQAError } = useQuery<QAItem[]>({
    queryKey: ['/api/chat/qa', selectedCategory],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/chat/qa?category=${selectedCategory}`);
      return res.json();
    },
    staleTime: 1000 * 60 * 10, // Cache for 10 minutes
    refetchOnWindowFocus: false,
  });

  const chatMutation = useMutation<ChatMessage, Error, string>({
    mutationFn: async (msg: string) => {
      const res = await apiRequest('POST', '/api/chat', { message: msg });
      return res.json();
    },
    onSuccess: (response: ChatMessage) => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: 'user', content: message, createdAt: new Date().toISOString() }
      ]);
      
      if (response) {
        setMessages((prev) => [...prev, response]);
      }
      
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['/api/chat/history'] });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to send message', variant: 'destructive' });
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (!message.trim()) return;
    chatMutation.mutate(message);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <Card className="h-full min-h-[700px] flex flex-col">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-primary" />
              <div>
                <CardTitle>{translateUI('24/7 Cruise Consultation Bot', '24시간 크루즈 상담봇')}</CardTitle>
                <CardDescription>{translateUI('Ask anything about your cruise journey', '크루즈 여행에 대해 무엇이든 물어보세요')}</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={showQA ? 'default' : 'outline'}
                onClick={() => setShowQA(!showQA)}
                size="sm"
                data-testid="button-toggle-qa"
              >
                {showQA ? '💬 Chat' : '📚 질문유형'}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/')}
                size="sm"
                data-testid="button-home"
                title="Go to home"
              >
                <Home className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto py-4">
          {!showQA ? (
            // Chat view
            <div className="space-y-4">
              {messages.length === 0 && !isLoadingHistory && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">{translateUI('Start a conversation about cruise destinations, bookings, and more!', '크루즈 목적지, 예약 등에 대해 대화를 시작하세요!')}</p>
                </div>
              )}

              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  data-testid={`message-${index}`}
                >
                  <div className="max-w-xs w-full">
                    {msg.role === 'assistant' && msg.category && (
                      <div className="bg-blue-900 text-white px-4 py-3 rounded-t-lg mb-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="text-xs font-medium">
                            {CATEGORIES.find(c => c.value === msg.category)?.labelKo || msg.category}
                          </span>
                          {msg.category === 'schedule' && (
                            <button
                              onClick={() => navigate('/bookings')}
                              className="flex-shrink-0 p-1 hover:bg-blue-800 rounded transition-colors"
                              title="예약으로 이동"
                              data-testid={`button-schedule-booking-${index}`}
                            >
                              <Calendar className="w-4 h-4 text-white" />
                            </button>
                          )}
                        </div>
                        {msg.question && (
                          <p className="text-sm font-semibold leading-tight">{msg.question}</p>
                        )}
                      </div>
                    )}
                    <div
                      className={`px-4 py-2 rounded-lg ${
                        msg.role === 'user'
                          ? 'bg-primary text-white rounded-br-none'
                          : msg.category ? 'bg-muted text-foreground rounded-bl-none rounded-t-none' : 'bg-muted text-foreground rounded-bl-none'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex-1">
                          <p className="text-sm">{msg.content}</p>
                          <span className="text-xs opacity-70">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex justify-start">
                  <div className="bg-muted px-4 py-2 rounded-lg rounded-bl-none">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          ) : (
            // Q&A view with tabs
            <div className="space-y-4">
              <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
                <TabsList className="grid w-full grid-cols-6 gap-1" data-testid="tabs-categories">
                  {CATEGORIES.map((cat) => (
                    <TabsTrigger
                      key={cat.value}
                      value={cat.value}
                      className="text-xs sm:text-sm"
                      data-testid={`tab-${cat.value}`}
                    >
                      {cat.labelKo}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {CATEGORIES.map((cat) => (
                  <TabsContent key={cat.value} value={cat.value} className="space-y-4 mt-4">
                    {isLoadingQA && (
                      <div className="text-center py-8">
                        <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}

                    {isQAError && !isLoadingQA && (
                      <div className="text-center py-8 text-destructive bg-destructive/10 rounded-lg p-4">
                        <p className="font-medium">{translateUI('Failed to load Q&A', 'Q&A 로드 실패')}</p>
                        <p className="text-sm">{qaError?.message || translateUI('Unable to load Q&A data. Please try again.', 'Q&A 데이터를 불러올 수 없습니다. 다시 시도해주세요.')}</p>
                      </div>
                    )}

                    {!isLoadingQA && !isQAError && qaList.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground bg-muted rounded-lg p-4">
                        <p>{translateUI('No Q&A available for this category', '이 카테고리에 이용 가능한 Q&A가 없습니다')}</p>
                      </div>
                    )}

                    {!isLoadingQA && qaList.map((qa) => (
                      <Card
                        key={qa.id}
                        className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                          selectedCategory === 'booking'
                            ? 'hover:bg-primary/5 hover:border-primary'
                            : ''
                        }`}
                        onClick={(e) => {
                          if (selectedCategory === 'booking' && (e.target as HTMLElement).tagName !== 'BUTTON') {
                            navigate('/cruise-search');
                          }
                        }}
                        data-testid={`qa-item-${qa.id}`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b">
                            <span className="text-xs font-medium px-2 py-1 bg-primary/10 text-primary rounded">
                              {CATEGORIES.find(c => c.value === selectedCategory)?.labelKo || selectedCategory}
                            </span>
                            {selectedCategory === 'booking' && (
                              <button
                                onClick={() => navigate('/bookings')}
                                className="flex-shrink-0 p-1 hover:bg-primary/20 rounded transition-colors"
                                title="일정으로 이동"
                                data-testid={`button-schedule-icon-${qa.id}`}
                              >
                                <Plane className="w-4 h-4 text-primary" />
                              </button>
                            )}
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-semibold text-sm leading-tight flex-1 pt-2">{qa.question}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">{qa.answer}</p>
                          {qa.keywords && qa.keywords.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-2">
                              {qa.keywords.map((kw, idx) => (
                                <span
                                  key={idx}
                                  className="inline-block bg-secondary text-secondary-foreground text-xs px-2 py-1 rounded cursor-pointer hover:bg-secondary/80 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // Add answer to messages with category
                                    setMessages(prev => [...prev, { 
                                      id: Date.now().toString(), 
                                      role: 'assistant', 
                                      content: qa.answer, 
                                      createdAt: new Date().toISOString(),
                                      category: selectedCategory,
                                      question: qa.question
                                    }]);
                                    setShowQA(false);
                                  }}
                                  data-testid={`badge-keyword-${qa.id}-${idx}`}
                                >
                                  {kw}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          )}
        </CardContent>

        <div className="border-t p-4">
          <div className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={translateUI('Ask about cruises...', '크루즈에 대해 물어보세요...')}
              disabled={chatMutation.isPending}
              data-testid="input-chat-message"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || chatMutation.isPending}
              data-testid="button-send-message"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
