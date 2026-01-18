import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Upload, CheckCircle, AlertCircle, Download } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ImportResult {
  cruiseLine: string;
  imagesCount: number;
  newspapersCount: number;
  status: 'success' | 'error';
  message: string;
}

export default function AdminCruiseLineImport() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [importResults, setImportResults] = useState<ImportResult[]>([]);

  const downloadFile = async (apiEndpoint: string, fileName: string, fileType: 'sample' | 'existing') => {
    try {
      const response = await fetch(apiEndpoint);
      if (!response.ok) throw new Error("다운로드 실패");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      const title = fileType === 'sample' ? "샘플 파일 다운로드 완료" : "기존 데이터 다운로드 완료";
      const description = fileType === 'sample' ? "샘플 파일이 다운로드되었습니다." : "기존 데이터가 다운로드되었습니다.";
      
      toast({
        title,
        description,
      });
    } catch (error) {
      const title = fileType === 'sample' ? "샘플 파일 다운로드 실패" : "기존 데이터 다운로드 실패";
      toast({
        title,
        description: "파일 다운로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const downloadSampleFile = () => downloadFile("/api/admin/cruise-line-import-sample", "cruise-line-import-sample.xlsx", 'sample');
  
  const downloadExistingData = () => downloadFile("/api/admin/cruise-lines/export-import", "cruise-line-data.xlsx", 'existing');

  const importMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return await apiRequest("POST", "/api/admin/cruise-line-import", formData);
    },
    onSuccess: (results) => {
      setImportResults(results);
      queryClient.invalidateQueries({ queryKey: ["/api/cruises"] });
      toast({
        title: "임포트 완료",
        description: `${results.filter((r: ImportResult) => r.status === 'success').length}개의 크루즈 선사 데이터가 업데이트되었습니다.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "임포트 실패",
        description: error.message || "엑셀 파일 처리 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.xlsx') && !selectedFile.name.endsWith('.xls')) {
        toast({
          title: "파일 형식 오류",
          description: "Excel 파일(.xlsx 또는 .xls)만 업로드 가능합니다.",
          variant: "destructive",
        });
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast({
        title: "파일 선택 필요",
        description: "엑셀 파일을 선택해주세요.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    importMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="lg"
              onClick={() => setLocation("/admin")}
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">크루즈선사별 데이터 일괄 임포트</h1>
              <p className="text-gray-500 text-sm mt-1">엑셀에서 크루즈선사 이미지와 선상신문을 한번에 임포트합니다</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Instructions */}
        <Card className="mb-8 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900">📋 엑셀 파일 형식</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-blue-800">
            <div>
              <p className="font-semibold mb-2">필수 컬럼:</p>
              <ul className="space-y-1 text-sm ml-4">
                <li>• <strong>선사명</strong> (예: Royal Caribbean, Disney Cruise Line)</li>
                <li>• <strong>크루즈명</strong> (예: Oasis of the Seas, Quantum of the Seas)</li>
                <li>• <strong>이미지url(1)</strong> ~ <strong>이미지url(5)</strong> (5개의 개별 이미지 URL)</li>
                <li>• <strong>선상신문url</strong> (선상신문 콘텐츠 URL 또는 경로)</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-2">예제:</p>
              <table className="text-xs w-full border-collapse">
                <thead>
                  <tr className="bg-blue-100">
                    <th className="border p-2 text-left">선사명</th>
                    <th className="border p-2 text-left">크루즈명</th>
                    <th className="border p-2 text-left">이미지url(1)</th>
                    <th className="border p-2 text-left">이미지url(2)</th>
                    <th className="border p-2 text-left">이미지url(3)</th>
                    <th className="border p-2 text-left">이미지url(4)</th>
                    <th className="border p-2 text-left">이미지url(5)</th>
                    <th className="border p-2 text-left">선상신문url</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border p-2">Royal Caribbean</td>
                    <td className="border p-2">Oasis of the Seas</td>
                    <td className="border p-2">https://...1.jpg</td>
                    <td className="border p-2">https://...2.jpg</td>
                    <td className="border p-2">https://...3.jpg</td>
                    <td className="border p-2">https://...4.jpg</td>
                    <td className="border p-2">https://...5.jpg</td>
                    <td className="border p-2">https://.../newspaper.pdf</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex justify-center gap-3 pt-4">
              <Button 
                type="button"
                variant="outline"
                className="gap-2"
                onClick={downloadSampleFile}
                data-testid="button-download-sample"
              >
                <Download className="w-4 h-4" />
                샘플 파일 다운로드
              </Button>
              <Button 
                type="button"
                variant="outline"
                className="gap-2"
                onClick={downloadExistingData}
                data-testid="button-download-existing"
              >
                <Download className="w-4 h-4" />
                기존 데이터 다운로드
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Upload Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>파일 업로드</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="file-input">Excel 파일 선택</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="file-input"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                    data-testid="input-excel-file"
                  />
                  <span className="text-sm text-gray-500">
                    {file ? `선택됨: ${file.name}` : "파일을 선택하세요"}
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={!file || importMutation.isPending}
                size="lg"
                data-testid="button-import"
              >
                {importMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    임포트 중...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    임포트 시작
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Import Results */}
        {importResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>임포트 결과</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {importResults.map((result, index) => (
                  <Alert key={index} variant={result.status === 'success' ? 'default' : 'destructive'}>
                    <div className="flex items-start gap-3">
                      {result.status === 'success' ? (
                        <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="font-semibold">{result.cruiseLine}</p>
                        <p className="text-sm mt-1">
                          이미지: {result.imagesCount}개 | 선상신문: {result.newspapersCount}개
                        </p>
                        <p className="text-sm text-gray-600">{result.message}</p>
                      </div>
                    </div>
                  </Alert>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
