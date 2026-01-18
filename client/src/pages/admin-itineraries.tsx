import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  Map as MapIcon,
  Search,
  Filter,
  MoreHorizontal,
  Plus,
  Calendar,
  Edit2,
  Trash2
} from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

export default function AdminItineraries() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterRegion, setFilterRegion] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all"); // all, future, past
  const [editingItinerary, setEditingItinerary] = useState<any | null>(null);
  const [deletingItinerary, setDeletingItinerary] = useState<any | null>(null);

  const { data: itineraries = [] } = useQuery<any[]>({
    queryKey: ["/api/admin/itineraries"],
    enabled: !!isAdmin,
  });

  // Toggle Launch Status (isActive)
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/admin/itineraries/${id}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itineraries"] });
      toast({
        title: "상태 변경 성공",
        description: "상품 출시 상태가 변경되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "상태 변경 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // Update Itinerary Mutation
  const updateItineraryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      await apiRequest("PATCH", `/api/admin/itineraries/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itineraries"] });
      setEditingItinerary(null);
      toast({
        title: "수정 완료",
        description: "일정이 수정되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // Delete Itinerary Mutation
  const deleteItineraryMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/itineraries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itineraries"] });
      setDeletingItinerary(null);
      toast({
        title: "삭제 완료",
        description: "일정이 삭제되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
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

  // Filter Logic
  const filteredItineraries = itineraries.filter((item: any) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRegion = filterRegion === "all" || item.region === filterRegion;

    // Date Filtering Logic (Placeholder as Itinerary doesn't have dates directly yet, 
    // relying on created date or future implementation)
    // For now, allow all dates until backend supports sailing-based filtering here.
    const matchesDate = true;

    return matchesSearch && matchesRegion && matchesDate;
  });

  const regions = Array.from(new Set(itineraries.map((i: any) => i.region).filter(Boolean))) as string[];

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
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
                <MapIcon className="w-6 h-6 text-primary" />
                <h1 className="text-2xl font-bold">상품 출시 관리</h1>
              </div>
            </div>
            <Button onClick={() => setLocation("/admin/itineraries/new")}>
              <Plus className="w-4 h-4 mr-2" />
              새 여행 코스
            </Button>
          </div>

          <div className="mt-6 flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
            <Tabs defaultValue="all" className="w-full md:w-[400px]" onValueChange={setDateFilter}>
              <TabsList>
                <TabsTrigger value="all">전체 일정</TabsTrigger>
                <TabsTrigger value="future">향후 일정</TabsTrigger>
                <TabsTrigger value="past">지난 일정</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex gap-2 w-full md:w-auto">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="상품명, 설명 검색"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>

              <Select value={filterRegion} onValueChange={setFilterRegion}>
                <SelectTrigger className="w-[150px]">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4" />
                    <SelectValue placeholder="지역 선택" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">모든 지역</SelectItem>
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[400px]">상품명 / 설명</TableHead>
                  <TableHead>일정</TableHead>
                  <TableHead>지역</TableHead>
                  <TableHead>종류</TableHead>
                  <TableHead className="text-center">상태</TableHead>
                  <TableHead className="text-center">출시(노출)</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItineraries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      검색 결과가 없습니다.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItineraries.map((itinerary: any) => (
                    <TableRow key={itinerary.id} className="group hover:bg-muted/50">
                      <TableCell>
                        <div className="font-medium text-base">{itinerary.name}</div>
                        {itinerary.description && (
                          <div className="text-sm text-gray-500 line-clamp-1 mt-1">
                            {itinerary.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {itinerary.duration}일
                      </TableCell>
                      <TableCell>
                        {itinerary.region && (
                          <Badge variant="secondary">{itinerary.region}</Badge>
                        )}
                      </TableCell>
                      <TableCell>{itinerary.cruiseType}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={itinerary.isActive ? "default" : "outline"} className={itinerary.isActive ? "bg-green-600 hover:bg-green-700" : ""}>
                          {itinerary.isActive ? "활성" : "비활성"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Switch
                            checked={itinerary.isActive}
                            onCheckedChange={(checked) => toggleStatusMutation.mutate({ id: itinerary.id, isActive: checked })}
                          />
                          <span className="text-xs text-muted-foreground w-12 text-left">
                            {itinerary.isActive ? "출시됨" : "미출시"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingItinerary(itinerary)}>
                              <Edit2 className="w-4 h-4 mr-2" />
                              수정
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingItinerary(itinerary)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              삭제
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      {/* Edit Dialog */}
      <Dialog open={!!editingItinerary} onOpenChange={(open) => !open && setEditingItinerary(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>일정 수정</DialogTitle>
            <DialogDescription>
              크루즈 일정 정보를 수정합니다.
            </DialogDescription>
          </DialogHeader>
          {editingItinerary && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">일정 이름</label>
                <Input
                  value={editingItinerary.name}
                  onChange={(e) => setEditingItinerary({ ...editingItinerary, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">설명</label>
                <Input
                  value={editingItinerary.description || ""}
                  onChange={(e) => setEditingItinerary({ ...editingItinerary, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">기간 (일)</label>
                  <Input
                    type="number"
                    value={editingItinerary.duration}
                    onChange={(e) => setEditingItinerary({ ...editingItinerary, duration: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">지역</label>
                  <Input
                    value={editingItinerary.region}
                    onChange={(e) => setEditingItinerary({ ...editingItinerary, region: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItinerary(null)}>
              취소
            </Button>
            <Button onClick={() => updateItineraryMutation.mutate({ id: editingItinerary.id, data: editingItinerary })}>
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingItinerary} onOpenChange={(open) => !open && setDeletingItinerary(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>일정 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 "{deletingItinerary?.name}" 일정을 삭제하시겠습니까?
              <br />
              <span className="text-destructive font-medium">이 작업은 되돌릴 수 없으며, 관련된 모든 항구 정보도 함께 삭제됩니다.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingItinerary(null)}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteItineraryMutation.mutate(deletingItinerary.id)}
              className="bg-destructive hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
