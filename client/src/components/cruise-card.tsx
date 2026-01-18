import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, MapPin, Clock, Coins, Ship, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { useI18n } from "@/hooks/useI18n";
import { ResponsiveImage, getWebPPath } from "@/utils/image";

interface CruiseCardProps {
  cruise: any;
  featured?: boolean;
}

export default function CruiseCard({ cruise, featured = false }: CruiseCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [, setLocation] = useLocation();
  const { translateCruiseData, translateUI } = useCruiseTranslations();
  const { formatCurrency, currentLanguage, currentCurrency } = useI18n();
  
  // Force re-render when language/currency changes
  const componentKey = `${cruise.id}-${currentLanguage}-${currentCurrency}`;
  
  // Map cruise data to component expectations with translations
  // Use useMemo to recalculate when language changes
  const translatedData = useMemo(() => {
    // Get English cruise line name (DB stores Korean, translate to English)
    const cruiseLineRaw = cruise.cruiseLine?.name || cruise.cruiseLine || 'Unknown Cruise Line';
    const cruiseLineEn = translateCruiseData(cruiseLineRaw) || cruiseLineRaw;
    
    // Get English ship name (DB stores Korean, translate to English)
    const shipNameRaw = cruise.ship?.name || cruise.shipName || 'Unknown Ship';
    const shipNameEn = translateCruiseData(shipNameRaw) || shipNameRaw;
    
    // Format ship name: English mode shows English only, Korean mode shows "English(Korean)"
    let displayShipName = shipNameEn;
    if (currentLanguage === 'ko' && shipNameRaw !== shipNameEn) {
      // In Korean mode, show English(Korean) format
      displayShipName = `${shipNameEn}(${shipNameRaw})`;
    }
    
    return {
      cruiseName: translateCruiseData(cruise.name) || 'Cruise',
      cruiseDescription: translateCruiseData(cruise.description || ''),
      cruiseLine: cruiseLineEn, // Always English (translate from DB Korean)
      shipName: displayShipName, // English or English(Korean) format
      departurePort: translateCruiseData(cruise.departurePort) || 'Unknown Port',
      translatedTags: (cruise.tags || []).map((tag: string) => translateCruiseData(tag) || tag),
    };
  }, [cruise, translateCruiseData, translateUI, currentLanguage]);

  const cruiseName = translatedData.cruiseName;
  const cruiseDescription = translatedData.cruiseDescription;
  const cruiseLine = translatedData.cruiseLine;
  const shipName = translatedData.shipName;
  const duration = cruise.duration || 0;
  const departurePort = translatedData.departurePort;
  const tags = translatedData.translatedTags;
  const departureDate = cruise.departureDate || new Date().toISOString();
  const returnDate = cruise.returnDate || new Date().toISOString();
  const basePrice = cruise.basePrice || '0';
  const currency = cruise.currency || 'USD';
  const isSpecialOffer = cruise.isSpecialOffer || false;
  const discountPercentage = cruise.discountPercentage || 0;
  const fallbackImage = 'https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250';
  const validImages = (cruise.images || []).filter((img: string) => img && img.trim() !== '');
  const images = validImages.length > 0 ? validImages.slice(0, 3) : [fallbackImage];
  const highlights = cruise.highlights || [];
  const availableSlots = cruise.availableSlots || 0;
  
  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };
  
  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const dateFormatter = new Intl.DateTimeFormat(currentLanguage === 'zh-CN' ? 'zh-Hans' : currentLanguage === 'zh-TW' ? 'zh-Hant' : currentLanguage, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  
  const currentImage = images[currentImageIndex];
  
  return (
    <Card 
      key={componentKey}
      className={`overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer ${
        featured ? 'border-secondary/20' : ''
      }`}
      onClick={() => setLocation(`/cruise/${cruise.id}`)}
      data-testid={`cruise-card-${cruise.id}`}
      style={{ position: 'relative' }}
    >
      {/* Simple Cruise Image */}
      <div style={{ position: 'relative', width: '100%', height: '192px', overflow: 'hidden', backgroundColor: '#e5e7eb' }}>
        <picture>
          <source srcSet={getWebPPath(currentImage)} type="image/webp" />
          <img
            src={currentImage}
            alt={cruiseName}
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
            onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250'; }}
            data-testid={`img-cruise-${cruise.id}`}
          />
        </picture>
      
        {/* Image Navigation - Only show if multiple images */}
        {images.length > 1 && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
            <button
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); prevImage(); }}
              style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'auto', background: 'rgba(0,0,0,0.5)', border: 'none', color: 'white', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
              data-testid={`button-prev-image-${cruise.id}`}
            >
              ‹
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); nextImage(); }}
              style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'auto', background: 'rgba(0,0,0,0.5)', border: 'none', color: 'white', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
              data-testid={`button-next-image-${cruise.id}`}
            >
              ›
            </button>
            
            {/* Image Indicators */}
            <div style={{ position: 'absolute', bottom: '8px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px', zIndex: 10 }}>
              {images.map((_: string, index: number) => (
                <button
                  key={index}
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); setCurrentImageIndex(index); }}
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: index === currentImageIndex ? 'white' : 'rgba(255,255,255,0.5)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                  data-testid={`indicator-${cruise.id}-${index}`}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Enhanced Overlay Badges */}
        <div style={{ position: 'absolute', top: '16px', left: '16px', display: 'flex', flexWrap: 'wrap', gap: '8px', zIndex: 20 }}>
          {isSpecialOffer && (
            <Badge className="bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-bold px-3 py-1.5 text-sm shadow-lg animate-pulse hover:animate-none transform hover:scale-110 transition-all duration-300 border-2 border-white" data-testid={`badge-special-offer-${cruise.id}`}>
              🔥 {translateUI('특가', 'Special Offer')}
            </Badge>
          )}
          {discountPercentage > 0 && (
            <Badge className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold px-3 py-1.5 text-sm shadow-lg animate-pulse hover:animate-none transform hover:scale-110 transition-all duration-300 border-2 border-white" data-testid={`badge-discount-${cruise.id}`}>
              💯 {discountPercentage}% OFF
            </Badge>
          )}
          {featured && (
            <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-bold px-3 py-1.5 text-sm shadow-lg transform hover:scale-110 transition-all duration-300 border-2 border-white animate-bounce hover:animate-none" data-testid={`badge-featured-${cruise.id}`}>
              ⭐ {translateUI('추천', 'Featured')}
            </Badge>
          )}
        </div>
        
        {/* Enhanced Available Slots */}
        <div style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 20 }}>
          <Badge 
            variant="secondary" 
            className={`font-bold px-3 py-1.5 text-sm shadow-lg border-2 border-white transform transition-all duration-300 ${
              availableSlots <= 50 
                ? 'bg-gradient-to-r from-red-500 to-pink-600 text-white animate-pulse hover:animate-none' 
                : availableSlots <= 100
                ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white'
                : 'bg-gradient-to-r from-green-500 to-teal-500 text-white'
            }`} 
            data-testid={`badge-slots-${cruise.id}`}
          >
            {availableSlots <= 50 ? '⚡' : availableSlots <= 100 ? '⚠️' : '✅'} {translateUI('남은 자리', 'Remaining Slots')} {availableSlots} {translateUI('석', 'seats')}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-6 flex flex-col h-full">
        {/* Cruise Title & Info */}
        <div className="mb-4">
          <h3 className="font-bold text-lg mb-2 line-clamp-2" data-testid={`text-cruise-name-${cruise.id}`}>
            {cruiseName}
          </h3>
          
          <div className="flex items-center space-x-4 text-sm text-muted-foreground mb-3">
            <div className="flex items-center space-x-1">
              <Ship className="w-4 h-4" />
              <span data-testid={`text-cruise-line-${cruise.id}`}>
                {cruiseLine} - {shipName}
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-1 text-sm text-muted-foreground mb-3">
            <MapPin className="w-4 h-4" />
            <span data-testid={`text-departure-port-${cruise.id}`}>
              {translateCruiseData(departurePort)} {translateUI('에서 출발', 'Departs')}
            </span>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-muted-foreground mb-3">
            <div className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span data-testid={`text-departure-date-${cruise.id}`}>
                {dateFormatter.format(new Date(departureDate))} - {dateFormatter.format(new Date(returnDate))}
              </span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span data-testid={`text-duration-${cruise.id}`}>
                {duration} {translateUI('박', 'nights')}
              </span>
            </div>
          </div>
        </div>
        
        {/* Description */}
        <p className="text-sm text-muted-foreground mb-4 line-clamp-3" data-testid={`text-description-${cruise.id}`}>
          {translateCruiseData(cruiseDescription)}
        </p>
        
        {/* Price & Points */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-1 text-sm text-secondary">
            <Coins className="w-4 h-4" />
            <span data-testid={`text-points-${cruise.id}`}>
              +{Math.floor(parseFloat(basePrice) / 10)} {translateUI('포인트 적립', 'points earned')}
            </span>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary" data-testid={`text-price-${cruise.id}`}>
              {formatCurrency(basePrice, currentCurrency)}
            </div>
            <div className="text-xs text-muted-foreground">{translateUI('1인당', 'per person')}</div>
            {duration > 0 && (
              <div className="text-xs mt-1 price-per-night-blink" data-testid={`text-price-per-day-${cruise.id}`}>
                {formatCurrency((parseFloat(basePrice) / duration).toString(), currentCurrency)} / {translateUI('1박당', 'per night')}
              </div>
            )}
          </div>
        </div>
        
        {/* Tags */}
        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4" data-testid={`tags-${cruise.id}`}>
            {tags.slice(0, 3).map((tag: string, index: number) => {
              // Explicitly translate tag (DB stores Korean, translate to current language)
              const tagRaw = tag;
              const displayTag = translateCruiseData(tagRaw) || tagRaw;
              return (
                <Badge 
                  key={index} 
                  variant="secondary" 
                  className="text-xs"
                  data-testid={`tag-${cruise.id}-${index}`}
                >
                  #{displayTag}
                </Badge>
              );
            })}
            {tags.length > 3 && (
              <Badge variant="secondary" className="text-xs" data-testid={`tag-more-${cruise.id}`}>
                +{tags.length - 3} {translateUI('개 더', 'more')}
              </Badge>
            )}
          </div>
        )}
        
        {/* Enhanced CTA Button */}
        <div className="mt-auto pt-4">
          <Button 
            className="w-full bg-gradient-to-r from-secondary to-primary hover:from-secondary/90 hover:to-primary/90 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300"
            onClick={(e) => {
              e.stopPropagation();
              setLocation(`/cruise/${cruise.id}`);
            }}
            data-testid={`button-view-details-${cruise.id}`}
          >
            {translateUI('자세히 보기 및 예약', 'View Details & Book')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
