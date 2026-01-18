import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import CruiseCard from "./cruise-card";
import { Calendar, Ship } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";

export default function FeaturedTrips() {
  const { currentLanguage, currentCurrency } = useI18n();
  const { translateUI } = useCruiseTranslations();
  const { data: featuredCruises, isLoading, error, isError } = useQuery({
    queryKey: ["/api/cruises/featured"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    refetchOnWindowFocus: false,
  });

  // Show only first 6 cruises on the main page
  const displayedCruises = Array.isArray(featuredCruises) 
    ? featuredCruises.slice(0, 6) 
    : [];

  return (
    <section className="py-16 bg-background" data-testid="featured-trips">
      <div key={`${currentLanguage}-${currentCurrency}`} className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-12" data-testid="text-featured-trips-title">
          {translateUI('추천 크루즈', 'Featured Cruises')}
        </h2>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="w-full h-48" />
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-8 w-20" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Ship className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">{translateUI('데이터 로드 오류', 'Error Loading Featured Cruises')}</h3>
              <p className="text-muted-foreground mb-4">
                {error?.message || translateUI('추천 크루즈를 불러올 수 없습니다. 나중에 다시 시도해주세요.', 'Unable to load featured cruises. Please try again later.')}
              </p>
              <Button asChild data-testid="button-browse-all-cruises">
                <a href="/search">{translateUI('모든 크루즈 둘러보기', 'Browse All Cruises')}</a>
              </Button>
            </CardContent>
          </Card>
        ) : displayedCruises && displayedCruises.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {displayedCruises.map((cruise: any) => (
                <CruiseCard key={`${cruise.id}-${currentLanguage}-${currentCurrency}`} cruise={cruise} featured />
              ))}
            </div>
            
            <div className="text-center mt-12">
              <Button 
                asChild
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 rounded-lg font-medium transition-colors"
                data-testid="button-view-all-featured"
              >
                <a href="/search?isSpecialOffer=true">{translateUI('모든 추천 크루즈 보기', 'View All Featured Cruises')}</a>
              </Button>
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Ship className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">{translateUI('추천 크루즈가 없습니다', 'No Featured Cruises Available')}</h3>
              <p className="text-muted-foreground mb-4">
                {translateUI('잠시 후 흥미진진한 크루즈 할인 및 특가 상품을 확인해주세요', 'Check back soon for exciting cruise discounts and special offers')}
              </p>
              <Button asChild data-testid="button-browse-all-cruises">
                <a href="/search">{translateUI('모든 크루즈 둘러보기', 'Browse All Cruises')}</a>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}
