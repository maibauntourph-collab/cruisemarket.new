import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Anchor, Ship, Trash2, Edit2, Newspaper, Loader2, FileSpreadsheet, Eye, EyeOff } from "lucide-react";
import { format, isAfter, isBefore, startOfDay } from "date-fns";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { useI18n } from "@/hooks/useI18n";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface Sailing {
  id: string;
  departureDate: string;
  returnDate: string;
  basePrice: string;
  currency: string;
  availableSlots: number;
  isSpecialOffer?: boolean;
  discountPercentage?: number;
  isVisible: boolean;
  departurePort: string;
  itinerary: {
    name: string;
    duration: number;
    region: string;
    cruiseType: string;
    tags?: string[];
    highlights?: string[];
  };
  ship: {
    name: string;
    capacity: number;
  };
  cruiseLine: {
    name: string;
    code: string;
  };
}

export default function AdminSailings() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const { translateCruiseData } = useCruiseTranslations();
  const { currentLanguage } = useI18n();
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'future' | 'past'>('all');

  const { data: sailings = [] } = useQuery<Sailing[]>({
    queryKey: ["/api/admin/sailings"],
    enabled: !!isAdmin,
  });

  // Toggle Visibility Mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: async ({ id, isVisible }: { id: string; isVisible: boolean }) => {
      const response = await apiRequest('PUT', `/api/admin/sailings/${id}`, { isVisible });
      if (!response.ok) throw new Error('Failed to update visibility');
      return { id, isVisible };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
      toast({ description: "노출 상태가 변경되었습니다." });
    },
    onError: () => {
      toast({ description: "상태 변경 실패", variant: "destructive" });
    }
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (sailingId: string) => {
      const response = await fetch(`/api/admin/sailings/${sailingId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete sailing');
      return sailingId;
    },
    onSuccess: (sailingId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
      toast({ description: "크루즈 상품이 삭제되었습니다." });
    },
    onError: () => {
      toast({ description: "삭제 실패", variant: "destructive" });
    }
  });

  // Generate newspapers mutation
  const generateNewspapers = async (sailingId: string) => {
    try {
      setGeneratingId(sailingId);
      const res = await apiRequest('POST', `/api/admin/sailings/${sailingId}/generate-newspapers`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      toast({
        description: `선상신문 ${data.newspapers?.length || 0}개 생성 완료!`
      });
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : "선상신문 생성 실패",
        variant: "destructive"
      });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleDeleteSailing = (sailingId: string) => {
    if (window.confirm("이 일정을 정말 삭제하시겠습니까?")) {
      deleteMutation.mutate(sailingId);
    }
  };

  const handleToggleVisibility = (id: string, currentStatus: boolean | undefined) => {
    // Default to true if undefined, so toggle makes it false
    const newValue = !(currentStatus !== false);
    toggleVisibilityMutation.mutate({ id, isVisible: newValue });
  };

  const filteredSailings = sailings.filter(sailing => {
    if (!sailing.departureDate) return false;
    const today = startOfDay(new Date());
    const departure = new Date(sailing.departureDate);
    if (isNaN(departure.getTime())) return false;

    if (filter === 'future') return isAfter(departure, today) || departure.getTime() === today.getTime();
    if (filter === 'past') return isBefore(departure, today);
    return true;
  });

  if (isLoading) {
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
              <Anchor className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">크루즈 상품 관리</h1>
            </div>
            <div className="ml-auto">
              <Button
                onClick={() => setLocation("/admin/cruise-import")}
                className="gap-2"
                data-testid="button-import-excel"
              >
                <FileSpreadsheet className="w-4 h-4" />
                상품등록 (엑셀파일)
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="all" value={filter} onValueChange={(v) => setFilter(v as 'all' | 'future' | 'past')} className="mb-6">
          <TabsList>
            <TabsTrigger value="all">전체 일정 ({sailings.length})</TabsTrigger>
            <TabsTrigger value="future">향후 일정</TabsTrigger>
            <TabsTrigger value="past">지난 일정</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSailings.map((sailing: Sailing) => (
            <Card key={sailing.id} data-testid={`sailing-card-${sailing.id}`} className={`hover:shadow-lg transition-shadow ${sailing.isVisible === false ? 'opacity-70 bg-gray-50' : ''}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base font-semibold">{sailing.itinerary?.name || "이름 없음"}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">{sailing.cruiseLine?.name || "크루즈 라인 미지정"}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 ml-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {sailing.isVisible !== false ? '노출중' : '숨김'}
                      </span>
                      <Switch
                        checked={sailing.isVisible !== false}
                        onCheckedChange={() => handleToggleVisibility(sailing.id, sailing.isVisible)}
                        data-testid={`switch-visibility-${sailing.id}`}
                      />
                    </div>
                    {sailing.isSpecialOffer && (
                      <Badge className="bg-red-500 text-white">특가</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Ship & Cruise Line Info */}
                <div className="flex items-center gap-2 text-sm">
                  <Ship className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">선박:</span>
                  <span className="font-medium">{sailing.ship?.name || "선박 미지정"}</span>
                </div>

                {/* Departure Port */}
                <div className="text-sm">
                  <p className="text-muted-foreground">출발항</p>
                  <p className="font-semibold">{sailing.departurePort || "-"}</p>
                </div>

                {/* Duration & Type */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">기간</p>
                    <p className="font-semibold">{sailing.itinerary?.duration || 0}박</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">지역</p>
                    <p className="font-semibold">{sailing.itinerary?.region || "-"}</p>
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-2 text-sm border-t pt-2">
                  <div>
                    <p className="text-muted-foreground">출발일</p>
                    <p className="font-semibold text-xs">
                      {sailing.departureDate ? format(new Date(sailing.departureDate), "MM/dd") : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">귀항일</p>
                    <p className="font-semibold text-xs">
                      {sailing.returnDate ? format(new Date(sailing.returnDate), "MM/dd") : "-"}
                    </p>
                  </div>
                </div>

                {/* Price & Availability */}
                <div className="grid grid-cols-2 gap-2 text-sm border-t pt-2">
                  <div>
                    <p className="text-muted-foreground">기본요금</p>
                    <p className="font-semibold">
                      {sailing.currency} {sailing.basePrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">예약 가능석</p>
                    <p className="font-semibold">{sailing.availableSlots}개</p>
                  </div>
                </div>

                {sailing.discountPercentage ? (
                  <div className="text-sm bg-amber-50 p-2 rounded">
                    <p className="text-amber-800 font-semibold">할인: {sailing.discountPercentage}%</p>
                  </div>
                ) : null}

                {/* Tags */}
                {sailing.itinerary?.tags && sailing.itinerary.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-2 border-t">
                    {sailing.itinerary.tags.slice(0, 3).map((tag: string, index: number) => {
                      const displayTag = translateCruiseData(tag) || tag;
                      return (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="text-xs"
                          data-testid={`tag-${sailing.id}-${index}`}
                        >
                          #{displayTag}
                        </Badge>
                      );
                    })}
                    {sailing.itinerary.tags.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{sailing.itinerary.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-2 pt-4 border-t">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => setLocation(`/admin/sailings/${sailing.id}/edit`)}
                      data-testid={`button-edit-${sailing.id}`}
                    >
                      <Edit2 className="w-4 h-4" />
                      수정
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => handleDeleteSailing(sailing.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-${sailing.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleteMutation.isPending ? "삭제중..." : "삭제"}
                    </Button>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => generateNewspapers(sailing.id)}
                    disabled={generatingId === sailing.id}
                    data-testid={`button-generate-newspapers-${sailing.id}`}
                  >
                    {generatingId === sailing.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        신문 생성중...
                      </>
                    ) : (
                      <>
                        <Newspaper className="w-4 h-4" />
                        AI 선상신문 생성
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredSailings.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Anchor className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">조건에 맞는 출항 일정이 없습니다.</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
