import { useState, useMemo, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, Anchor, Wand2, Loader2, X, Image as ImageIcon, Plus, Tag, Sparkles } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

const sailingEditFormSchema = z.object({
  itineraryId: z.string().optional(),
  departureDate: z.string().optional(),
  returnDate: z.string().optional(),
  departurePortId: z.string().optional(),
  basePrice: z.string().optional(),
  currency: z.string().optional(),
  availableSlots: z.string().optional(),
  isSpecialOffer: z.boolean().optional(),
  discountPercentage: z.string().optional(),
});

interface Sailing {
  id: string;
  itineraryId: string;
  departureDate: string;
  returnDate: string;
  departurePortId: string;
  basePrice: string;
  currency: string;
  availableSlots: number;
  isSpecialOffer?: boolean;
  discountPercentage?: number;
  tags?: string[];
  isPromotion?: boolean;
  itinerary?: { name: string; shipId?: string; images?: string[] };
  ship?: { id: string; name: string };
}

interface Itinerary {
  id: string;
  name: string;
  images?: string[];
}

export default function AdminSailingsEdit() {
  const { id: sailingId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const [generatedImages, setGeneratedImages] = useState<string[]>(['', '', '']);
  const [imageUrl1, setImageUrl1] = useState("");
  const [imageUrl2, setImageUrl2] = useState("");
  const [imageUrl3, setImageUrl3] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  const allImages = useMemo(() => {
    const manualImages = [imageUrl1, imageUrl2, imageUrl3].filter(url => url.trim() !== '');
    const combined = [...generatedImages.filter(url => url.trim() !== ''), ...manualImages];
    return Array.from(new Set(combined)).slice(0, 3);
  }, [generatedImages, imageUrl1, imageUrl2, imageUrl3]);

  // Fetch sailing details
  const { data: sailings = [] } = useQuery<Sailing[]>({
    queryKey: ["/api/admin/sailings"],
    enabled: !!isAdmin,
  });

  const sailing = useMemo(() => {
    return sailings.find((s) => s.id === sailingId);
  }, [sailings, sailingId]);

  // Load existing images and tags when sailing data is available
  useEffect(() => {
    if (sailing?.itinerary?.images && sailing.itinerary.images.length > 0) {
      const existingImages = sailing.itinerary.images;
      if (existingImages[0]) setImageUrl1(existingImages[0]);
      if (existingImages[1]) setImageUrl2(existingImages[1]);
      if (existingImages[2]) setImageUrl3(existingImages[2]);
    }
    if (sailing?.tags && sailing.tags.length > 0) {
      setTags(sailing.tags);
    }
  }, [sailing]);

  const addTag = () => {
    const tagToAdd = newTag.trim().startsWith('#') ? newTag.trim() : `#${newTag.trim()}`;
    if (tagToAdd.length > 1 && !tags.includes(tagToAdd)) {
      setTags([...tags, tagToAdd]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const updateTag = (index: number, value: string) => {
    const newTags = [...tags];
    newTags[index] = value.startsWith('#') ? value : `#${value}`;
    setTags(newTags);
  };

  // Generate images mutation
  const generateImagesMutation = useMutation({
    mutationFn: async () => {
      if (!sailing) return;
      const res = await apiRequest('POST', `/api/admin/itineraries/${sailing.itineraryId}/generate-images`, {
        cruiseName: sailing.itinerary?.name,
        shipName: sailing.ship?.name,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratedImages(data.images || []);
      toast({
        title: 'Success',
        description: `${data.images?.length || 0}개의 이미지가 생성되었습니다! ${data.message || ''}`
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to generate images',
        variant: 'destructive'
      });
    }
  });

  // Generate detailed itinerary mutation
  const generateDetailsMutation = useMutation({
    mutationFn: async () => {
      if (!sailing) return;
      const res = await apiRequest('POST', `/api/admin/itineraries/${sailing.itineraryId}/generate-day-details`, {
        cruiseName: sailing.itinerary?.name,
      });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Success',
        description: '상세 일정과 이미지가 생성되었습니다!'
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
      // Force reload to see changes if needed, but invalidation should work
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to generate details',
        variant: 'destructive'
      });
    }
  });

  // Form setup
  const form = useForm({
    resolver: zodResolver(sailingEditFormSchema),
    defaultValues: useMemo(() => {
      if (sailing) {
        return {
          itineraryId: sailing.itineraryId,
          departureDate: sailing.departureDate?.split('T')[0],
          returnDate: sailing.returnDate?.split('T')[0],
          departurePortId: sailing.departurePortId,
          basePrice: sailing.basePrice,
          currency: sailing.currency,
          availableSlots: sailing.availableSlots?.toString(),
          isSpecialOffer: sailing.isSpecialOffer || false,
          isPromotion: sailing.isPromotion || false,
          discountPercentage: sailing.discountPercentage?.toString() || '',
        };
      }
      return {
        itineraryId: '',
        departureDate: '',
        returnDate: '',
        departurePortId: '',
        basePrice: '',
        currency: 'USD',
        availableSlots: '',
        isSpecialOffer: false,
        isPromotion: false,
        discountPercentage: '',
      };
    }, [sailing]),
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      // Filter out empty strings and convert types
      const payload: any = {
        availableSlots: data.availableSlots ? parseInt(data.availableSlots, 10) : 0,
        discountPercentage: data.discountPercentage ? parseInt(data.discountPercentage, 10) : 0,
        tags: tags,
        itinerary: {
          ...sailing?.itinerary,
          images: allImages.length > 0 ? allImages : sailing?.itinerary?.images
        }
      };

      // Only include non-empty fields
      if (data.itineraryId) payload.itineraryId = data.itineraryId;
      if (data.departureDate) payload.departureDate = data.departureDate;
      if (data.returnDate) payload.returnDate = data.returnDate;
      if (data.departurePortId) payload.departurePortId = data.departurePortId;
      if (data.basePrice) payload.basePrice = data.basePrice;
      if (data.currency) payload.currency = data.currency;
      if (typeof data.isSpecialOffer === 'boolean') payload.isSpecialOffer = data.isSpecialOffer;
      if (typeof data.isPromotion === 'boolean') payload.isPromotion = data.isPromotion;

      const response = await fetch(`/api/admin/sailings/${sailingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to update sailing');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sailings"] });
      toast({ description: "크루즈 상품 및 일정이 수정되었습니다." });
      // setLocation("/admin/sailings");
    },
    onError: (error: any) => {
      console.error("Update error:", error);
      toast({
        title: "수정 실패",
        description: error?.message || "수정 중 오류가 발생했습니다. 다시 시도해주세요.",
        variant: "destructive"
      });
    }
  });

  if (isLoading || !sailing) {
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
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => setLocation("/admin/sailings")}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              돌아가기
            </Button>
            <div className="flex items-center gap-2">
              <Anchor className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">크루즈 상품 및 일정 수정</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>{sailing.itinerary?.name}</CardTitle>
            {sailing.ship && (
              <p className="text-sm text-muted-foreground mt-2">선박: {sailing.ship.name}</p>
            )}
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => updateMutation.mutate(data))} className="space-y-6">
                <FormField
                  control={form.control}
                  name="departureDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>출발일</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-departure-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="returnDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>귀항일</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-return-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="basePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>기본요금</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} data-testid="input-price" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>통화</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-currency" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="availableSlots"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>예약 가능석</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-available-slots" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="discountPercentage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>할인율(%)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} data-testid="input-discount" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="isSpecialOffer"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-yellow-50">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base font-semibold text-yellow-800">
                          ⭐ 특별 할인 상품
                        </FormLabel>
                        <p className="text-sm text-yellow-600">
                          홈페이지 메인에 우선 표시됩니다
                        </p>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value || false}
                          onChange={field.onChange}
                          className="h-5 w-5 rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                          data-testid="checkbox-special-offer"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isPromotion"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-pink-50">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base font-semibold text-pink-800">
                          🔥 프로모션 상품
                        </FormLabel>
                        <p className="text-sm text-pink-600">
                          특가 및 프로모션 배지가 표시됩니다
                        </p>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value || false}
                          onChange={field.onChange}
                          className="h-5 w-5 rounded border-gray-300 text-pink-600 focus:ring-pink-500"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center gap-2">
                    <Tag className="w-5 h-5 text-primary" />
                    <span className="text-base font-semibold">배지 관리</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    상품에 표시될 태그를 추가하세요 (예: #인기, #가족여행, #2026년도)
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-1 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm"
                      >
                        <input
                          type="text"
                          value={tag}
                          onChange={(e) => updateTag(index, e.target.value)}
                          className="bg-transparent border-none outline-none w-auto min-w-[60px] max-w-[120px]"
                          style={{ width: `${Math.max(60, tag.length * 10)}px` }}
                        />
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="text-primary/60 hover:text-red-500 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="새 배지 입력..."
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={addTag} className="gap-1">
                      <Plus className="w-4 h-4" />
                      추가
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => generateImagesMutation.mutate()}
                      disabled={generateImagesMutation.isPending || !sailing}
                      data-testid="button-generate-images"
                    >
                      {generateImagesMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          이미지 생성 중...
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4 mr-2" />
                          AI로 이미지 생성 (3개)
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => generateDetailsMutation.mutate()}
                      disabled={generateDetailsMutation.isPending || !sailing}
                      data-testid="button-generate-details"
                    >
                      {generateDetailsMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          상세일정 생성 중...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          AI 상세일정 생성
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-primary" />
                      <FormLabel className="text-base font-semibold">상품 이미지 관리</FormLabel>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      {/* Image 1 */}
                      <div className="space-y-2">
                        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-2 border-dashed border-gray-300">
                          {imageUrl1 ? (
                            <>
                              <img src={imageUrl1} alt="이미지 1" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setImageUrl1("")}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                              <ImageIcon className="w-8 h-8" />
                              <span className="text-xs mt-1">이미지 1</span>
                            </div>
                          )}
                        </div>
                        <Input
                          placeholder="URL 입력..."
                          value={imageUrl1}
                          onChange={(e) => setImageUrl1(e.target.value)}
                          className="text-xs"
                        />
                      </div>

                      {/* Image 2 */}
                      <div className="space-y-2">
                        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-2 border-dashed border-gray-300">
                          {imageUrl2 ? (
                            <>
                              <img src={imageUrl2} alt="이미지 2" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setImageUrl2("")}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                              <ImageIcon className="w-8 h-8" />
                              <span className="text-xs mt-1">이미지 2</span>
                            </div>
                          )}
                        </div>
                        <Input
                          placeholder="URL 입력..."
                          value={imageUrl2}
                          onChange={(e) => setImageUrl2(e.target.value)}
                          className="text-xs"
                        />
                      </div>

                      {/* Image 3 */}
                      <div className="space-y-2">
                        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-2 border-dashed border-gray-300">
                          {imageUrl3 ? (
                            <>
                              <img src={imageUrl3} alt="이미지 3" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setImageUrl3("")}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                              <ImageIcon className="w-8 h-8" />
                              <span className="text-xs mt-1">이미지 3</span>
                            </div>
                          )}
                        </div>
                        <Input
                          placeholder="URL 입력..."
                          value={imageUrl3}
                          onChange={(e) => setImageUrl3(e.target.value)}
                          className="text-xs"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      이미지 URL을 직접 입력하거나 AI로 자동 생성할 수 있습니다. 이미지 삭제는 X 버튼을 클릭하세요.
                    </p>
                  </div>

                  {sailing?.itinerary && generatedImages.some(img => img) && (
                    <div className="space-y-2">
                      <FormLabel>AI 생성 이미지</FormLabel>
                      <div className="grid grid-cols-3 gap-2">
                        {generatedImages.filter(img => img).map((img, idx) => (
                          <div
                            key={idx}
                            className="aspect-video bg-muted rounded overflow-hidden border-2 border-primary/30 relative"
                            data-testid={`image-preview-${idx}`}
                          >
                            <img
                              src={img}
                              alt={`Generated image ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={updateMutation.isPending}
                      data-testid="button-submit"
                    >
                      {updateMutation.isPending ? "수정 중..." : "저장"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setLocation("/admin/sailings")}
                      data-testid="button-cancel"
                    >
                      취소
                    </Button>
                  </div>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
