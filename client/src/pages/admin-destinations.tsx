import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin } from "lucide-react";

export default function AdminDestinations() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();

  const { data: destinations = [] } = useQuery({
    queryKey: ["/api/admin/destinations"],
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
              <MapPin className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">목적지 관리</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.map((destination: any) => (
            <Card key={destination.id} data-testid={`destination-card-${destination.id}`}>
              <CardHeader>
                <CardTitle className="text-lg">{destination.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {destination.region && (
                  <div>
                    <p className="text-sm text-muted-foreground">지역</p>
                    <p className="font-semibold">{destination.region}</p>
                  </div>
                )}
                {destination.country && (
                  <div>
                    <p className="text-sm text-muted-foreground">국가</p>
                    <p className="font-semibold">{destination.country}</p>
                  </div>
                )}
                {destination.description && (
                  <div>
                    <p className="text-sm text-muted-foreground">설명</p>
                    <p className="text-sm">{destination.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {destinations.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">등록된 목적지가 없습니다.</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
