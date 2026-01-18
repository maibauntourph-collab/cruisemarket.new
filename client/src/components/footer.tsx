import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { Moon, Facebook, Instagram, Twitter } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";

export default function Footer() {
  const { currentLanguage, currentCurrency } = useI18n();
  const { translateUI } = useCruiseTranslations();

  return (
    <footer key={`${currentLanguage}-${currentCurrency}`} className="bg-primary text-primary-foreground py-8 sm:py-10 md:py-12" data-testid="footer">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* Brand Section */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center space-x-2 mb-3 sm:mb-4">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center flex-shrink-0">
                <Moon className="text-primary text-xs sm:text-sm" />
              </div>
              <span className="text-lg sm:text-xl font-bold" data-testid="text-footer-brand">
                {translateUI('CruiseMarket', 'CruiseMarket')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-primary-foreground/80 mb-3 sm:mb-4" data-testid="text-footer-tagline">
              {translateUI('크루즈마켓과 함께 세상을 항해하세요', 'Navigate the World with CruiseMarket')}
            </p>
            <p className="text-xs text-primary-foreground/60" data-testid="text-footer-description">
              {translateUI('럭셔리 크루즈선을 타고 세상의 가장 아름다운 목적지를 경험해보세요', "Experience the world's most beautiful destinations")}
            </p>
          </div>
          
          {/* Services */}
          <div>
            <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base" data-testid="text-services-title">{translateUI('서비스', 'Services')}</h4>
            <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-primary-foreground/80">
              <li>
                <a 
                  href="/search?cruiseType=Ocean" 
                  className="hover:text-white transition-colors"
                  data-testid="link-ocean-cruises"
                >
                  {translateUI('오션 크루즈', 'Ocean Cruises')}
                </a>
              </li>
              <li>
                <a 
                  href="/search?cruiseType=River" 
                  className="hover:text-white transition-colors"
                  data-testid="link-river-cruises"
                >
                  {translateUI('리버 크루즈', 'River Cruises')}
                </a>
              </li>
              <li>
                <a 
                  href="/search?isSpecialOffer=true" 
                  className="hover:text-white transition-colors"
                  data-testid="link-special-offers"
                >
                  {translateUI('특가 상품', 'Special Offers')}
                </a>
              </li>
              <li>
                <a 
                  href="/group-bookings" 
                  className="hover:text-white transition-colors"
                  data-testid="link-group-bookings"
                >
                  {translateUI('단체 예약', 'Group Bookings')}
                </a>
              </li>
            </ul>
          </div>
          
          {/* Support */}
          <div>
            <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base" data-testid="text-support-title">{translateUI('고객지원', 'Support')}</h4>
            <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-primary-foreground/80">
              <li>
                <a 
                  href="/bookings" 
                  className="hover:text-white transition-colors"
                  data-testid="link-my-bookings"
                >
                  {translateUI('내 예약', 'My Bookings')}
                </a>
              </li>
              <li>
                <a 
                  href="/support" 
                  className="hover:text-white transition-colors"
                  data-testid="link-customer-service"
                >
                  {translateUI('고객 서비스', 'Customer Service')}
                </a>
              </li>
              <li>
                <a 
                  href="/faq" 
                  className="hover:text-white transition-colors"
                  data-testid="link-faq"
                >
                  {translateUI('자주 묻는 질문', 'FAQ')}
                </a>
              </li>
              <li>
                <a 
                  href="/contact" 
                  className="hover:text-white transition-colors"
                  data-testid="link-contact-us"
                >
                  {translateUI('문의하기', 'Contact')}
                </a>
              </li>
            </ul>
          </div>
          
          {/* Social Media */}
          <div>
            <h4 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base" data-testid="text-follow-us-title">{translateUI('팔로우', 'Follow Us')}</h4>
            <div className="flex gap-3 sm:gap-4">
              <a 
                href="https://facebook.com" 
                className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                data-testid="link-facebook"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a 
                href="https://instagram.com" 
                className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                data-testid="link-instagram"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a 
                href="https://twitter.com" 
                className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                data-testid="link-twitter"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
        
        {/* Copyright */}
        <div className="border-t border-primary-foreground/20 mt-6 sm:mt-8 pt-6 sm:pt-8 text-center text-xs sm:text-sm text-primary-foreground/60">
          <p data-testid="text-copyright" className="break-words">
            &copy; 2025 {translateUI('CruiseMarket', 'CruiseMarket')}. {translateUI('모든 권리 보유', 'All Rights Reserved')}. 
            <br className="sm:hidden" />
            <span className="hidden sm:inline"> | </span>
            <a href="/privacy" className="hover:text-primary-foreground/80">{translateUI('개인정보처리방침', 'Privacy Policy')}</a>
            <span className="hidden sm:inline"> | </span>
            <br className="sm:hidden" />
            <a href="/terms" className="hover:text-primary-foreground/80">{translateUI('이용약관', 'Terms')}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
