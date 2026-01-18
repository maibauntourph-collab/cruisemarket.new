import { useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useAdmin } from '@/hooks/useAdmin';
import { Pencil, Trash2, Plus, Brain, Tag, ArrowLeft, Loader2 } from 'lucide-react';

const qaSchema = z.object({
  question: z.string().min(5, '질문은 최소 5글자 이상이어야 합니다'),
  answer: z.string().min(10, '답변은 최소 10글자 이상이어야 합니다'),
  category: z.string().min(1, '카테고리는 필수입니다'),
  priority: z.number().default(0),
  keywords: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
});

type QAFormData = z.infer<typeof qaSchema>;

interface ChatbotQA {
  id: string;
  question: string;
  answer: string;
  category: string;
  priority: number;
  keywords?: string[];
  isActive: boolean;
}

const CATEGORIES = [
  { value: 'booking', label: '예약' },
  { value: 'schedule', label: '일정' },
  { value: 'amenities', label: '편의시설' },
  { value: 'pricing', label: '가격' },
  { value: 'general', label: '일반' },
  { value: 'policies', label: '정책' },
];

export default function AdminChatbotQAPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [keywordInput, setKeywordInput] = useState('');

  const form = useForm<QAFormData>({
    resolver: zodResolver(qaSchema),
    defaultValues: {
      question: '',
      answer: '',
      category: 'general',
      priority: 0,
      keywords: [],
      isActive: true,
    }
  });

  const { data: qaList = [], isLoading } = useQuery({
    queryKey: ['/api/admin/chatbot-qa'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/admin/chatbot-qa');
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: QAFormData) => {
      const res = await apiRequest('POST', '/api/admin/chatbot-qa', data);
      return res.json();
    },
    onSuccess: () => {
      toast({ description: 'Q&A가 추가되었습니다.' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/chatbot-qa'] });
      setIsDialogOpen(false);
      form.reset();
      setKeywordInput('');
    },
    onError: (error: any) => {
      toast({ description: error?.message || 'Q&A 추가 실패', variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: QAFormData) => {
      if (!editingId) return;
      const res = await apiRequest('PATCH', `/api/admin/chatbot-qa/${editingId}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ description: 'Q&A가 수정되었습니다.' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/chatbot-qa'] });
      setIsDialogOpen(false);
      setEditingId(null);
      form.reset();
      setKeywordInput('');
    },
    onError: (error: any) => {
      toast({ description: error?.message || 'Q&A 수정 실패', variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('DELETE', `/api/admin/chatbot-qa/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ description: 'Q&A가 삭제되었습니다.' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/chatbot-qa'] });
    },
    onError: (error: any) => {
      toast({ description: error?.message || 'Q&A 삭제 실패', variant: 'destructive' });
    }
  });

  const generateSampleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/admin/chatbot-qa/generate-sample', {});
      return res.json();
    },
    onSuccess: (data) => {
      toast({ description: `${data.count}개의 크루즈 Q&A가 생성되었습니다! 🎉` });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/chatbot-qa'] });
    },
    onError: (error: any) => {
      toast({ description: error?.message || 'Q&A 생성 실패', variant: 'destructive' });
    }
  });

  const generateBest100Mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/admin/chatbot-qa/generate-best-100', {});
      return res.json();
    },
    onSuccess: (data) => {
      toast({ description: data.message || `${data.count}개의 베스트 Q&A가 추가되었습니다!`, className: 'bg-green-500' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/chatbot-qa'] });
    },
    onError: (error: any) => {
      toast({ description: error?.message || 'Q&A 생성 실패', variant: 'destructive' });
    }
  });

  const handleEdit = (qa: ChatbotQA) => {
    form.reset({
      question: qa.question,
      answer: qa.answer,
      category: qa.category,
      priority: qa.priority,
      keywords: qa.keywords || [],
    });
    setKeywordInput((qa.keywords || []).join(', '));
    setEditingId(qa.id);
    setIsDialogOpen(true);
  };

  const onSubmit = (data: QAFormData) => {
    const keywords = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
    const submitData = { ...data, keywords };

    if (editingId) {
      updateMutation.mutate(submitData);
    } else {
      createMutation.mutate(submitData);
    }
  };

  if (isAdminLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => setLocation("/admin")}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              돌아가기
            </Button>
            <div className="flex items-center gap-2">
              <Brain className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">챗봇 Q&A 관리</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>지식베이스</CardTitle>
              <CardDescription>챗봇이 학습할 자주 묻는 질문과 답변을 관리하세요</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => generateBest100Mutation.mutate()}
                disabled={generateBest100Mutation.isPending}
                data-testid="button-generate-best-100"
                className="gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {generateBest100Mutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    생성 중...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    베스트 100 생성
                  </>
                )}
              </Button>
              <Button
                onClick={() => generateSampleMutation.mutate()}
                disabled={generateSampleMutation.isPending}
                data-testid="button-generate-samples"
                variant="outline"
                className="gap-2"
              >
                {generateSampleMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    생성 중...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    샘플 생성
                  </>
                )}
              </Button>
              <Button 
                onClick={() => { 
                  setEditingId(null); 
                  form.reset({ question: '', answer: '', category: 'general', priority: 0, keywords: [], isActive: true }); 
                  setIsDialogOpen(true); 
                }} 
                data-testid="button-add-qa"
                className="gap-2"
              >
                <Plus className="w-4 h-4" />
                Q&A 추가
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">로딩 중...</p>
              </div>
            ) : qaList.length === 0 ? (
              <div className="text-center py-12">
                <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Q&A가 없습니다.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>질문</TableHead>
                      <TableHead>카테고리</TableHead>
                      <TableHead>우선순위</TableHead>
                      <TableHead>키워드</TableHead>
                      <TableHead className="text-right">작업</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {qaList.map((qa: ChatbotQA) => (
                      <TableRow key={qa.id} data-testid={`row-qa-${qa.id}`}>
                        <TableCell className="max-w-xs truncate">{qa.question}</TableCell>
                        <TableCell>
                          <span className="px-2 py-1 bg-secondary rounded text-xs font-medium">
                            {CATEGORIES.find(c => c.value === qa.category)?.label || qa.category}
                          </span>
                        </TableCell>
                        <TableCell className="font-semibold">{qa.priority}</TableCell>
                        <TableCell className="flex flex-wrap gap-1">
                          {qa.keywords?.slice(0, 2).map((kw, idx) => (
                            <span key={idx} className="text-xs bg-muted px-2 py-1 rounded flex items-center gap-1">
                              <Tag className="w-3 h-3" />
                              {kw}
                            </span>
                          ))}
                          {qa.keywords && qa.keywords.length > 2 && (
                            <span className="text-xs text-muted-foreground">+{qa.keywords.length - 2}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right flex gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(qa)}
                            data-testid={`button-edit-qa-${qa.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteMutation.mutate(qa.id)}
                            data-testid={`button-delete-qa-${qa.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

      </main>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Q&A 수정' : 'Q&A 추가'}</DialogTitle>
            <DialogDescription>
              {editingId ? '챗봇 Q&A를 수정하세요' : '지식베이스에 새로운 질문과 답변을 추가하세요'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="question"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>질문</FormLabel>
                    <FormControl>
                      <Input placeholder="사용자가 물어볼 질문을 입력하세요" {...field} data-testid="input-question" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="answer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>답변</FormLabel>
                    <FormControl>
                      <Textarea placeholder="상세한 답변을 입력하세요" {...field} className="min-h-24" data-testid="input-answer" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>카테고리</FormLabel>
                      <FormControl>
                        <select {...field} className="w-full px-3 py-2 border rounded-md bg-background" data-testid="select-category">
                          {CATEGORIES.map(cat => (
                            <option key={cat.value} value={cat.value}>{cat.label}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>우선순위 (0-10)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" max="10" {...field} data-testid="input-priority" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormItem>
                <FormLabel>키워드 (쉼표로 구분)</FormLabel>
                <FormControl>
                  <Input
                    placeholder="예: 일정, 날짜, 출발"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    data-testid="input-keywords"
                  />
                </FormControl>
              </FormItem>

              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel">
                  취소
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-qa">
                  {createMutation.isPending || updateMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {editingId ? '수정 중...' : '추가 중...'}
                    </>
                  ) : (
                    editingId ? '수정' : '추가'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
