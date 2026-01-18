import Header from "@/components/header";
import HeroCarousel from "@/components/hero-carousel";
import FeaturedTrips from "@/components/featured-trips";
import ThemeTravelSection from "@/components/theme-travel-section";
import PopularDestinationsSection from "@/components/popular-destinations-section";
import Footer from "@/components/footer";
import { ResponsiveImage } from "@/utils/image";
import cruiseShip1 from "@assets/stock_images/massive_mega_cruise__4f6cf54a.jpg";
import cruiseShip2 from "@assets/stock_images/giant_cruise_ship_ae_01808f2e.jpg";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <HeroCarousel />
      
      {/* Promotional Banners */}
      <section className="py-8 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative overflow-hidden rounded-xl group cursor-pointer">
              <ResponsiveImage 
                jpgSrc={cruiseShip1}
                alt="Oasis Class Mega Ship" 
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/80 to-transparent flex items-center">
                <div className="text-white p-6">
                  <h3 className="text-2xl font-bold mb-2">오아시스 오브 더 시즈</h3>
                  <p className="text-lg opacity-90">세계 최대 크루즈 25만톤급</p>
                  <button className="mt-3 bg-gradient-to-r from-white to-gray-100 text-blue-600 px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-2 border-white hover:border-blue-200">
                    지금 예약 →
                  </button>
                </div>
              </div>
            </div>
            
            <div className="relative overflow-hidden rounded-xl group cursor-pointer">
              <ResponsiveImage 
                jpgSrc={cruiseShip2}
                alt="Quantum Class Mega Ship" 
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-orange-600/80 to-transparent flex items-center">
                <div className="text-white p-6">
                  <h3 className="text-2xl font-bold mb-2">퀀텀 오브 더 시즈</h3>
                  <p className="text-lg opacity-90">최첨단 메가 크루즈 체험</p>
                  <button className="mt-3 bg-gradient-to-r from-white to-gray-100 text-orange-600 px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-2 border-white hover:border-orange-200">
                    지금 예약 →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FeaturedTrips />
      <ThemeTravelSection />
      <PopularDestinationsSection />
      <Footer />
    </div>
  );
}
