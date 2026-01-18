import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Compass, Heart, Crown, Sunset, Star, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { ResponsiveImage } from "@/utils/image";
import megaCruise1 from "@assets/stock_images/massive_mega_cruise__4b963792.jpg";
import megaCruise2 from "@assets/stock_images/massive_mega_cruise__7e039058.jpg";
import megaCruise3 from "@assets/stock_images/massive_mega_cruise__6fcfa1c6.jpg";
import megaCruise4 from "@assets/stock_images/giant_cruise_ship_ae_595cc13e.jpg";

const themeTravel = [
  {
    id: "luxury",
    icon: Crown,
    title: "럭셔리 크루즈",
    description: "최고급 시설과 서비스를 경험하세요",
    image: megaCruise1,
    price: "₩2,500,000~",
    badge: "🏆 VIP 전용",
    features: ["스위트룸", "전용 집사", "미슐랭 레스토랑"]
  },
  {
    id: "romance",
    icon: Heart,
    title: "로맨틱 커플 크루즈",
    description: "사랑하는 사람과 특별한 추억을 만드세요",
    image: megaCruise2,
    price: "₩1,200,000~",
    badge: "💕 커플 특가",
    features: ["커플 스위트", "로맨틱 디너", "선셋 라운지"]
  },
  {
    id: "family",
    icon: Compass,
    title: "가족 여행 크루즈",
    description: "온 가족이 함께 즐길 수 있는 완벽한 여행",
    image: megaCruise3,
    price: "₩800,000~",
    badge: "👨‍👩‍👧‍👦 가족 패키지",
    features: ["키즈 클럽", "가족 객실", "어린이 수영장"]
  },
  {
    id: "adventure",
    icon: Sunset,
    title: "모험 테마 크루즈",
    description: "스릴 넘치는 액티비티와 탐험을 경험하세요",
    image: megaCruise4,
    price: "₩1,500,000~",
    badge: "⚡ 어드벤처",
    features: ["스카이다이빙", "수상스포츠", "탐험 투어"]
  },
];

export default function ThemeTravelSection() {
  const [, setLocation] = useLocation();

  return (
    <section className="py-16 bg-gradient-to-b from-slate-50 to-white">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Star className="w-6 h-6 text-primary fill-primary" />
            <h2 className="text-3xl font-bold text-gray-900">테마별 추천 크루즈</h2>
            <Star className="w-6 h-6 text-primary fill-primary" />
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            당신의 취향에 맞는 특별한 크루즈 여행을 찾아보세요
          </p>
        </div>

        {/* Theme Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {themeTravel.map((theme) => {
            const IconComponent = theme.icon;
            return (
              <Card 
                key={theme.id} 
                className="group overflow-hidden hover:shadow-2xl transition-all duration-300 border-0 bg-white"
                data-testid={`theme-card-${theme.id}`}
              >
                <div className="relative">
                  <ResponsiveImage
                    jpgSrc={theme.image}
                    alt={theme.title}
                    className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                    data-testid={`theme-image-${theme.id}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  
                  {/* Badge */}
                  <Badge 
                    className="absolute top-3 right-3 bg-gradient-to-r from-primary to-secondary text-white border-0 shadow-lg animate-pulse"
                    data-testid={`theme-badge-${theme.id}`}
                  >
                    {theme.badge}
                  </Badge>
                  
                  {/* Icon */}
                  <div className="absolute top-3 left-3 p-2 bg-white/90 rounded-full">
                    <IconComponent className="w-5 h-5 text-primary" />
                  </div>
                  
                  {/* Price */}
                  <div className="absolute bottom-3 left-3">
                    <span className="text-white font-bold text-lg drop-shadow-lg">
                      {theme.price}
                    </span>
                  </div>
                </div>
                
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold mb-2 text-gray-900">
                    {theme.title}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {theme.description}
                  </p>
                  
                  {/* Features */}
                  <div className="space-y-2 mb-4">
                    {theme.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full"></div>
                        <span className="text-sm text-gray-600">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 group/btn"
                    onClick={() => setLocation(`/search?theme=${theme.id}`)}
                    data-testid={`button-theme-${theme.id}`}
                  >
                    자세히 보기
                    <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
        
        {/* View All Button */}
        <div className="text-center mt-12">
          <Button 
            size="lg"
            className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold px-8 py-3 shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => setLocation('/search')}
            data-testid="button-view-all-themes"
          >
            모든 테마 크루즈 보기
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </section>
  );
}