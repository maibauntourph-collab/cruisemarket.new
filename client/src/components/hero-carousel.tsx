import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { ResponsiveImage } from "@/utils/image";
import SearchForm from "./search-form";
import heroImage1 from "@assets/stock_images/massive_mega_cruise__4b963792.jpg";
import heroImage2 from "@assets/stock_images/massive_mega_cruise__7e039058.jpg";
import heroImage3 from "@assets/stock_images/massive_mega_cruise__6fcfa1c6.jpg";
import heroImage4 from "@assets/stock_images/giant_cruise_ship_ae_b5cb8c27.jpg";

const heroImages = [
  {
    url: heroImage1,
    alt: "25만톤급 메가 크루즈선"
  },
  {
    url: heroImage2,
    alt: "초대형 오아시스 클래스 크루즈"
  },
  {
    url: heroImage3,
    alt: "세계 최대 크루즈선"
  },
  {
    url: heroImage4,
    alt: "퀀텀 클래스 대형 크루즈"
  }
];

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { currentLanguage } = useI18n();
  const { translateUI } = useCruiseTranslations();
  const { getSetting } = useSiteSettings();

  const heroImageFromSettings = getSetting("hero_background_image");

  const displayImages = [
    {
      url: heroImageFromSettings || heroImages[0].url,
      alt: "Featured Cruise Ship"
    },
    ...heroImages.slice(1)
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % displayImages.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [displayImages.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % displayImages.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  return (
    <section className="relative h-[600px] sm:h-[700px] md:h-[750px] overflow-visible pb-32 sm:pb-40 md:pb-48" data-testid="hero-carousel">
      {/* Background Images */}
      {displayImages.map((image, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ${index === currentSlide ? 'opacity-100' : 'opacity-0'
            }`}
          data-testid={`hero-slide-${index}`}
        >
          <ResponsiveImage
            jpgSrc={image.url}
            alt={image.alt}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600/30 via-pink-500/20 to-orange-400/30"></div>
        </div>
      ))}

      {/* Content Overlay */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="text-center text-white px-4 max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold mb-4" data-testid="text-hero-title">
            {translateUI('여행을 시작하세요', 'Start Your Journey')}
          </h1>
          <p className="text-xl mb-8 opacity-90" data-testid="text-hero-subtitle">
            {translateUI('크루즈마켓과 함께 세상을 항해하세요', 'Navigate the World with CruiseMarket')}
          </p>

          <SearchForm />
        </div>
      </div>

      {/* Navigation Arrows */}
      <Button
        variant="ghost"
        size="lg"
        className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm z-10"
        onClick={prevSlide}
        data-testid="button-carousel-prev"
      >
        <ChevronLeft className="w-6 h-6" />
      </Button>

      <Button
        variant="ghost"
        size="lg"
        className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm z-10"
        onClick={nextSlide}
        data-testid="button-carousel-next"
      >
        <ChevronRight className="w-6 h-6" />
      </Button>

      {/* Slide Indicators */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
        {displayImages.map((_, index) => (
          <button
            key={index}
            className={`w-3 h-3 rounded-full transition-colors ${index === currentSlide ? 'bg-white' : 'bg-white/50'
              }`}
            onClick={() => setCurrentSlide(index)}
            data-testid={`carousel-indicator-${index}`}
          />
        ))}
      </div>
    </section>
  );
}
