import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/hooks/useI18n";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useLocation } from "wouter";
import Header from "@/components/header";
import HeroCarousel from "@/components/hero-carousel";
import FeaturedTrips from "@/components/featured-trips";
import PopularDestinationsSection from "@/components/popular-destinations-section";
import ThemeTravelSection from "@/components/theme-travel-section";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarDays, Ship, MapPin, CreditCard } from "lucide-react";

export default function Home() {
  const { user } = useAuth() as any;
  const [, setLocation] = useLocation();
  const { t, formatCurrency, currentLanguage, currentCurrency } = useI18n();
  const { translateCruiseData, translateUI } = useCruiseTranslations();
  
  const { data: userBookings = [], isLoading: bookingsLoading } = useQuery<any[]>({
    queryKey: ["/api/bookings"],
  });

  // Re-render when language or currency changes
  const dateFormatter = new Intl.DateTimeFormat(currentLanguage === 'zh-CN' ? 'zh-Hans' : currentLanguage === 'zh-TW' ? 'zh-Hant' : currentLanguage, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  return (
    <div key={`${currentLanguage}-${currentCurrency}`} className="min-h-screen bg-background">
      <Header />
      
      {/* Welcome Section */}
      {user && (
        <section className="py-6 sm:py-8 md:py-10 bg-gradient-to-r from-primary/10 to-secondary/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">
                {translateUI('다시 돌아오신 것을 환영합니다', 'Welcome Back')}, {(user as any)?.firstName || translateUI('여행자', 'Traveler')}님!
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {translateUI('다음 크루즈 모험을 준비하셨나요?', 'Ready for Your Next Cruise Adventure?')}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* My Bookings Section */}
      {user && (
        <section className="py-8 sm:py-10 md:py-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-bold">{translateUI('내 예약', 'My Bookings')}</h2>
              <Button variant="outline" asChild className="text-xs sm:text-sm w-full sm:w-auto">
                <a href="/search">{translateUI('새 크루즈 예약', 'Book New Cruise')}</a>
              </Button>
            </div>

            {bookingsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="h-3 bg-muted rounded"></div>
                        <div className="h-3 bg-muted rounded w-2/3"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : userBookings && userBookings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
                {userBookings.slice(0, 3).map((booking: any) => (
                  <Card key={`${booking.id}-${currentLanguage}-${currentCurrency}`} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <CardTitle className="text-lg">{translateCruiseData(booking.cruise.name)}</CardTitle>
                      <div className="text-sm text-muted-foreground">
                        {t('booking.reference', '예약번호')} #{booking.bookingReference}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2 text-sm">
                          <Ship className="w-4 h-4 text-primary" />
                          <span>{translateCruiseData(booking.cruise.cruiseLine)} - {translateCruiseData(booking.cruise.shipName)}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm">
                          <CalendarDays className="w-4 h-4 text-primary" />
                          <span>{dateFormatter.format(new Date(booking.cruise.departureDate))} - {dateFormatter.format(new Date(booking.cruise.returnDate))}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm">
                          <MapPin className="w-4 h-4 text-primary" />
                          <span>{translateCruiseData(booking.cruise.departurePort)}</span>
                        </div>
                        <div className="pt-2 border-t space-y-3">
                          {/* Price and Status */}
                          <div className="flex justify-between items-center">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                              booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {t(`booking.${booking.status}`, booking.status.charAt(0).toUpperCase() + booking.status.slice(1))}
                            </span>
                            <span className="font-semibold">{formatCurrency(booking.totalPrice, currentCurrency)}</span>
                          </div>

                          {/* Payment Button for Pending Bookings */}
                          {booking.status === 'pending' && (
                            <Button 
                              onClick={() => setLocation(`/payment?bookingId=${booking.id}`)}
                              className="w-full"
                              size="sm"
                              data-testid={`button-pay-booking-${booking.id}`}
                            >
                              <CreditCard className="w-4 h-4 mr-2" />
                              {translateUI('결제하기', 'Pay Now')}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Ship className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{translateUI('아직 예약이 없습니다', 'No Bookings Yet')}</h3>
                  <p className="text-muted-foreground mb-4">
                    {translateUI('꿈의 크루즈 휴가 계획을 시작해보세요', 'Start Planning Your Dream Cruise Vacation')}
                  </p>
                  <Button asChild>
                    <a href="/search">{translateUI('크루즈 둘러보기', 'Browse Cruises')}</a>
                  </Button>
                </CardContent>
              </Card>
            )}

            {userBookings && userBookings.length > 3 && (
              <div className="text-center mt-8">
                <Button variant="outline">{translateUI('모든 예약 보기', 'View All Bookings')}</Button>
              </div>
            )}
          </div>
        </section>
      )}

      <HeroCarousel />
      <FeaturedTrips />
      <PopularDestinationsSection />
      <ThemeTravelSection />
      <Footer />
    </div>
  );
}
