import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import CruiseCard from "@/components/cruise-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, Filter, SlidersHorizontal } from "lucide-react";
import type { CruiseSailing, CruiseLine } from "@shared/schema";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { useI18n } from "@/hooks/useI18n";

export default function CruiseSearch() {
  const [location] = useLocation();
  const { translateCruiseData } = useCruiseTranslations();
  const { t, currentLanguage, currentCurrency } = useI18n();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  
  const [searchParams, setSearchParams] = useState({
    destination: urlParams.get('destination') || '',
    region: urlParams.get('region') || '',
    cruiseType: urlParams.get('cruiseType') || 'Ocean',
    cruiseLineId: urlParams.get('cruiseLineId') || '',
    departureDate: urlParams.get('departureDate') || '',
    duration: urlParams.get('duration') || '',
    maxPrice: urlParams.get('maxPrice') || '',
    isSpecialOffer: urlParams.get('isSpecialOffer') === 'true',
    sortBy: 'departureDate',
    sortOrder: 'asc',
  });

  const [showFilters, setShowFilters] = useState(false);

  // Build query URL from search params
  const searchUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (searchParams.destination) params.append('destination', searchParams.destination);
    if (searchParams.region) params.append('region', searchParams.region);
    if (searchParams.cruiseType) params.append('cruiseType', searchParams.cruiseType);
    if (searchParams.cruiseLineId && searchParams.cruiseLineId !== 'any') params.append('cruiseLineId', searchParams.cruiseLineId);
    if (searchParams.departureDate) params.append('departureDate', searchParams.departureDate);
    if (searchParams.duration) params.append('duration', searchParams.duration);
    if (searchParams.maxPrice) params.append('maxPrice', searchParams.maxPrice);
    if (searchParams.isSpecialOffer) params.append('isSpecialOffer', 'true');
    params.append('sortBy', searchParams.sortBy);
    params.append('sortOrder', searchParams.sortOrder);
    const queryString = params.toString();
    return `/api/cruises/search${queryString ? '?' + queryString : ''}`;
  }, [searchParams]);

  const { data: cruises = [], isLoading: cruisesLoading } = useQuery<any[]>({
    queryKey: [searchUrl],
  });

  const { data: cruiseLines = [] } = useQuery<CruiseLine[]>({
    queryKey: ["/api/cruise-lines"],
  });

  const { data: regions = [] } = useQuery<string[]>({
    queryKey: ["/api/regions"],
  });

  const handleSearchParamChange = (key: string, value: any) => {
    setSearchParams(prev => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    // Trigger search by updating query key
    setSearchParams(prev => ({ ...prev }));
  };

  return (
    <div key={`${currentLanguage}-${currentCurrency}`} className="min-h-screen bg-background">
      <Header />
      
      {/* Search Header */}
      <section className="bg-primary text-primary-foreground py-4 sm:py-6 md:py-8">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6">
          <h1 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4 md:mb-6">{t('search.find-perfect-cruise', '완벽한 크루즈를 찾아보세요')}</h1>
          
          {/* Quick Search Bar */}
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-4 md:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
                <div>
                  <Label htmlFor="destination" className="text-xs sm:text-sm font-medium">{t('search.destination', '목적지')}</Label>
                  <Input
                    id="destination"
                    placeholder={t('search.all-destinations', '모든 목적지')}
                    value={searchParams.destination}
                    onChange={(e) => handleSearchParamChange('destination', e.target.value)}
                    className="text-xs sm:text-sm"
                    data-testid="input-destination"
                  />
                </div>
                
                <div>
                  <Label htmlFor="cruise-type" className="text-xs sm:text-sm font-medium">{t('search.cruise-type', '크루즈 타입')}</Label>
                  <Select 
                    value={searchParams.cruiseType} 
                    onValueChange={(value) => handleSearchParamChange('cruiseType', value)}
                  >
                    <SelectTrigger data-testid="select-cruise-type" className="text-xs sm:text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ocean" data-testid="option-ocean">{t('nav.ocean-cruise', '오션 크루즈')}</SelectItem>
                      <SelectItem value="River" data-testid="option-river">{t('nav.river-cruise', '리버 크루즈')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="departure-date" className="text-xs sm:text-sm font-medium">{t('search.sailing-dates', '출항일')}</Label>
                  <Input
                    id="departure-date"
                    type="date"
                    value={searchParams.departureDate}
                    onChange={(e) => handleSearchParamChange('departureDate', e.target.value)}
                    className="text-xs sm:text-sm"
                    data-testid="input-departure-date"
                  />
                </div>
                
                <div>
                  <Label htmlFor="duration" className="text-xs sm:text-sm font-medium">{t('search.duration-nights', '기간 (박)')}</Label>
                  <Input
                    id="duration"
                    type="number"
                    placeholder={t('search.all-durations', '모든 기간')}
                    value={searchParams.duration}
                    onChange={(e) => handleSearchParamChange('duration', e.target.value)}
                    className="text-xs sm:text-sm"
                    data-testid="input-duration"
                  />
                </div>
                
                <div className="flex items-end">
                  <Button onClick={handleSearch} className="w-full text-xs sm:text-sm" data-testid="button-search">
                    <Filter className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">{t('search.search-button', '검색')}</span>
                    <span className="sm:hidden">검색</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-6 sm:py-8 pb-12 sm:pb-16 md:pb-20">
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 md:gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-80">
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">{t('search.filters', '필터')}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="lg:hidden"
                    data-testid="button-toggle-filters"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className={`space-y-6 ${showFilters ? 'block' : 'hidden lg:block'}`}>
                  {/* Region Filter */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">{t('search.region', '지역')}</Label>
                    <Select 
                      value={searchParams.region} 
                      onValueChange={(value) => handleSearchParamChange('region', value)}
                    >
                      <SelectTrigger data-testid="select-region">
                        <SelectValue placeholder={t('search.all-regions', '모든 지역')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any" data-testid="option-any-region">{t('search.all-regions', '모든 지역')}</SelectItem>
                        {regions.map((region: string) => (
                          <SelectItem key={region} value={region} data-testid={`option-region-${region}`}>
                            {region}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Cruise Line Filter */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">{t('search.cruise-line', '크루즈 라인')}</Label>
                    <Select 
                      value={searchParams.cruiseLineId} 
                      onValueChange={(value) => handleSearchParamChange('cruiseLineId', value)}
                    >
                      <SelectTrigger data-testid="select-cruise-line">
                        <SelectValue placeholder={t('search.all-cruise-lines', '모든 크루즈 라인')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any" data-testid="option-any-cruise-line">{t('search.all-cruise-lines', '모든 크루즈 라인')}</SelectItem>
                        {cruiseLines.map((line: CruiseLine) => (
                          <SelectItem key={line.id} value={line.id} data-testid={`option-cruise-line-${line.code}`}>
                            {line.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Max Price Filter */}
                  <div>
                    <Label htmlFor="max-price" className="text-sm font-medium mb-2 block">{t('search.max-price', '최대 가격 (KRW)')}</Label>
                    <Input
                      id="max-price"
                      type="number"
                      placeholder={t('search.all-prices', '모든 가격')}
                      value={searchParams.maxPrice}
                      onChange={(e) => handleSearchParamChange('maxPrice', e.target.value)}
                      data-testid="input-max-price"
                    />
                  </div>

                  {/* Special Offers */}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="special-offers"
                      checked={searchParams.isSpecialOffer}
                      onCheckedChange={(checked) => handleSearchParamChange('isSpecialOffer', checked)}
                      data-testid="checkbox-special-offers"
                    />
                    <Label htmlFor="special-offers" className="text-sm font-medium">
                      {t('search.special-offers-only', '특가 상품만')}
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results */}
          <div className="flex-1">
            {/* Results Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">{t('search.search-results', '검색 결과')}</h2>
                {cruises.length > 0 && (
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('search.cruises-found', `총 ${cruises.length}개의 크루즈를 찾았습니다`)}
                  </p>
                )}
              </div>
              
              {/* Sort Options */}
              <div className="flex items-center space-x-2">
                <Label className="text-xs sm:text-sm whitespace-nowrap">{t('search.sort', '정렬:')}</Label>
                <Select 
                  value={`${searchParams.sortBy}-${searchParams.sortOrder}`}
                  onValueChange={(value) => {
                    const [sortBy, sortOrder] = value.split('-');
                    handleSearchParamChange('sortBy', sortBy);
                    handleSearchParamChange('sortOrder', sortOrder);
                  }}
                >
                  <SelectTrigger className="w-40 sm:w-48 text-xs sm:text-sm" data-testid="select-sort">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="departureDate-asc" data-testid="option-sort-date-asc">{t('search.sort-date-asc', '출항일 (빠른 순)')}</SelectItem>
                    <SelectItem value="departureDate-desc" data-testid="option-sort-date-desc">{t('search.sort-date-desc', '출항일 (늦은 순)')}</SelectItem>
                    <SelectItem value="price-asc" data-testid="option-sort-price-asc">{t('search.sort-price-asc', '가격 (저렴한 순)')}</SelectItem>
                    <SelectItem value="price-desc" data-testid="option-sort-price-desc">{t('search.sort-price-desc', '가격 (비싼 순)')}</SelectItem>
                    <SelectItem value="duration-asc" data-testid="option-sort-duration-asc">{t('search.sort-duration-asc', '기간 (짧은 순)')}</SelectItem>
                    <SelectItem value="duration-desc" data-testid="option-sort-duration-desc">{t('search.sort-duration-desc', '기간 (긴 순)')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Loading State */}
            {cruisesLoading && (
              <div className="grid grid-cols-1 gap-3 sm:gap-4 md:gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-3 sm:p-4 md:p-6">
                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                        <div className="w-full sm:w-40 md:w-48 h-32 bg-muted rounded flex-shrink-0"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-3/4"></div>
                          <div className="h-3 bg-muted rounded w-1/2"></div>
                          <div className="h-3 bg-muted rounded w-2/3"></div>
                          <div className="h-3 bg-muted rounded w-1/3"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Cruise Results */}
            {cruises.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:gap-4 md:gap-6">
                {cruises.map((cruise: any) => (
                  <CruiseCard key={`${cruise.id}-${currentLanguage}-${currentCurrency}`} cruise={cruise} />
                ))}
              </div>
            ) : !cruisesLoading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{t('search.no-cruises-found', '크루즈를 찾을 수 없습니다')}</h3>
                  <p className="text-muted-foreground mb-4">
                    {t('search.adjust-filters', '검색 조건을 조정해서 다시 시도해보세요')}
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setSearchParams({
                      destination: '',
                      region: '',
                      cruiseType: 'Ocean',
                      cruiseLineId: '',
                      departureDate: '',
                      duration: '',
                      maxPrice: '',
                      isSpecialOffer: false,
                      sortBy: 'departureDate',
                      sortOrder: 'asc',
                    })}
                    data-testid="button-clear-filters"
                  >
                    {t('search.clear-all-filters', '모든 필터 지우기')}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
