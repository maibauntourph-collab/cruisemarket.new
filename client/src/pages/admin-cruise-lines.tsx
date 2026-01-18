import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Ship,
  Save,
  X,
  Upload,
  Loader2,
  Anchor
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { CruiseLine } from "@shared/schema";

interface CruiseLineFormData {
  name: string;
  code: string;
  logo: string;
  description: string;
}

interface Ship {
  id: string;
  name: string;
  cruiseLineId: string;
  capacity?: number;
  yearBuilt?: number;
  description?: string;
  images?: string[];
}

export default function AdminCruiseLines() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCruiseLine, setEditingCruiseLine] = useState<CruiseLine | null>(null);
  const [formData, setFormData] = useState<CruiseLineFormData>({
    name: "",
    code: "",
    logo: "",
    description: ""
  });

  // Ship State
  const [viewingShipImages, setViewingShipImages] = useState<Ship | null>(null);
  const [isShipDialogOpen, setIsShipDialogOpen] = useState(false);
  const [editingShip, setEditingShip] = useState<Ship | null>(null);
  const [expandedShipId, setExpandedShipId] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [shipFormData, setShipFormData] = useState({
    name: "",
    cruiseLineId: "",
    capacity: "",
    yearBuilt: "",
    description: ""
  });

  // Fetch cruise lines
  const { data: cruiseLines = [], isLoading: loadingCruiseLines } = useQuery<CruiseLine[]>({
    queryKey: ["/api/admin/cruise-lines"],
    enabled: !!isAdmin,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: CruiseLineFormData) => {
      await apiRequest("POST", "/api/admin/cruise-lines", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cruise-lines"] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "성공",
        description: "크루즈 라인이 생성되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "크루즈 라인 생성에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CruiseLineFormData }) => {
      await apiRequest("PUT", `/api/admin/cruise-lines/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cruise-lines"] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "성공",
        description: "크루즈 라인이 업데이트되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "크루즈 라인 업데이트에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/cruise-lines/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cruise-lines"] });
      toast({
        title: "성공",
        description: "크루즈 라인이 삭제되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "크루즈 라인 삭제에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Ship Query
  const { data: ships = [] } = useQuery<Ship[]>({
    queryKey: ["/api/admin/ships"],
    enabled: !!isAdmin,
  });

  // Create Ship Mutation
  const createShipMutation = useMutation({
    mutationFn: async (data: any) => {
      // Ensure numeric fields are numbers
      const payload = {
        ...data,
        capacity: data.capacity ? parseInt(data.capacity) : undefined,
        yearBuilt: data.yearBuilt ? parseInt(data.yearBuilt) : undefined,
      };
      await apiRequest("POST", "/api/admin/ships", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ships"] });
      setIsShipDialogOpen(false);
      resetShipForm();
      toast({ description: "선박이 생성되었습니다." });
    },
    onError: () => {
      toast({ description: "선박 생성 실패", variant: "destructive" });
    }
  });

  // Update Ship Mutation
  const updateShipMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const payload = {
        ...data,
        capacity: data.capacity ? parseInt(data.capacity) : undefined,
        yearBuilt: data.yearBuilt ? parseInt(data.yearBuilt) : undefined,
      };
      await apiRequest("PUT", `/api/admin/ships/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ships"] });
      setIsShipDialogOpen(false);
      resetShipForm();
      toast({ description: "선박이 업데이트되었습니다." });
    },
    onError: () => {
      toast({ description: "선박 업데이트 실패", variant: "destructive" });
    }
  });

  // Delete Ship Mutation
  const deleteShipMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/ships/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ships"] });
      toast({ description: "선박이 삭제되었습니다." });
    },
    onError: () => {
      toast({ description: "선박 삭제 실패", variant: "destructive" });
    }
  });

  // Ship Image Upload Mutation
  const uploadImageMutation = useMutation({
    mutationFn: async ({ shipId, file }: { shipId: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`/api/admin/ships/${shipId}/upload-image`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Upload failed');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ships"] });
      toast({ description: "사진이 업로드되었습니다." });
      setUploading(null);
    },
    onError: () => {
      toast({
        description: "사진 업로드에 실패했습니다.",
        variant: "destructive"
      });
      setUploading(null);
    }
  });

  // Ship Image Delete Mutation
  const deleteImageMutation = useMutation({
    mutationFn: async ({ shipId, imageUrl }: { shipId: string; imageUrl: string }) => {
      const response = await fetch(`/api/admin/ships/${shipId}/delete-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl }),
      });
      if (!response.ok) throw new Error('Delete failed');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ships"] });
      toast({ description: "사진이 삭제되었습니다." });
    },
    onError: () => {
      toast({
        description: "사진 삭제에 실패했습니다.",
        variant: "destructive"
      });
    }
  });

  const handleImageUpload = async (shipId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(shipId);
    uploadImageMutation.mutate({ shipId, file });
  };

  const resetForm = () => {
    setFormData({
      name: "",
      code: "",
      logo: "",
      description: ""
    });
    setEditingCruiseLine(null);
  };

  const resetShipForm = () => {
    setShipFormData({
      name: "",
      cruiseLineId: "",
      capacity: "",
      yearBuilt: "",
      description: ""
    });
    setEditingShip(null);
  };

  const handleEdit = (cruiseLine: CruiseLine) => {
    setEditingCruiseLine(cruiseLine);
    setFormData({
      name: cruiseLine.name,
      code: cruiseLine.code,
      logo: cruiseLine.logo || "",
      description: cruiseLine.description || ""
    });
    setIsDialogOpen(true);
  };

  const handleEditShip = (ship: Ship) => {
    setEditingShip(ship);
    setShipFormData({
      name: ship.name,
      cruiseLineId: ship.cruiseLineId || "",
      capacity: ship.capacity?.toString() || "",
      yearBuilt: ship.yearBuilt?.toString() || "",
      description: ship.description || ""
    });
    setIsShipDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingCruiseLine) {
      updateMutation.mutate({ id: editingCruiseLine.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleShipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingShip) {
      updateShipMutation.mutate({ id: editingShip.id, data: shipFormData });
    } else {
      createShipMutation.mutate(shipFormData);
    }
  };

  const getCruiseLineName = (id: string) => {
    const lines = cruiseLines as CruiseLine[];
    const line = lines?.find((l) => l.id === id);
    return line ? line.name : "미지정";
  };

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
    </div>;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/admin")}
                data-testid="button-back-to-admin"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                어드민 대시보드
              </Button>
              <div className="flex items-center gap-3">
                <Ship className="w-6 h-6 text-primary" />
                <h1 className="text-2xl font-bold text-gray-900">
                  크루즈 라인 관리
                </h1>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setLocation("/admin/cruise-line-import")}
                data-testid="button-import-excel"
              >
                <Upload className="w-4 h-4 mr-2" />
                엑셀 임포트
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm} data-testid="button-add-cruise-line">
                    <Plus className="w-4 h-4 mr-2" />
                    새 크루즈 라인
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>
                      {editingCruiseLine ? "크루즈 라인 수정" : "새 크루즈 라인 추가"}
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="name">라인명</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="예: Royal Caribbean"
                        required
                        data-testid="input-cruise-line-name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="code">코드</Label>
                      <Input
                        id="code"
                        value={formData.code}
                        onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                        placeholder="예: RC"
                        required
                        data-testid="input-cruise-line-code"
                      />
                    </div>

                    <div>
                      <Label htmlFor="logo">로고 URL</Label>
                      <Input
                        id="logo"
                        value={formData.logo}
                        onChange={(e) => setFormData(prev => ({ ...prev, logo: e.target.value }))}
                        placeholder="https://example.com/logo.png"
                        data-testid="input-cruise-line-logo"
                      />
                    </div>

                    <div>
                      <Label htmlFor="description">설명</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="크루즈 라인에 대한 설명"
                        rows={3}
                        data-testid="input-cruise-line-description"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        type="submit"
                        className="flex-1"
                        disabled={createMutation.isPending || updateMutation.isPending}
                        data-testid="button-save-cruise-line"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {editingCruiseLine ? "업데이트" : "생성"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        data-testid="button-cancel-cruise-line"
                      >
                        <X className="w-4 h-4 mr-2" />
                        취소
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="cruise-lines" className="space-y-6">
          <TabsList>
            <TabsTrigger value="cruise-lines" className="gap-2">
              <Ship className="w-4 h-4" />
              크루즈 라인
            </TabsTrigger>
            <TabsTrigger value="ships" className="gap-2">
              <Anchor className="w-4 h-4" />
              선박 관리
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cruise-lines">
            {loadingCruiseLines ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                <p className="mt-4 text-muted-foreground">로딩 중...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.isArray(cruiseLines) && cruiseLines.map((cruiseLine: CruiseLine) => (
                  <Card key={cruiseLine.id} data-testid={`cruise-line-card-${cruiseLine.id}`}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        {cruiseLine.logo && (
                          <img
                            src={cruiseLine.logo}
                            alt={cruiseLine.name}
                            className="w-8 h-8 object-contain"
                          />
                        )}
                        <div>
                          <div className="text-lg">{cruiseLine.name}</div>
                          <div className="text-sm text-muted-foreground font-normal">
                            코드: {cruiseLine.code}
                          </div>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {cruiseLine.description && (
                        <p className="text-sm text-gray-600 mb-4">
                          {cruiseLine.description}
                        </p>
                      )}

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(cruiseLine)}
                          data-testid={`button-edit-cruise-line-${cruiseLine.id}`}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          수정
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            if (confirm(`${cruiseLine.name}을(를) 삭제하시겠습니까?`)) {
                              deleteMutation.mutate(cruiseLine.id);
                            }
                          }}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-cruise-line-${cruiseLine.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          삭제
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {Array.isArray(cruiseLines) && cruiseLines.length === 0 && (
              <div className="text-center py-12">
                <Ship className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  등록된 크루즈 라인이 없습니다
                </h3>
                <p className="text-gray-600 mb-4">
                  새로운 크루즈 라인을 추가해보세요
                </p>
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  첫 번째 크루즈 라인 추가
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="ships">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">선박 목록</h2>
              <Dialog open={isShipDialogOpen} onOpenChange={setIsShipDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetShipForm}>
                    <Plus className="w-4 h-4 mr-2" />
                    새 선박 추가
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingShip ? "선박 수정" : "새 선박 추가"}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleShipSubmit} className="space-y-4">
                    <div>
                      <Label>선박명</Label>
                      <Input
                        value={shipFormData.name}
                        onChange={(e) => setShipFormData(prev => ({ ...prev, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label>크루즈 라인</Label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={shipFormData.cruiseLineId}
                        onChange={(e) => setShipFormData(prev => ({ ...prev, cruiseLineId: e.target.value }))}
                        required
                      >
                        <option value="">선택하세요</option>
                        {cruiseLines.map((line: CruiseLine) => (
                          <option key={line.id} value={line.id}>{line.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>수용 인원</Label>
                        <Input
                          type="number"
                          value={shipFormData.capacity}
                          onChange={(e) => setShipFormData(prev => ({ ...prev, capacity: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label>건조년도</Label>
                        <Input
                          type="number"
                          value={shipFormData.yearBuilt}
                          onChange={(e) => setShipFormData(prev => ({ ...prev, yearBuilt: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>설명</Label>
                      <Textarea
                        value={shipFormData.description}
                        onChange={(e) => setShipFormData(prev => ({ ...prev, description: e.target.value }))}
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsShipDialogOpen(false)}>취소</Button>
                      <Button type="submit">{editingShip ? "수정" : "생성"}</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-700 bg-gray-100 border-b">
                  <tr>
                    <th className="px-4 py-3 font-medium">선박명</th>
                    <th className="px-4 py-3 font-medium">크루즈 라인</th>
                    <th className="px-4 py-3 font-medium">수용 인원</th>
                    <th className="px-4 py-3 font-medium">건조년도</th>
                    <th className="px-4 py-3 font-medium text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ships.map((ship: Ship) => (
                    <tr key={ship.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">
                        <div className="flex items-center gap-2">
                          <Ship className="w-4 h-4 text-gray-400" />
                          {ship.name}
                        </div>
                      </td>
                      <td className="px-4 py-3">{getCruiseLineName(ship.cruiseLineId)}</td>
                      <td className="px-4 py-3">{ship.capacity?.toLocaleString() || "-"}명</td>
                      <td className="px-4 py-3">{ship.yearBuilt || "-"}년</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => handleEditShip(ship)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => {
                              if (confirm("정말 삭제하시겠습니까?")) deleteShipMutation.mutate(ship.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {ships.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        등록된 선박이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}