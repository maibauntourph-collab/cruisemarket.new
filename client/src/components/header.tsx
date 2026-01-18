import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/hooks/useI18n";
import { useCruiseTranslations } from "@/hooks/useCruiseTranslations";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Moon, Globe, Menu, User, LogOut, Settings, BookOpen } from "lucide-react";
import LanguageSelector from "./language-selector";
import CurrencySelector from "./currency-selector";

export default function Header() {
  const { isAuthenticated, user } = useAuth() as any;
  const { currentLanguage, currentCurrency } = useI18n();
  const { translateUI } = useCruiseTranslations();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = useMemo(() => [
    { href: "/search?cruiseType=Ocean", label: translateUI('오션 크루즈', 'Ocean Cruises') },
    { href: "/search?cruiseType=River", label: translateUI('리버 크루즈', 'River Cruises') },
    { href: "/search?isSpecialOffer=true", label: translateUI('특가 상품', 'Special Offers') },
    { href: "/bookings", label: translateUI('내 예약관리', 'My Booking Management') },
    { href: "/blog", label: translateUI('블로그', 'Blog') },
  ], [currentLanguage]);

  return (
    <header className="bg-white dark:bg-slate-950 shadow-sm border-b border-border sticky top-0 z-50" data-testid="header">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* Logo */}
          <a href="/" className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0" data-testid="link-logo">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
              <Moon className="text-white text-xs sm:text-sm" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-primary hidden xs:inline">크루즈마켓</span>
            <span className="text-xs sm:text-sm text-muted-foreground hidden sm:inline">(CruiseMarket)</span>
          </a>
          
          {/* Desktop Navigation - Show all items */}
          <nav className="hidden lg:flex items-center space-x-6 2xl:space-x-8" data-testid="nav-desktop">
            {navItems.map((item) => (
              <a 
                key={item.href}
                href={item.href} 
                className="text-sm font-medium text-foreground dark:text-slate-200 px-3 py-1.5 rounded-full hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white hover:scale-105 shadow-sm hover:shadow-md transition-all duration-200"
                data-testid={`link-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          
          {/* Right Side Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
            {/* Language & Currency - Hidden on Mobile */}
            <div className="hidden lg:flex items-center space-x-2">
              <LanguageSelector />
              <CurrencySelector />
            </div>
            
            {/* Auth Section - Desktop */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full flex-shrink-0 hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white transition-all duration-200" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8 sm:h-9 sm:w-9">
                      <AvatarImage src={user?.profileImageUrl} alt={user?.firstName || 'User'} />
                      <AvatarFallback className="text-xs sm:text-sm font-semibold bg-slate-200 dark:bg-slate-700 text-foreground dark:text-slate-200 group-hover:bg-primary group-hover:text-white">
                        {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-48 sm:w-56" align="end" forceMount>
                  <div className="flex flex-col space-y-1 p-2">
                    <p className="text-xs sm:text-sm font-medium leading-none" data-testid="text-user-name">
                      {user?.firstName && user?.lastName 
                        ? `${user.firstName} ${user.lastName}`
                        : user?.email || 'User'
                      }
                    </p>
                    <p className="text-xs leading-none text-muted-foreground" data-testid="text-user-email">
                      {user?.email}
                    </p>
                  </div>
                  <DropdownMenuItem asChild>
                    <a href="/bookings" className="cursor-pointer text-sm" data-testid="link-my-bookings">
                      <BookOpen className="mr-2 h-4 w-4" />
                      <span>{translateUI('내 예약', 'My Bookings')}</span>
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/profile" className="cursor-pointer text-sm" data-testid="link-profile">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>{translateUI('프로필', 'Profile')}</span>
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/api/logout" className="cursor-pointer text-sm" data-testid="link-logout">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>{translateUI('로그아웃', 'Logout')}</span>
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden sm:flex items-center space-x-1">
                <Button variant="ghost" size="sm" asChild data-testid="button-login">
                  <a href="/api/login" className="text-xs sm:text-sm">
                    {translateUI('로그인', 'Login')}
                  </a>
                </Button>
                <Button size="sm" asChild data-testid="button-signup">
                  <a href="/api/login" className="text-xs sm:text-sm">{translateUI('회원가입', 'Sign Up')}</a>
                </Button>
              </div>
            )}
            
            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="lg:hidden p-2" data-testid="button-mobile-menu">
                  <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 sm:w-80">
                <div className="flex flex-col space-y-4 mt-4">
                  {/* Mobile Navigation */}
                  <nav className="flex flex-col space-y-2" data-testid="nav-mobile">
                    {navItems.map((item) => (
                      <a 
                        key={item.href}
                        href={item.href} 
                        className="text-sm font-medium text-foreground dark:text-slate-200 px-3 py-2 rounded-md hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white transition-all duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid={`link-mobile-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {item.label}
                      </a>
                    ))}
                  </nav>
                  
                  {/* Mobile Controls */}
                  <div className="border-t pt-4 space-y-3">
                    <div className="space-y-3">
                      <LanguageSelector />
                      <CurrencySelector />
                    </div>
                    
                    <a 
                      href="/support" 
                      className="block text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-md hover:bg-muted transition-colors"
                      data-testid="link-mobile-support"
                    >
                      Support
                    </a>
                    
                    {!isAuthenticated && (
                      <div className="space-y-2 pt-2">
                        <Button variant="outline" asChild className="w-full text-sm" data-testid="button-mobile-login">
                          <a href="/api/login">{translateUI('로그인', 'Login')}</a>
                        </Button>
                        <Button asChild className="w-full text-sm" data-testid="button-mobile-signup">
                          <a href="/api/login">{translateUI('회원가입', 'Sign Up')}</a>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
