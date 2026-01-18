import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Save, ImageIcon, ArrowLeft } from "lucide-react";

export default function AdminSettings() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const { isAdmin, isLoading } = useAdmin();
    const { settings, updateSetting, isLoading: isSettingsLoading } = useSiteSettings();

    const [heroImage, setHeroImage] = useState("");

    useEffect(() => {
        if (settings) {
            const heroBg = settings.find(s => s.key === "hero_background_image");
            if (heroBg) {
                setHeroImage(heroBg.value);
            }
        }
    }, [settings]);

    // Redirect to admin login if not authenticated
    useEffect(() => {
        if (!isLoading && !isAdmin) {
            setLocation("/admin/login");
        }
    }, [isAdmin, isLoading, setLocation]);

    const handleSaveHeroImage = async () => {
        if (!heroImage.trim()) {
            toast({
                title: "오류",
                description: "이미지 URL을 입력해주세요.",
                variant: "destructive",
            });
            return;
        }

        try {
            await updateSetting({ key: "hero_background_image", value: heroImage });
        } catch (error) {
            // Error handling is done in the hook
        }
    };

    if (isLoading || isSettingsLoading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!isAdmin) {
        return null;
    }

    return (
        <div className="min-h-screen bg-background pb-20">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-30">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Button variant="ghost" size="icon" onClick={() => setLocation("/admin")}>
                                <ArrowLeft className="w-5 h-5" />
                            </Button>
                            <Shield className="w-6 h-6 text-primary" />
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">시스템 설정</h1>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            {/* Additional header actions if needed */}
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-8">
                <div className="grid gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ImageIcon className="w-5 h-5" />
                                메인 히어로 이미지 설정
                            </CardTitle>
                            <CardDescription>
                                홈페이지 메인 상단에 표시될 배경 이미지를 설정합니다.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="grid w-full items-center gap-1.5">
                                    <Label htmlFor="hero-image">이미지 URL</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="hero-image"
                                            placeholder="https://example.com/image.jpg"
                                            value={heroImage}
                                            onChange={(e) => setHeroImage(e.target.value)}
                                        />
                                        <Button onClick={handleSaveHeroImage}>
                                            <Save className="w-4 h-4 mr-2" />
                                            저장
                                        </Button>
                                    </div>
                                </div>

                                {heroImage && (
                                    <div className="mt-4">
                                        <Label className="mb-2 block">미리보기</Label>
                                        <div className="relative w-full h-[200px] rounded-lg overflow-hidden border">
                                            <img
                                                src={heroImage}
                                                alt="Hero Preview"
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).src = "https://placehold.co/600x400?text=Invalid+Image+URL";
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
