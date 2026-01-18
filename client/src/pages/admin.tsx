import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Ship,
  MapPin,
  Calendar,
  BarChart3,
  Users,
  Settings,
  Plus,
  ArrowRight,
  Upload,
  MessageSquare,
  BookOpen,
  Map as MapIcon
} from "lucide-react";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const queryClient = useQueryClient();

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/logout");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/status"] });
      toast({
        title: "로그아웃 성공",
        description: "성공적으로 로그아웃되었습니다.",
      });
      setLocation("/admin/login");
    },
    onError: () => {
      toast({
        title: "로그아웃 실패",
        description: "로그아웃 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // Redirect to admin login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAdmin) {
      toast({
        title: "로그인 필요",
        description: "어드민 페이지에 접근하려면 로그인이 필요합니다.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/admin/login");
      }, 500);
      return;
    }
  }, [isAdmin, isLoading, toast, setLocation]);

  // Fetch dashboard stats
  const { data: stats } = useQuery<{
    bookingsCount: number;
    sailingsCount: number;
    destinationsCount: number;
    itinerariesCount: number;
    revenue: string;
    cruiseLinesCount: number;
  }>({
    queryKey: ["/api/admin/dashboard-stats"],
    enabled: !!isAdmin,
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

  if (!isAdmin) {
    return null;
  }

  const adminSections = [
    {
      id: "cruise-import",
      title: "크루즈 자동 등록",
      description: "PDF/PPTX 파일에서 자동 추출",
      icon: Upload,
      color: "bg-indigo-500",
      route: "/admin/cruise-import",
      stats: "AI 기반"
    },
    {
      id: "cruise",
      title: "크루즈라인 관리",
      description: "크루즈 라인 및 선박 통합 관리",
      icon: Ship,
      color: "bg-blue-500",
      route: "/admin/cruise-lines",
      stats: `${stats?.cruiseLinesCount || 0}개 라인`
    },
    {
      id: "destinations",
      title: "목적지 관리",
      description: "크루즈 목적지 및 항구 관리",
      icon: MapPin,
      color: "bg-green-500",
      route: "/admin/destinations",
      stats: `${stats?.destinationsCount || 0}개 도시`
    },
    {
      id: "itineraries",
      title: "상품 출시 관리",
      description: "크루즈 여행 코스 및 이동경로 관리",
      icon: MapIcon,
      color: "bg-purple-500",
      route: "/admin/itineraries",
      stats: `${stats?.itinerariesCount || 0}개 코스`
    },
    {
      id: "itinerary-ports",
      title: "상세일정관리",
      description: "일차별 상세일정, 타임테이블, 이미지 관리",
      icon: MapPin,
      color: "bg-indigo-500",
      route: "/admin/itinerary-ports",
      stats: "타임테이블"
    },
    {
      id: "sailings",
      title: "크루즈 상품 관리",
      description: "크루즈 상품 및 출항 날짜, 가격 관리",
      icon: BarChart3,
      color: "bg-orange-500",
      route: "/admin/sailings",
      stats: `${stats?.sailingsCount || 0}개 상품`
    },
    {
      id: "bookings",
      title: "예약 관리",
      description: "고객 예약 현황 및 관리",
      icon: Users,
      color: "bg-red-500",
      route: "/admin/bookings",
      stats: `${stats?.bookingsCount || 0}개 예약`
    },
    {
      id: "chatbot-qa",
      title: "챗봇 지식베이스",
      description: "크루즈 Q&A 등록 및 관리",
      icon: MessageSquare,
      color: "bg-pink-500",
      route: "/admin/chatbot-qa",
      stats: "AI 관리"
    },
    {
      id: "bloggers",
      title: "파워 블로거 관리",
      description: "크루즈 블로거 및 기사 관리",
      icon: BookOpen,
      color: "bg-cyan-500",
      route: "/admin/bloggers",
      stats: "12명 활동"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  크루즈마켓 어드민
                </h1>
                <p className="text-sm text-gray-500">
                  크루즈 관리 시스템
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Badge variant="outline" className="text-green-600 border-green-600">
                <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                시스템 정상
              </Badge>
              <Button
                variant="outline"
                onClick={() => setLocation("/")}
                data-testid="button-back-to-site"
              >
                사이트로 돌아가기
              </Button>
              <Button
                variant="destructive"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                data-testid="button-admin-logout"
              >
                {logoutMutation.isPending ? "로그아웃 중..." : "로그아웃"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            관리 대시보드
          </h2>
          <p className="text-gray-600">
            크루즈 상품과 예약을 효율적으로 관리하세요
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">총 예약</p>
                  <p className="text-2xl font-bold">{stats?.bookingsCount || 0}</p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">활성 크루즈</p>
                  <p className="text-2xl font-bold">{stats?.sailingsCount || 0}</p>
                </div>
                <Ship className="w-8 h-8 text-teal-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">목적지</p>
                  <p className="text-2xl font-bold">{stats?.destinationsCount || 0}</p>
                </div>
                <MapPin className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">수익 (이번 달)</p>
                  <p className="text-2xl font-bold">₩{stats?.revenue || "0"}</p>
                </div>
                <BarChart3 className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Management Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminSections.map((section) => {
            const IconComponent = section.icon;
            return (
              <Card
                key={section.id}
                className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary"
                onClick={() => setLocation(section.route)}
                data-testid={`admin-section-${section.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-lg ${section.color} bg-opacity-10`}>
                      <IconComponent className={`w-6 h-6 ${section.color.replace('bg-', 'text-')}`} />
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                  <CardTitle className="text-lg">{section.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-3">
                    {section.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs">
                      {section.stats}
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-primary hover:text-primary/80"
                      data-testid={`button-manage-${section.id}`}
                    >
                      관리
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="mt-12">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            빠른 작업
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              className="h-20 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
              onClick={() => setLocation("/admin/cruise-lines")}
              data-testid="button-quick-add-cruise-line"
            >
              <Plus className="w-5 h-5 mr-2" />
              새 크루즈 라인
            </Button>

            <Button
              className="h-20 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700"
              onClick={() => setLocation("/admin/cruise-lines")}
              data-testid="button-quick-add-ship"
            >
              <Plus className="w-5 h-5 mr-2" />
              새 선박 등록
            </Button>

            <Button
              className="h-20 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
              onClick={() => setLocation("/admin/sailings")}
              data-testid="button-quick-add-sailing"
            >
              <Plus className="w-5 h-5 mr-2" />
              새 크루즈 상품
            </Button>

            <Button
              variant="outline"
              className="h-20"
              onClick={() => setLocation("/admin/settings")}
              data-testid="button-settings"
            >
              <Settings className="w-5 h-5 mr-2" />
              시스템 설정
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}