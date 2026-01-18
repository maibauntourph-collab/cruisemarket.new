import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Calendar, Plus, Edit2, Trash2, Upload, Download, FileSpreadsheet, MapPin, Clock, Ship, Image as ImageIcon, X, Search, Copy, ClipboardPaste } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface ItineraryPort {
  id: string;
  itineraryId: string;
  destinationId: string;
  dayNumber: number;
  arrivalTime: string | null;
  departureTime: string | null;
  isSeaDay: boolean;
  activities: string[];
  description: string | null;
  touristInfo: string | null;
  userPhotos: string[];
  destination: {
    id: string;
    name: string;
    country: string;
    description?: string;
    images?: string[];
  };
  itinerary?: {
    id: string;
    name: string;
  };
}

interface Itinerary {
  id: string;
  name: string;
  duration: number;
}

interface Destination {
  id: string;
  name: string;
  country: string;
}

export default function AdminItineraryPorts() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const [selectedItinerary, setSelectedItinerary] = useState<string>("all");
  const [editingPort, setEditingPort] = useState<ItineraryPort | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [copiedPort, setCopiedPort] = useState<ItineraryPort | null>(null);
  const [copiedPorts, setCopiedPorts] = useState<ItineraryPort[]>([]);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [bulkEditData, setBulkEditData] = useState<Array<{
    id?: string;
    itineraryId: string;
    destinationId: string;
    dayNumber: number;
    arrivalTime: string;
    departureTime: string;
    isSeaDay: boolean;
    activities: string[];
  }>>([]);
  const [formData, setFormData] = useState({
    itineraryId: "",
    destinationId: "",
    dayNumber: 1,
    arrivalTime: "",
    departureTime: "",
    isSeaDay: false,
    activities: [""],
    description: "",
    touristInfo: "",
    userPhotos: ["", "", ""],
  });

  const { data: ports = [] } = useQuery<ItineraryPort[]>({
    queryKey: ["/api/admin/itinerary-ports"],
    enabled: !!isAdmin,
  });

  const { data: itineraries = [] } = useQuery<Itinerary[]>({
    queryKey: ["/api/admin/itineraries"],
    enabled: !!isAdmin,
  });

  const { data: destinations = [] } = useQuery<Destination[]>({
    queryKey: ["/api/admin/destinations"],
    enabled: !!isAdmin,
  });

  const filteredPorts = useMemo(() => {
    let result = ports;

    // 여행 코스 필터
    if (selectedItinerary !== "all") {
      result = result.filter(p => p.itineraryId === selectedItinerary);
    }

    // 검색어 필터
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(p =>
        p.destination.name.toLowerCase().includes(term) ||
        p.destination.country.toLowerCase().includes(term) ||
        p.itinerary?.name.toLowerCase().includes(term) ||
        p.activities?.some(a => a.toLowerCase().includes(term))
      );
    }

    return result;
  }, [ports, selectedItinerary, searchTerm]);

  const groupedByDay = useMemo(() => {
    const groups: { [key: number]: ItineraryPort[] } = {};
    filteredPorts.forEach(port => {
      if (!groups[port.dayNumber]) {
        groups[port.dayNumber] = [];
      }
      groups[port.dayNumber].push(port);
    });
    return groups;
  }, [filteredPorts]);

  // 상품(여행 코스)별 그룹핑
  const groupedByItinerary = useMemo(() => {
    const groups: { [key: string]: { itinerary: Itinerary; ports: { [day: number]: ItineraryPort[] } } } = {};

    filteredPorts.forEach(port => {
      const itinId = port.itineraryId;
      if (!groups[itinId]) {
        const itin = itineraries.find(i => i.id === itinId);
        groups[itinId] = {
          itinerary: itin || { id: itinId, name: "알 수 없음", duration: 0 },
          ports: {}
        };
      }
      if (!groups[itinId].ports[port.dayNumber]) {
        groups[itinId].ports[port.dayNumber] = [];
      }
      groups[itinId].ports[port.dayNumber].push(port);
    });

    return groups;
  }, [filteredPorts, itineraries]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/admin/itinerary-ports", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itinerary-ports"] });
      toast({ description: "일정이 추가되었습니다." });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({ description: "일정 추가 실패", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PUT", `/api/admin/itinerary-ports/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itinerary-ports"] });
      toast({ description: "일정이 수정되었습니다." });
      setIsDialogOpen(false);
      setEditingPort(null);
      resetForm();
    },
    onError: () => {
      toast({ description: "일정 수정 실패", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/itinerary-ports/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itinerary-ports"] });
      toast({ description: "일정이 삭제되었습니다." });
    },
    onError: () => {
      toast({ description: "일정 삭제 실패", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      itineraryId: selectedItinerary === "all" ? "" : selectedItinerary,
      destinationId: "",
      dayNumber: 1,
      arrivalTime: "",
      departureTime: "",
      isSeaDay: false,
      activities: [""],
      description: "",
      touristInfo: "",
      userPhotos: ["", "", ""],
    });
  };

  const handleEdit = (port: ItineraryPort) => {
    setEditingPort(port);
    const activities = port.activities && port.activities.length > 0 ? port.activities : [""];
    setFormData({
      itineraryId: port.itineraryId,
      destinationId: port.destinationId,
      dayNumber: port.dayNumber,
      arrivalTime: port.arrivalTime || "",
      departureTime: port.departureTime || "",
      isSeaDay: port.isSeaDay,
      activities: activities,
      description: port.description || "",
      touristInfo: port.touristInfo || "",
      userPhotos: [
        port.userPhotos?.[0] || "",
        port.userPhotos?.[1] || "",
        port.userPhotos?.[2] || "",
      ],
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const payload = {
      itineraryId: formData.itineraryId,
      destinationId: formData.destinationId,
      dayNumber: formData.dayNumber,
      arrivalTime: formData.arrivalTime || null,
      departureTime: formData.departureTime || null,
      isSeaDay: formData.isSeaDay,
      activities: formData.activities.filter(a => a.trim() !== ""),
      description: formData.description || null,
      touristInfo: formData.touristInfo || null,
      userPhotos: formData.userPhotos.filter(p => p.trim() !== ""),
    };

    if (editingPort) {
      updateMutation.mutate({ id: editingPort.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const addActivity = () => {
    setFormData({ ...formData, activities: [...formData.activities, ""] });
  };

  const removeActivity = (index: number) => {
    const newActivities = formData.activities.filter((_, i) => i !== index);
    setFormData({ ...formData, activities: newActivities.length > 0 ? newActivities : [""] });
  };

  const updateActivity = (index: number, value: string) => {
    const newActivities = [...formData.activities];
    newActivities[index] = value;
    setFormData({ ...formData, activities: newActivities });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/itinerary-ports/import", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/itinerary-ports"] });
        toast({ description: `${data.count}개의 일정이 업로드되었습니다.` });
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast({ description: error instanceof Error ? error.message : "파일 업로드 실패", variant: "destructive" });
    }
  };

  const handleExport = () => {
    window.location.href = "/api/admin/itinerary-ports/export";
  };

  const handleDownloadTemplate = () => {
    window.location.href = "/api/admin/itinerary-ports/template";
  };

  const handleCopyPort = (port: ItineraryPort) => {
    setCopiedPort(port);
    toast({ description: "일정이 클립보드에 복사되었습니다. '붙혀놓기' 버튼을 눌러 붙여넣기하세요." });
  };

  const handlePastePort = () => {
    if (!copiedPort) {
      toast({ description: "복사된 일정이 없습니다.", variant: "destructive" });
      return;
    }
    const activities = copiedPort.activities && copiedPort.activities.length > 0 ? copiedPort.activities : [""];
    setEditingPort(null);
    setFormData({
      itineraryId: copiedPort.itineraryId,
      destinationId: copiedPort.destinationId,
      dayNumber: copiedPort.dayNumber + 1,
      arrivalTime: copiedPort.arrivalTime || "",
      departureTime: copiedPort.departureTime || "",
      isSeaDay: copiedPort.isSeaDay,
      activities: activities,
      description: copiedPort.description || "",
      touristInfo: copiedPort.touristInfo || "",
      userPhotos: [
        copiedPort.userPhotos?.[0] || "",
        copiedPort.userPhotos?.[1] || "",
        copiedPort.userPhotos?.[2] || "",
      ],
    });
    setIsDialogOpen(true);
  };

  const handleCopyAllPorts = (portsToCopy: ItineraryPort[]) => {
    setCopiedPorts(portsToCopy);
    setCopiedPort(null);
    toast({ description: `${portsToCopy.length}개의 일정이 클립보드에 복사되었습니다. '붙혀놓기' 버튼을 눌러 편집하세요.` });
  };

  const handleBulkPaste = () => {
    if (copiedPorts.length > 0) {
      const data = copiedPorts.map(port => ({
        itineraryId: port.itineraryId,
        destinationId: port.destinationId,
        dayNumber: port.dayNumber,
        arrivalTime: port.arrivalTime || "",
        departureTime: port.departureTime || "",
        isSeaDay: port.isSeaDay,
        activities: port.activities && port.activities.length > 0 ? port.activities : [""],
      }));
      setBulkEditData(data);
      setIsBulkEditOpen(true);
    } else if (copiedPort) {
      handlePastePort();
    }
  };

  const handleBulkSave = async () => {
    try {
      for (const item of bulkEditData) {
        const payload = {
          itineraryId: item.itineraryId,
          destinationId: item.destinationId,
          dayNumber: item.dayNumber,
          arrivalTime: item.arrivalTime || null,
          departureTime: item.departureTime || null,
          isSeaDay: item.isSeaDay,
          activities: item.activities.filter(a => a.trim()),
          userPhotos: [],
        };
        await apiRequest("POST", "/api/admin/itinerary-ports", payload);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itinerary-ports"] });
      toast({ description: `${bulkEditData.length}개의 일정이 저장되었습니다.` });
      setIsBulkEditOpen(false);
      setCopiedPorts([]);
      setBulkEditData([]);
    } catch (error) {
      toast({ description: "저장 실패", variant: "destructive" });
    }
  };

  const updateBulkItem = (index: number, field: string, value: any) => {
    setBulkEditData(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeBulkItem = (index: number) => {
    setBulkEditData(prev => prev.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => setLocation("/admin")} className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                돌아가기
              </Button>
              <div className="flex items-center gap-2">
                <Calendar className="w-6 h-6 text-primary" />
                <h1 className="text-2xl font-bold">일정 포트 관리</h1>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleDownloadTemplate} className="gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                템플릿 다운로드
              </Button>
              <Button variant="outline" onClick={handleExport} className="gap-2">
                <Download className="w-4 h-4" />
                엑셀 다운로드
              </Button>
              <label className="cursor-pointer">
                <Button variant="outline" className="gap-2" asChild>
                  <span>
                    <Upload className="w-4 h-4" />
                    파일 업로드
                  </span>
                </Button>
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="list" className="space-y-6">
          <TabsList>
            <TabsTrigger value="list">일정 목록</TabsTrigger>
            <TabsTrigger value="timetable">시간 설정</TabsTrigger>
            <TabsTrigger value="copy">일정 복사</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="relative flex-1 min-w-[200px] max-w-[300px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="목적지, 국가, 활동 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="일정 필터" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 보기</SelectItem>
                <SelectItem value="past">지난 일정</SelectItem>
                <SelectItem value="future">향후 일정</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedItinerary} onValueChange={setSelectedItinerary}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="여행 코스 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 코스</SelectItem>
                {itineraries.map((it) => (
                  <SelectItem key={it.id} value={it.id}>
                    {it.name} ({it.duration}일)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button className="gap-2" onClick={() => { setEditingPort(null); resetForm(); setIsDialogOpen(true); }}>
              <Plus className="w-4 h-4" />
              일정 추가
            </Button>

            <Button
              variant="outline"
              className="gap-2"
              onClick={handleBulkPaste}
              disabled={!copiedPort && copiedPorts.length === 0}
            >
              <ClipboardPaste className="w-4 h-4" />
              붙혀놓기
              {(copiedPort || copiedPorts.length > 0) && (
                <span className="bg-primary/20 text-primary text-xs px-1.5 py-0.5 rounded">
                  {copiedPorts.length > 0 ? copiedPorts.length : 1}
                </span>
              )}
            </Button>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingPort ? "일정 수정" : "일정 추가"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>여행 코스</Label>
                      <Select value={formData.itineraryId} onValueChange={(v) => setFormData({ ...formData, itineraryId: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {itineraries.map((it) => (
                            <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>목적지</Label>
                      <Select value={formData.destinationId} onValueChange={(v) => setFormData({ ...formData, destinationId: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {destinations.map((d) => (
                            <SelectItem key={d.id} value={d.id}>{d.name} ({d.country})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>일차</Label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.dayNumber}
                        onChange={(e) => setFormData({ ...formData, dayNumber: parseInt(e.target.value) || 1 })}
                      />
                    </div>
                    <div className="flex items-center gap-4 pt-8">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isSeaDay}
                          onChange={(e) => setFormData({ ...formData, isSeaDay: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span>해상 일</span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <Label className="text-base font-semibold">시간 설정</Label>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>도착 시간</Label>
                        <Input
                          type="time"
                          value={formData.arrivalTime}
                          onChange={(e) => setFormData({ ...formData, arrivalTime: e.target.value })}
                          disabled={formData.isSeaDay}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>출발 시간</Label>
                        <Input
                          type="time"
                          value={formData.departureTime}
                          onChange={(e) => setFormData({ ...formData, departureTime: e.target.value })}
                          disabled={formData.isSeaDay}
                        />
                      </div>
                    </div>
                  </div>



                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>활동</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addActivity} className="gap-1">
                        <Plus className="w-3 h-3" />
                        활동 추가
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {formData.activities.map((activity, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input
                            value={activity}
                            onChange={(e) => updateActivity(index, e.target.value)}
                            placeholder={`활동 ${index + 1}`}
                          />
                          {formData.activities.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeActivity(index)}
                              className="flex-shrink-0"
                            >
                              <X className="w-4 h-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>상세 일정 내용</Label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full min-h-[100px] p-3 rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="기항지 상세 일정을 입력하세요..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>관광 정보</Label>
                    <textarea
                      value={formData.touristInfo}
                      onChange={(e) => setFormData({ ...formData, touristInfo: e.target.value })}
                      className="w-full min-h-[80px] p-3 rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="관광 명소, 팁 등 관광 정보를 입력하세요..."
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-primary" />
                      <Label className="text-base font-semibold">이미지 관리</Label>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      {[0, 1, 2].map((index) => (
                        <div key={index} className="space-y-2">
                          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-2 border-dashed border-gray-300">
                            {formData.userPhotos[index] ? (
                              <>
                                <img src={formData.userPhotos[index]} alt={`이미지 ${index + 1}`} className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newPhotos = [...formData.userPhotos];
                                    newPhotos[index] = "";
                                    setFormData({ ...formData, userPhotos: newPhotos });
                                  }}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </>
                            ) : (
                              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                <ImageIcon className="w-8 h-8" />
                                <span className="text-xs mt-1">이미지 {index + 1}</span>
                              </div>
                            )}
                          </div>
                          <Input
                            placeholder="URL 입력..."
                            value={formData.userPhotos[index]}
                            onChange={(e) => {
                              const newPhotos = [...formData.userPhotos];
                              newPhotos[index] = e.target.value;
                              setFormData({ ...formData, userPhotos: newPhotos });
                            }}
                            className="text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} className="flex-1">
                      {editingPort ? "수정" : "추가"}
                    </Button>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                      취소
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isBulkEditOpen} onOpenChange={setIsBulkEditOpen}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>전체 일정 편집 ({bulkEditData.length}개)</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  {bulkEditData.map((item, index) => {
                    const dest = destinations.find(d => d.id === item.destinationId);
                    return (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">
                            {item.dayNumber}일차 - {dest?.name || "목적지 미선택"} ({dest?.country})
                          </span>
                          <Button variant="ghost" size="sm" onClick={() => removeBulkItem(index)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-4 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">일차</Label>
                            <Input
                              type="number"
                              min={1}
                              value={item.dayNumber}
                              onChange={(e) => updateBulkItem(index, "dayNumber", parseInt(e.target.value) || 1)}
                              className="h-8"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">목적지</Label>
                            <Select value={item.destinationId} onValueChange={(v) => updateBulkItem(index, "destinationId", v)}>
                              <SelectTrigger className="h-8">
                                <SelectValue placeholder="선택" />
                              </SelectTrigger>
                              <SelectContent>
                                {destinations.map((d) => (
                                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">도착</Label>
                            <Input
                              type="time"
                              value={item.arrivalTime}
                              onChange={(e) => updateBulkItem(index, "arrivalTime", e.target.value)}
                              className="h-8"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">출발</Label>
                            <Input
                              type="time"
                              value={item.departureTime}
                              onChange={(e) => updateBulkItem(index, "departureTime", e.target.value)}
                              className="h-8"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={item.isSeaDay}
                            onChange={(e) => updateBulkItem(index, "isSeaDay", e.target.checked)}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">해상 일</span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex gap-4 pt-4">
                    <Button onClick={handleBulkSave} className="flex-1">
                      전체 저장 ({bulkEditData.length}개)
                    </Button>
                    <Button variant="outline" onClick={() => setIsBulkEditOpen(false)} className="flex-1">
                      취소
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <TabsContent value="list">
            <div className="space-y-6">
              {Object.entries(groupedByItinerary).map(([itinId, { itinerary, ports: dayPorts }]) => (
                <Card key={itinId} className="overflow-hidden">
                  {/* 상품(여행 코스) 헤더 */}
                  <div className="bg-primary text-white px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Ship className="w-6 h-6" />
                      <div>
                        <h3 className="text-lg font-bold">{itinerary.name}</h3>
                        <p className="text-sm opacity-90">{itinerary.duration}일 일정</p>
                      </div>
                    </div>
                  </div>

                  <CardContent className="p-0">
                    {/* 일차별 목록 */}
                    {Object.entries(dayPorts)
                      .sort(([a], [b]) => parseInt(a) - parseInt(b))
                      .map(([day, portsInDay]) => (
                        <div key={day} className="border-b last:border-b-0">
                          {/* 일차 헤더 */}
                          <div className="bg-gray-100 px-6 py-2 border-b">
                            <span className="text-lg font-bold text-primary">{day}일차</span>
                          </div>

                          {/* 해당 일차의 포트들 */}
                          <div className="divide-y">
                            {portsInDay.map((port) => (
                              <div key={port.id} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                                <div className="flex items-center gap-3">
                                  <MapPin className="w-5 h-5 text-primary" />
                                  <div>
                                    <span className="font-medium">{port.destination.name}</span>
                                    {(port.arrivalTime || port.departureTime) && (
                                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                                        <Clock className="w-3 h-3" />
                                        도착: {port.arrivalTime || "-"} &nbsp; 출발: {port.departureTime || "-"}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <Button variant="ghost" size="icon" onClick={() => handleCopyPort(port)} title="복사">
                                    <Copy className="w-4 h-4 text-blue-500" />
                                  </Button>
                                  <Button variant="ghost" size="icon" onClick={() => handleEdit(port)} title="수정">
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(port.id)} title="삭제">
                                    <Trash2 className="w-4 h-4 text-red-500" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              ))}

              {Object.keys(groupedByItinerary).length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">등록된 일정이 없습니다.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="timetable">
            <div className="space-y-8">
              {Object.entries(groupedByItinerary).map(([itinId, { itinerary, ports: dayPorts }]) => (
                <Card key={itinId} className="overflow-hidden">
                  {/* 상품(여행 코스) 헤더 */}
                  <div className="bg-primary text-white px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Ship className="w-6 h-6" />
                      <div>
                        <h3 className="text-lg font-bold">{itinerary.name}</h3>
                        <p className="text-sm opacity-90">{itinerary.duration}일 일정</p>
                      </div>
                    </div>
                  </div>

                  <CardContent className="p-0">
                    {/* 일차별 목록 */}
                    {Object.entries(dayPorts)
                      .sort(([a], [b]) => parseInt(a) - parseInt(b))
                      .map(([day, portsInDay]) => (
                        <div key={day} className="border-b last:border-b-0">
                          {/* 일차 헤더 */}
                          <div className="bg-gray-50 px-6 py-3 border-b flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xl font-bold text-primary">{day}일차</span>
                            </div>
                          </div>

                          {/* 해당 일차의 포트들 */}
                          <div className="divide-y">
                            {portsInDay.map((port) => (
                              <div key={port.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                                <div className="flex items-start gap-4">
                                  {/* 포트 핀 아이콘 */}
                                  <div className="flex-shrink-0 mt-1">
                                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                      <MapPin className="w-4 h-4 text-primary" />
                                    </div>
                                  </div>

                                  {/* 포트 정보 */}
                                  {/* 포트 정보 컨테이너 */}
                                  <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* 왼쪽: 기본 정보 & 시간 */}
                                    <div>
                                      <div className="flex items-center justify-between mb-2">
                                        <h4 className="text-lg font-bold">{port.destination.name}</h4>
                                        <div className="flex gap-1">
                                          <Button variant="ghost" size="sm" onClick={() => handleCopyPort(port)} title="복사">
                                            <Copy className="w-4 h-4 text-blue-500" />
                                          </Button>
                                          <Button variant="ghost" size="sm" onClick={() => handleEdit(port)} title="수정">
                                            <Edit2 className="w-4 h-4" />
                                          </Button>
                                          <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(port.id)} title="삭제">
                                            <Trash2 className="w-4 h-4 text-red-500" />
                                          </Button>
                                        </div>
                                      </div>

                                      {/* 시간 정보 */}
                                      {(port.arrivalTime || port.departureTime) && (
                                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                                          <span className="flex items-center gap-1">
                                            <Clock className="w-4 h-4" />
                                            도착: {port.arrivalTime || "-"}
                                          </span>
                                          <span>출발: {port.departureTime || "-"}</span>
                                        </div>
                                      )}

                                      {/* 해상일 표시 */}
                                      {port.isSeaDay && (
                                        <div className="mb-2">
                                          <span className="inline-block bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full">
                                            🚢 해상 일
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {/* 오른쪽: 활동 내용 & 이미지 */}
                                    <div className="space-y-4">
                                      {/* 활동 또는 목적지 설명 */}
                                      {port.activities && port.activities.length > 0 ? (
                                        <div>
                                          <h5 className="text-sm font-semibold text-muted-foreground mb-1">일정 설명</h5>
                                          <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                                            {port.activities.map((act, i) => (
                                              <li key={i} className="text-blue-600">{act}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      ) : port.destination.description ? (
                                        <div>
                                          <h5 className="text-sm font-semibold text-muted-foreground mb-1">목적지 정보</h5>
                                          <p className="text-sm text-gray-600 line-clamp-3">{port.destination.description}</p>
                                        </div>
                                      ) : (
                                        <p className="text-sm text-muted-foreground italic">등록된 활동이 없습니다.</p>
                                      )}

                                      {/* 이미지 (사용자 업로드 우선, 없으면 목적지 이미지) */}
                                      {(() => {
                                        const displayImages = (port.userPhotos && port.userPhotos.filter(p => p).length > 0)
                                          ? port.userPhotos.filter(p => p)
                                          : (port.destination.images || []);

                                        if (displayImages.length > 0) {
                                          return (
                                            <div>
                                              <h5 className="text-sm font-semibold text-muted-foreground mb-2">이미지 ({displayImages.length})</h5>
                                              <div className="flex gap-3 overflow-x-auto pb-2">
                                                {displayImages.map((photo, i) => (
                                                  <div key={i} className="relative group flex-shrink-0">
                                                    <img
                                                      src={photo}
                                                      alt={`${port.destination.name} ${i + 1}`}
                                                      className="w-24 h-24 object-cover rounded-lg shadow-sm border"
                                                    />
                                                  </div>
                                                ))}
                                              </div>
                                            </div>
                                          );
                                        }
                                        return null;
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              ))}

              {Object.keys(groupedByItinerary).length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">등록된 일정이 없습니다.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="copy">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Copy className="w-5 h-5" />
                  일정 복사
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  복사할 일정을 선택하면 동일한 내용으로 새 일정이 생성됩니다. (일차 +1)
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(groupedByItinerary).map(([itinId, { itinerary, ports: dayPorts }]) => (
                    <div key={itinId} className="border rounded-lg overflow-hidden">
                      <div className="bg-primary/10 px-4 py-3 font-medium flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Ship className="w-4 h-4" />
                          {itinerary.name} ({itinerary.duration}일)
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyAllPorts(Object.values(dayPorts).flat())}
                          className="gap-2"
                        >
                          <Copy className="w-4 h-4" />
                          전체 복사
                        </Button>
                      </div>
                      <div className="divide-y">
                        {Object.entries(dayPorts)
                          .sort(([a], [b]) => parseInt(a) - parseInt(b))
                          .flatMap(([day, portsInDay]) =>
                            portsInDay.map((port) => (
                              <div key={port.id} className="px-4 py-3 flex items-center justify-between hover:bg-gray-50">
                                <div className="flex items-center gap-3">
                                  <span className="text-sm font-medium text-primary w-12">{day}일차</span>
                                  <MapPin className="w-4 h-4 text-muted-foreground" />
                                  <span>{port.destination.name}</span>
                                  <span className="text-sm text-muted-foreground">({port.destination.country})</span>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCopyPort(port)}
                                  className="gap-2"
                                >
                                  <Copy className="w-4 h-4" />
                                  복사하기
                                </Button>
                              </div>
                            ))
                          )}
                      </div>
                    </div>
                  ))}

                  {Object.keys(groupedByItinerary).length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <Copy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>복사할 일정이 없습니다.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
