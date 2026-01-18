import { useState } from "react";
import { useLocation } from "wouter";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Save,
  Download,
  HelpCircle,
  Wand2,
  PenLine,
  Plus,
  Trash2
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface ExtractedPort {
  day: number;
  portName: string;
  arrival: string;
  departure: string;
  description?: string;
  touristInfo?: string;
  userPhotos?: string[];
}

interface ExtractedCruiseData {
  cruiseName: string;
  cruiseLine: string;
  shipName: string;
  region: string;
  departurePort: string;
  arrivalPort: string;
  startDate: string;
  endDate: string;
  nights: number;
  cruiseType: 'Ocean' | 'River';
  ports: ExtractedPort[];
  basePrice: number;
  currency: string;
  description?: string;
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[];
  guidelines?: string[];
  isPromotion?: boolean;
  isSpecial?: boolean;
  discountPercent?: number;
  availableSlots?: number;
}

export default function AdminCruiseImport() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading: authLoading } = useAdmin();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedCruiseData | null>(null);
  const [editedData, setEditedData] = useState<ExtractedCruiseData | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItinerary, setSelectedItinerary] = useState<string>("all");

  const { data: itineraries = [] } = useQuery<any[]>({
    queryKey: ["/api/admin/itineraries"],
    enabled: !!isAdmin,
  });

  // File upload and extraction mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch("/api/admin/cruise/import", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }

      const result = await response.json();
      console.log('[DEBUG] Server Response:', result);
      return result.data;
    },
    onSuccess: (data) => {
      console.log('[DEBUG] Extracted Data received in Mutation:', data);
      setExtractedData(data);
      setEditedData(data);
      toast({
        title: "파일 처리 완료",
        description: "크루즈 정보가 성공적으로 추출되었습니다. 내용을 확인하고 수정해주세요.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "파일 처리 실패",
        description: error.message || "파일 처리 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.toLowerCase();
      if (ext.endsWith('.pdf') || ext.endsWith('.pptx') || ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
        setSelectedFile(file);
        setExtractedData(null);
        setEditedData(null);
      } else {
        toast({
          title: "지원하지 않는 파일 형식",
          description: "PDF, PPTX 또는 Excel 파일만 업로드할 수 있습니다.",
          variant: "destructive",
        });
      }
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleFieldChange = (field: keyof ExtractedCruiseData, value: any) => {
    if (editedData) {
      setEditedData({
        ...editedData,
        [field]: value,
      });
    }
  };

  const handlePortChange = (index: number, field: string, value: any) => {
    if (!editedData || !editedData.ports) return;
    const newPorts = [...editedData.ports];
    newPorts[index] = { ...newPorts[index], [field]: value };
    setEditedData({ ...editedData, ports: newPorts });
  };

  const handleAddPort = () => {
    if (!editedData) return;
    const currentPorts = editedData.ports || [];
    const nextDay = currentPorts.length > 0
      ? (Math.max(...currentPorts.map(p => p.day)) + 1)
      : 1;

    const newPort: ExtractedPort = {
      day: nextDay,
      portName: '',
      arrival: '',
      departure: ''
    };

    setEditedData({
      ...editedData,
      ports: [...currentPorts, newPort]
    });
  };

  const handleRemovePort = (index: number) => {
    if (!editedData || !editedData.ports) return;
    const newPorts = editedData.ports.filter((_, i) => i !== index);
    setEditedData({ ...editedData, ports: newPorts });
  };

  if (authLoading) {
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => setLocation("/admin")}
              data-testid="button-back-to-admin"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              어드민 대시보드
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">
                크루즈 자동 등록
              </h1>
              <p className="text-sm text-gray-500">
                PDF/PPTX 파일에서 크루즈 정보 자동 추출
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Help Section */}
        <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div>
            <p className="text-sm font-medium text-blue-900">
              📋 파일 양식을 모르신다면 샘플을 다운로드하세요!
            </p>
            <p className="text-xs text-blue-700 mt-1">
              Excel 또는 PPT 파일 양식을 확인하고 샘플 파일을 다운로드할 수 있습니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <HelpCircle className="w-4 h-4 mr-2" />
                  파일 양식 안내
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 max-h-96 overflow-y-auto">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm mb-2">📊 Excel 파일 양식 (NEW)</h3>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>필수 시트 구성:</p>
                      <ul className="list-disc list-inside text-xs">
                        <li><strong>안내</strong>: 기본 정보, 설명, 포함/불포함 사항</li>
                        <li><strong>1부</strong>: 기항지 일정 (Day, Port, Arrival, Departure)</li>
                        <li><strong>2부/3부</strong>: 추가 일정 (선택 사항)</li>
                      </ul>
                      <p className="mt-2 text-blue-600 font-medium">※ [Excel 샘플]을 다운로드하여 템플릿을 확인하세요.</p>
                    </div>
                  </div>
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-sm mb-2">📽️ PowerPoint 파일 양식</h3>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>슬라이드 구성:</p>
                      <ul className="list-disc list-inside text-xs">
                        <li>1️⃣ 제목 슬라이드</li>
                        <li>2️⃣ 기본 정보 (크루즈명, 선사, 배, 지역 등)</li>
                        <li>3️⃣ 항로 및 기항지</li>
                        <li>4️⃣ 가격 정보</li>
                        <li>5️⃣ 상품 설명 (선택)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const response = await fetch("/api/admin/cruise/sample/excel");
                  if (!response.ok) throw new Error("Download failed");

                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'cruise_sample_template.xlsx';
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                } catch (error) {
                  console.error("Download error:", error);
                }
              }}
              data-testid="button-download-excel-sample"
            >
              <Download className="w-4 h-4 mr-2" />
              Excel 샘플
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const response = await fetch("/api/admin/cruise/sample/ppt");
                  if (!response.ok) throw new Error("Download failed");

                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'cruise_sample_template.pptx';
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                } catch (error) {
                  console.error("Download error:", error);
                }
              }}
              data-testid="button-download-ppt-sample"
            >
              <Download className="w-4 h-4 mr-2" />
              PowerPoint 샘플
            </Button>
          </div>
        </div>

        {/* Existing Data Download Section */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-lg border">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">검색:</span>
              <Input
                placeholder="크루즈명 검색..."
                className="w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">코스 선택:</span>
              <Select onValueChange={(v) => setSelectedItinerary(v)} value={selectedItinerary}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="전체 코스" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 코스</SelectItem>
                  {itineraries.map((it: any) => (
                    <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div>
              <p className="text-sm font-medium text-green-900">
                📥 기존 크루즈 데이터 다운로드
              </p>
              <p className="text-xs text-green-700 mt-1">
                검색 및 선택한 크루즈 상품을 Excel 또는 PowerPoint 형식으로 내려받을 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    const params = new URLSearchParams();
                    if (searchTerm) params.append('q', searchTerm);
                    if (selectedItinerary !== 'all') params.append('itineraryId', selectedItinerary);

                    const response = await fetch(`/api/admin/cruise/export/excel?${params.toString()}`);
                    if (!response.ok) throw new Error("Download failed");

                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'cruises_export.xlsx';
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                  } catch (error) {
                    console.error("Download error:", error);
                    toast({ description: "Excel 다운로드 실패", variant: "destructive" });
                  }
                }}
                data-testid="button-download-excel-export"
              >
                <Download className="w-4 h-4 mr-2" />
                Excel 다운로드
              </Button>
              <Button
                variant="default"
                size="sm"
                className="bg-[#008080] hover:bg-[#006666]"
                onClick={async () => {
                  try {
                    const params = new URLSearchParams();
                    if (searchTerm) params.append('q', searchTerm);
                    if (selectedItinerary !== 'all') params.append('itineraryId', selectedItinerary);

                    const response = await fetch(`/api/admin/cruise/export/ppt?${params.toString()}`);
                    if (!response.ok) throw new Error("Download failed");

                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'cruises_export.pptx';
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                  } catch (error) {
                    console.error("Download error:", error);
                    toast({ description: "PowerPoint 다운로드 실패", variant: "destructive" });
                  }
                }}
                data-testid="button-download-ppt-export"
              >
                <Download className="w-4 h-4 mr-2" />
                PowerPoint 다운로드
              </Button>
            </div>
          </div>
        </div>

        {/* Step 1: File Upload with AI/File/Manual Tabs */}
        {!extractedData && (
          <Tabs defaultValue="ai" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="ai" className="flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                AI 자동 추출
              </TabsTrigger>
              <TabsTrigger value="file" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                파일 추출
              </TabsTrigger>
              <TabsTrigger value="manual" className="flex items-center gap-2">
                <PenLine className="w-4 h-4" />
                수동 입력
              </TabsTrigger>
            </TabsList>

            {/* AI Tab - AI File Analysis */}
            <TabsContent value="ai">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wand2 className="w-5 h-5" />
                    AI 자동 추출
                  </CardTitle>
                  <CardDescription>
                    PDF 또는 PPTX 파일을 업로드하면 AI가 자동으로 크루즈 정보를 분석하고 추출합니다
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <Input
                      type="file"
                      accept="*"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload-ai"
                      data-testid="input-file-upload-ai"
                    />
                    <label
                      htmlFor="file-upload-ai"
                      className="cursor-pointer flex flex-col items-center gap-2"
                    >
                      <Wand2 className="w-12 h-12 text-purple-400" />
                      <div className="text-sm text-gray-600">
                        클릭하여 파일 선택 또는 드래그 앤 드롭
                      </div>
                      <div className="text-xs text-gray-400">
                        PDF, PPTX (최대 50MB) - AI가 내용을 분석합니다
                      </div>
                    </label>
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-purple-600" />
                        <div>
                          <p className="font-medium text-sm">{selectedFile.name}</p>
                          <p className="text-xs text-gray-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={handleUpload}
                        disabled={uploadMutation.isPending}
                        data-testid="button-process-file-ai"
                      >
                        {uploadMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            분석 중...
                          </>
                        ) : (
                          <>
                            <Wand2 className="w-4 h-4 mr-2" />
                            AI로 분석
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {uploadMutation.isPending && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 text-yellow-600 animate-spin" />
                        <div>
                          <p className="font-medium text-sm text-yellow-800">
                            OpenAI가 파일을 분석 중입니다...
                          </p>
                          <p className="text-xs text-yellow-600">
                            파일 내용에 따라 최대 1~2분 정도 소요될 수 있습니다.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* File Tab - Excel/Spreadsheet Upload */}
            <TabsContent value="file">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    파일 추출
                  </CardTitle>
                  <CardDescription>
                    Excel 파일에서 크루즈 데이터를 직접 추출합니다 (템플릿 양식 필요)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <Input
                      type="file"
                      accept="*"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload-excel"
                      data-testid="input-file-upload-excel"
                    />
                    <label
                      htmlFor="file-upload-excel"
                      className="cursor-pointer flex flex-col items-center gap-2"
                    >
                      <Upload className="w-12 h-12 text-green-400" />
                      <div className="text-sm text-gray-600">
                        클릭하여 Excel 파일 선택
                      </div>
                      <div className="text-xs text-gray-400">
                        Excel 파일 (.xlsx, .xls) - 템플릿 양식 사용
                      </div>
                    </label>
                  </div>

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-700">
                      💡 Excel 템플릿을 다운로드하여 데이터를 입력한 후 업로드하세요.
                      상단의 "Excel 샘플" 버튼을 클릭하면 템플릿을 받을 수 있습니다.
                    </p>
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-green-600" />
                        <div>
                          <p className="font-medium text-sm">{selectedFile.name}</p>
                          <p className="text-xs text-gray-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={handleUpload}
                        disabled={uploadMutation.isPending}
                        data-testid="button-process-file-excel"
                      >
                        {uploadMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            처리 중...
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 mr-2" />
                            파일 추출
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Manual Tab - Direct Input */}
            <TabsContent value="manual">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PenLine className="w-5 h-5" />
                    수동 입력
                  </CardTitle>
                  <CardDescription>
                    크루즈 정보를 직접 입력하여 등록합니다
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ManualCruiseForm
                    onSubmit={(data) => {
                      setExtractedData(data);
                      setEditedData(data);
                    }}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {/* Step 2: Review and Edit */}
        {editedData && (
          <div className="space-y-6">
            {/* Success Message */}
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-sm text-green-800">
                    크루즈 정보가 추출되었습니다
                  </p>
                  <p className="text-xs text-green-600">
                    아래 정보를 검토하고 수정한 후 저장하세요
                  </p>
                </div>
              </div>
            </div>

            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>기본 정보</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cruise-name">크루즈 이름 *</Label>
                    <Input
                      id="cruise-name"
                      value={editedData.cruiseName}
                      onChange={(e) => handleFieldChange('cruiseName', e.target.value)}
                      data-testid="input-cruise-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cruise-line">크루즈 라인 *</Label>
                    <Input
                      id="cruise-line"
                      value={editedData.cruiseLine}
                      onChange={(e) => handleFieldChange('cruiseLine', e.target.value)}
                      data-testid="input-cruise-line"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ship-name">선박 이름 *</Label>
                    <Input
                      id="ship-name"
                      value={editedData.shipName}
                      onChange={(e) => handleFieldChange('shipName', e.target.value)}
                      data-testid="input-ship-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cruise-type">크루즈 타입 *</Label>
                    <Select
                      value={editedData.cruiseType}
                      onValueChange={(value) => handleFieldChange('cruiseType', value)}
                    >
                      <SelectTrigger data-testid="select-cruise-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Ocean">Ocean</SelectItem>
                        <SelectItem value="River">River</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="region">지역 *</Label>
                    <Input
                      id="region"
                      value={editedData.region}
                      onChange={(e) => handleFieldChange('region', e.target.value)}
                      data-testid="input-region"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nights">박수 *</Label>
                    <Input
                      id="nights"
                      type="number"
                      value={editedData.nights}
                      onChange={(e) => handleFieldChange('nights', parseInt(e.target.value))}
                      data-testid="input-nights"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">설명</Label>
                  <Textarea
                    id="description"
                    value={editedData.description || ''}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    rows={3}
                    data-testid="textarea-description"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Badge & Availability - Added to support user requirements */}
            <Card>
              <CardHeader>
                <CardTitle>배지 및 예약 설정</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-4 p-4 border rounded-lg bg-yellow-50/50">
                    <input
                      type="checkbox"
                      id="special-offer"
                      className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
                      checked={editedData.isSpecial || false}
                      onChange={(e) => handleFieldChange('isSpecial', e.target.checked)}
                    />
                    <div className="flex-1">
                      <Label htmlFor="special-offer" className="font-semibold text-base cursor-pointer">특별 할인 상품</Label>
                      <p className="text-sm text-muted-foreground">홈페이지 메인에 우선 표시됩니다</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 border rounded-lg bg-pink-50/50">
                    <input
                      type="checkbox"
                      id="promotion-product"
                      className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
                      checked={editedData.isPromotion || false}
                      onChange={(e) => handleFieldChange('isPromotion', e.target.checked)}
                    />
                    <div className="flex-1">
                      <Label htmlFor="promotion-product" className="font-semibold text-base cursor-pointer">프로모션 상품</Label>
                      <p className="text-sm text-muted-foreground">특가 및 프로모션 배지가 표시됩니다</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="discount-percent">할인율(%)</Label>
                      <Input
                        id="discount-percent"
                        type="number"
                        min="0"
                        max="100"
                        value={editedData.discountPercent || 0}
                        onChange={(e) => handleFieldChange('discountPercent', parseInt(e.target.value) || 0)}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="available-slots">예약 가능석</Label>
                      <Input
                        id="available-slots"
                        type="number"
                        min="0"
                        value={editedData.availableSlots || 0}
                        onChange={(e) => handleFieldChange('availableSlots', parseInt(e.target.value) || 0)}
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dates and Ports */}
            <Card>
              <CardHeader>
                <CardTitle>일정 및 항구</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start-date">출발일 *</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={editedData.startDate}
                      onChange={(e) => handleFieldChange('startDate', e.target.value)}
                      data-testid="input-start-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-date">도착일 *</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={editedData.endDate}
                      onChange={(e) => handleFieldChange('endDate', e.target.value)}
                      data-testid="input-end-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="departure-port">출발 항구 *</Label>
                    <Input
                      id="departure-port"
                      value={editedData.departurePort}
                      onChange={(e) => handleFieldChange('departurePort', e.target.value)}
                      data-testid="input-departure-port"
                    />
                  </div>
                  <div>
                    <Label htmlFor="arrival-port">도착 항구 *</Label>
                    <Input
                      id="arrival-port"
                      value={editedData.arrivalPort}
                      onChange={(e) => handleFieldChange('arrivalPort', e.target.value)}
                      data-testid="input-arrival-port"
                    />
                  </div>
                </div>

                {/* Ports List */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>기항지 정보</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAddPort}
                      type="button"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      기항지 추가
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {editedData.ports && editedData.ports.length > 0 ? (
                      editedData.ports.map((port, index) => (
                        <div key={index} className="mb-4 border rounded-lg overflow-hidden">
                          {/* Top Row: Basic Info */}
                          <div className="flex items-center gap-2 p-3 bg-gray-50 border-b border-gray-100">
                            <div className="w-20">
                              <Label className="text-xs text-muted-foreground mb-1 block">일차</Label>
                              <Input
                                type="number"
                                value={port.day}
                                onChange={(e) => handlePortChange(index, "day", parseInt(e.target.value))}
                                className="h-8 text-sm"
                              />
                            </div>
                            <div className="flex-1">
                              <Label className="text-xs text-muted-foreground mb-1 block">기항지명</Label>
                              <Input
                                value={port.portName}
                                onChange={(e) => handlePortChange(index, "portName", e.target.value)}
                                className="h-8 text-sm"
                                placeholder="기항지 입력"
                              />
                            </div>
                            <div className="w-24">
                              <Label className="text-xs text-muted-foreground mb-1 block">도착시간</Label>
                              <Input
                                value={port.arrival || ""}
                                onChange={(e) => handlePortChange(index, "arrival", e.target.value)}
                                className="h-8 text-sm"
                                placeholder="--:--"
                              />
                            </div>
                            <div className="w-24">
                              <Label className="text-xs text-muted-foreground mb-1 block">출발시간</Label>
                              <Input
                                value={port.departure || ""}
                                onChange={(e) => handlePortChange(index, "departure", e.target.value)}
                                className="h-8 text-sm"
                                placeholder="--:--"
                              />
                            </div>
                            <div className="flex items-end h-[52px]">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  const newPorts = [...(editedData.ports || [])];
                                  newPorts.splice(index, 1);
                                  setEditedData({ ...editedData, ports: newPorts });
                                }}
                                className="text-red-500 hover:text-red-600 hover:bg-red-50"
                                type="button"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Bottom Row: Detailed Info & Link */}
                          <div className="p-3 bg-white">
                            <div className="flex gap-2">
                              <div className="flex-1">
                                <Label className="text-xs text-muted-foreground mb-1 block">상세 일정 내용</Label>
                                <Textarea
                                  value={port.description || ""}
                                  onChange={(e) => handlePortChange(index, "description", e.target.value)}
                                  className="min-h-[60px] text-sm resize-y"
                                  placeholder="상세 일정이 여기에 표시됩니다 (엑셀에서 추출)"
                                />
                              </div>
                              <div className="w-24 flex flex-col justify-end pb-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  type="button"
                                  className="w-full h-10 text-xs gap-1 border-blue-200 text-blue-600 hover:bg-blue-50"
                                  onClick={async () => {
                                    toast({
                                      title: "관광지 정보 연동",
                                      description: `"${port.portName}"에 대한 관광지 정보와 이미지를 가져옵니다.`
                                    });

                                    try {
                                      // 목적지 정보 검색
                                      const destRes = await fetch(`/api/admin/destinations`);
                                      if (!destRes.ok) return;
                                      const destinations = await destRes.json();
                                      const foundDest = destinations.find((d: any) => d.name.toLowerCase().includes(port.portName.toLowerCase()));

                                      if (foundDest) {
                                        const newPorts = [...(editedData?.ports || [])];
                                        newPorts[index] = {
                                          ...newPorts[index],
                                          description: foundDest.description || newPorts[index].description,
                                          touristInfo: foundDest.description || newPorts[index].touristInfo,
                                          // 이미지가 있다면 함께 연동
                                          userPhotos: foundDest.images || []
                                        };
                                        if (editedData) {
                                          setEditedData({ ...editedData, ports: newPorts });
                                        }
                                        toast({ description: `${foundDest.name} 정보가 연동되었습니다.` });
                                      } else {
                                        toast({
                                          description: "해당 목적지 정보를 찾을 수 없습니다.",
                                          variant: "destructive"
                                        });
                                      }
                                    } catch (err) {
                                      console.error("Link error:", err);
                                    }
                                  }}
                                >
                                  <Wand2 className="w-3 h-3" />
                                  정보 연동
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-muted-foreground bg-gray-50 rounded-lg border-2 border-dashed">
                        기항지 정보가 없습니다.
                        <br />
                        <Button variant="link" onClick={handleAddPort} className="mt-2 text-primary" type="button">
                          + 첫 번째 기항지 추가
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>가격 정보</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="base-price">기본 가격 *</Label>
                    <Input
                      id="base-price"
                      type="number"
                      value={editedData.basePrice}
                      onChange={(e) => handleFieldChange('basePrice', parseFloat(e.target.value))}
                      data-testid="input-base-price"
                    />
                  </div>
                  <div>
                    <Label htmlFor="currency">통화 *</Label>
                    <Input
                      id="currency"
                      value={editedData.currency}
                      onChange={(e) => handleFieldChange('currency', e.target.value)}
                      placeholder="USD, KRW, EUR 등"
                      data-testid="input-currency"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <SaveCruiseActions
              editedData={editedData}
              extractedData={extractedData}
              onReset={() => setEditedData(extractedData)}
              onCancel={() => {
                setSelectedFile(null);
                setExtractedData(null);
                setEditedData(null);
              }}
              onSuccess={() => {
                // Keep the data on screen after save as requested
                // setSelectedFile(null);
                // setExtractedData(null);
                // setEditedData(null);
                // setLocation("/admin");
              }}
            />
          </div >
        )
        }
      </main >
    </div >
  );
}

interface SaveCruiseActionsProps {
  editedData: ExtractedCruiseData | null;
  extractedData: ExtractedCruiseData | null;
  onReset: () => void;
  onCancel: () => void;
  onSuccess: () => void;
}

function SaveCruiseActions({ editedData, extractedData, onReset, onCancel, onSuccess }: SaveCruiseActionsProps) {
  const { toast } = useToast();

  const saveMutation = useMutation({
    mutationFn: async (data: ExtractedCruiseData) => {
      const response = await apiRequest("POST", "/api/admin/cruise/save-imported", data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "저장 완료",
        description: "크루즈가 성공적으로 데이터베이스에 저장되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cruises/search"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/itineraries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "저장 실패",
        description: error.message || "크루즈 저장 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleDownloadExcel = async () => {
    try {
      const response = await fetch("/api/admin/cruise/export/excel");
      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cruises_export_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "다운로드 완료",
        description: "Excel 파일이 다운로드되었습니다.",
      });
    } catch (error) {
      toast({
        title: "다운로드 실패",
        description: "Excel 파일 다운로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={saveMutation.isPending}
          data-testid="button-cancel"
        >
          <AlertCircle className="w-4 h-4 mr-2" />
          취소하고 새로 시작
        </Button>
        <Button
          variant="outline"
          onClick={handleDownloadExcel}
          disabled={saveMutation.isPending}
          data-testid="button-download-excel"
        >
          <Download className="w-4 h-4 mr-2" />
          Excel 다운로드
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={onReset}
          disabled={saveMutation.isPending}
          data-testid="button-reset"
        >
          원본으로 복원
        </Button>
        <Button
          onClick={() => editedData && saveMutation.mutate(editedData)}
          disabled={saveMutation.isPending || !editedData}
          data-testid="button-save-cruise"
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              저장 중...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              크루즈 저장
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

interface ManualCruiseFormProps {
  onSubmit: (data: ExtractedCruiseData) => void;
}

function ManualCruiseForm({ onSubmit }: ManualCruiseFormProps) {
  const [formData, setFormData] = useState<ExtractedCruiseData>({
    cruiseName: '',
    cruiseLine: '',
    shipName: '',
    region: '',
    departurePort: '',
    arrivalPort: '',
    startDate: '',
    endDate: '',
    nights: 7,
    cruiseType: 'Ocean',
    ports: [],
    basePrice: 0,
    currency: 'USD',
    description: '',
    highlights: [],
    inclusions: [],
    exclusions: [],
    guidelines: [],
    isPromotion: false,
    isSpecial: false,
    discountPercent: 0,
    availableSlots: 0,
  });

  const handleChange = (field: keyof ExtractedCruiseData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="manual-cruise-name">크루즈 이름 *</Label>
          <Input
            id="manual-cruise-name"
            value={formData.cruiseName}
            onChange={(e) => handleChange('cruiseName', e.target.value)}
            placeholder="예: 지중해 7박 크루즈"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-cruise-line">크루즈 라인 *</Label>
          <Input
            id="manual-cruise-line"
            value={formData.cruiseLine}
            onChange={(e) => handleChange('cruiseLine', e.target.value)}
            placeholder="예: Royal Caribbean"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-ship-name">선박 이름 *</Label>
          <Input
            id="manual-ship-name"
            value={formData.shipName}
            onChange={(e) => handleChange('shipName', e.target.value)}
            placeholder="예: Symphony of the Seas"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-cruise-type">크루즈 타입 *</Label>
          <Select
            value={formData.cruiseType}
            onValueChange={(value) => handleChange('cruiseType', value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Ocean">Ocean</SelectItem>
              <SelectItem value="River">River</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="manual-region">지역 *</Label>
          <Input
            id="manual-region"
            value={formData.region}
            onChange={(e) => handleChange('region', e.target.value)}
            placeholder="예: 지중해, 카리브해, 알래스카"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-nights">박수 *</Label>
          <Input
            id="manual-nights"
            type="number"
            min="1"
            value={formData.nights}
            onChange={(e) => handleChange('nights', parseInt(e.target.value) || 1)}
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-start-date">출발일 *</Label>
          <Input
            id="manual-start-date"
            type="date"
            value={formData.startDate}
            onChange={(e) => handleChange('startDate', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-end-date">도착일 *</Label>
          <Input
            id="manual-end-date"
            type="date"
            value={formData.endDate}
            onChange={(e) => handleChange('endDate', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-departure-port">출발 항구 *</Label>
          <Input
            id="manual-departure-port"
            value={formData.departurePort}
            onChange={(e) => handleChange('departurePort', e.target.value)}
            placeholder="예: Barcelona, Spain"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-arrival-port">도착 항구 *</Label>
          <Input
            id="manual-arrival-port"
            value={formData.arrivalPort}
            onChange={(e) => handleChange('arrivalPort', e.target.value)}
            placeholder="예: Rome, Italy"
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-base-price">기본 가격 *</Label>
          <Input
            id="manual-base-price"
            type="number"
            min="0"
            step="0.01"
            value={formData.basePrice}
            onChange={(e) => handleChange('basePrice', parseFloat(e.target.value) || 0)}
            required
          />
        </div>
        <div>
          <Label htmlFor="manual-currency">통화 *</Label>
          <Select
            value={formData.currency}
            onValueChange={(value) => handleChange('currency', value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
              <SelectItem value="KRW">KRW (₩)</SelectItem>
              <SelectItem value="GBP">GBP (£)</SelectItem>
              <SelectItem value="JPY">JPY (¥)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="manual-description">설명</Label>
        <Textarea
          id="manual-description"
          value={formData.description || ''}
          onChange={(e) => handleChange('description', e.target.value)}
          rows={3}
          placeholder="크루즈 상품에 대한 설명을 입력하세요..."
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" className="gap-2">
          <CheckCircle2 className="w-4 h-4" />
          다음 단계로
        </Button>
      </div>
    </form>
  );
}
