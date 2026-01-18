import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Star, Anchor, ArrowRight, Calendar, Users } from "lucide-react";
import { useLocation } from "wouter";
import { ResponsiveImage } from "@/utils/image";
import cruiseImg1 from "@assets/stock_images/massive_mega_cruise__20096183.jpg";
import cruiseImg2 from "@assets/stock_images/massive_mega_cruise__4f6cf54a.jpg";
import cruiseImg3 from "@assets/stock_images/giant_cruise_ship_ae_01808f2e.jpg";
import cruiseImg4 from "@assets/stock_images/luxury_cruise_ship_s_5865bc6d.jpg";
import cruiseImg5 from "@assets/stock_images/cruise_ship_deck_poo_35d56aa7.jpg";
import cruiseImg6 from "@assets/stock_images/cruise_ship_deck_poo_a5062ad7.jpg";

const popularDestinations = [
  {
    id: "mediterranean",
    name: "지중해",
    country: "유럽",
    image: cruiseImg1,
    cruises: 15,
    startingPrice: "₩980,000",
    rating: 4.8,
    badge: "🌟 인기 1위",
    highlights: ["산토리니", "바르셀로나", "로마"],
    season: "3월-10월",
    description: "아름다운 지중해의 보석 같은 도시들을 둘러보세요"
  },
  {
    id: "caribbean",
    name: "카리브해",
    country: "중남미",
    image: cruiseImg2,
    cruises: 12,
    startingPrice: "₩1,200,000",
    rating: 4.9,
    badge: "🏝️ 휴양지",
    highlights: ["바하마", "자메이카", "바베이도스"],
    season: "연중",
    description: "에메랄드빛 바다와 하얀 모래사장의 천국"
  },
  {
    id: "northern-europe",
    name: "북유럽",
    country: "유럽",
    image: cruiseImg3,
    cruises: 8,
    startingPrice: "₩1,500,000",
    rating: 4.7,
    badge: "❄️ 피오르드",
    highlights: ["노르웨이", "덴마크", "스웨덴"],
    season: "5월-9월",
    description: "장엄한 피오르드와 북극의 신비로운 자연"
  },
  {
    id: "asia",
    name: "동남아시아",
    country: "아시아",
    image: cruiseImg4,
    cruises: 10,
    startingPrice: "₩750,000",
    rating: 4.6,
    badge: "🌺 이국적",
    highlights: ["싱가포르", "태국", "베트남"],
    season: "11월-3월",
    description: "다채로운 문화와 열대의 아름다운 자연"
  },
  {
    id: "alaska",
    name: "알래스카",
    country: "북미",
    image: cruiseImg5,
    cruises: 6,
    startingPrice: "₩1,800,000",
    rating: 4.8,
    badge: "🐻 야생",
    highlights: ["앵커리지", "주노", "케치칸"],
    season: "5월-9월",
    description: "야생동물과 빙하의 장관을 만나보세요"
  },
  {
    id: "baltic",
    name: "발트해",
    country: "유럽",
    image: cruiseImg6,
    cruises: 7,
    startingPrice: "₩1,300,000",
    rating: 4.5,
    badge: "🏰 역사",
    highlights: ["스톡홀름", "헬싱키", "상트페테르부르크"],
    season: "5월-9월",
    description: "역사와 문화가 살아 숨쉬는 북유럽의 보석"
  }
];

export default function PopularDestinationsSection() {
  const [, setLocation] = useLocation();

  return (
    <section className="py-16 bg-gradient-to-b from-white to-slate-50">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <MapPin className="w-6 h-6 text-primary fill-primary" />
            <h2 className="text-3xl font-bold text-gray-900">인기 크루즈 도시</h2>
            <MapPin className="w-6 h-6 text-primary fill-primary" />
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            전 세계에서 가장 아름다운 크루즈 도시들을 만나보세요
          </p>
        </div>

        {/* Destinations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {popularDestinations.map((destination) => (
            <Card 
              key={destination.id} 
              className="group overflow-hidden hover:shadow-2xl transition-all duration-500 border-0 bg-white transform hover:-translate-y-2"
              data-testid={`destination-card-${destination.id}`}
            >
              <div className="relative">
                <ResponsiveImage
                  jpgSrc={destination.image}
                  alt={destination.name}
                  className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-700"
                  data-testid={`destination-image-${destination.id}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                {/* Badge */}
                <Badge 
                  className="absolute top-4 right-4 bg-gradient-to-r from-primary to-secondary text-white border-0 shadow-lg"
                  data-testid={`destination-badge-${destination.id}`}
                >
                  {destination.badge}
                </Badge>
                
                {/* Rating */}
                <div className="absolute top-4 left-4 flex items-center gap-1 bg-white/90 px-2 py-1 rounded-full">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  <span className="text-sm font-semibold text-gray-900">{destination.rating}</span>
                </div>
                
                {/* Destination Info Overlay */}
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-2xl font-bold text-white mb-1">
                    {destination.name}
                  </h3>
                  <p className="text-white/90 text-sm">
                    {destination.country}
                  </p>
                </div>
              </div>
              
              <CardContent className="p-6">
                <p className="text-gray-600 text-sm mb-4">
                  {destination.description}
                </p>
                
                {/* Highlights */}
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">주요 도시</h4>
                  <div className="flex flex-wrap gap-2">
                    {destination.highlights.map((highlight, index) => (
                      <span 
                        key={index} 
                        className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full"
                      >
                        {highlight}
                      </span>
                    ))}
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Anchor className="w-4 h-4 text-primary" />
                    <span className="text-gray-600">{destination.cruises}개 크루즈</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-gray-600">{destination.season}</span>
                  </div>
                </div>
                
                {/* Price */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-sm text-gray-500">최저가</span>
                    <div className="text-xl font-bold text-primary">
                      {destination.startingPrice}
                    </div>
                  </div>
                </div>
                
                <Button 
                  className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 group/btn"
                  onClick={() => setLocation(`/search?destination=${destination.id}`)}
                  data-testid={`button-destination-${destination.id}`}
                >
                  크루즈 둘러보기
                  <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {/* View All Button */}
        <div className="text-center mt-12">
          <Button 
            size="lg"
            className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold px-8 py-3 shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => setLocation('/search')}
            data-testid="button-view-all-destinations"
          >
            모든 크루즈 도시 보기
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </section>
  );
}