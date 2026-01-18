import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { DollarSign, ChevronDown } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";

const currencies = [
  // Cryptocurrencies (Top)
  { code: 'BTC', symbol: '₿', name: 'Bitcoin', category: 'Crypto' },
  { code: 'USDC', symbol: 'USDC', name: 'USD Coin (Stablecoin)', category: 'Crypto' },
  { code: 'USDT', symbol: 'USDT', name: 'Tether (Stablecoin)', category: 'Crypto' },
  { code: 'DAI', symbol: 'DAI', name: 'DAI (Stablecoin)', category: 'Crypto' },
  
  // Fiat currencies
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'KRW', symbol: '₩', name: 'Korean Won' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
  { code: 'TWD', symbol: 'NT$', name: 'Taiwan Dollar' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah' },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong' },
  { code: 'THB', symbol: '฿', name: 'Thai Baht' },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona' },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone' },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
  { code: 'MXN', symbol: '$', name: 'Mexican Peso' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira' },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble' },
  { code: 'PLN', symbol: 'zł', name: 'Polish Zloty' },
  { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna' },
  { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint' },
  { code: 'RON', symbol: 'lei', name: 'Romanian Leu' },
  { code: 'BGN', symbol: 'лв', name: 'Bulgarian Lev' },
  { code: 'HRK', symbol: 'kn', name: 'Croatian Kuna' },
  { code: 'ILS', symbol: '₪', name: 'Israeli Shekel' },
  { code: 'EGP', symbol: '£', name: 'Egyptian Pound' },
];

export default function CurrencySelector() {
  const { currentCurrency, setCurrency, exchangeRatesLastUpdated } = useI18n();
  const currentCurr = currencies.find(curr => curr.code === currentCurrency) || currencies[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="flex items-center space-x-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          data-testid="button-currency-selector"
        >
          <DollarSign className="w-4 h-4" />
          <span>{currentCurr.code} {currentCurr.symbol}</span>
          <ChevronDown className="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56" data-testid="dropdown-currency-menu">
        {exchangeRatesLastUpdated && (
          <div className="px-2 py-2 text-xs text-muted-foreground border-b">
            {exchangeRatesLastUpdated}
          </div>
        )}
        
        {/* Cryptocurrency Section */}
        <div className="px-2 py-2">
          <div className="text-xs font-semibold text-muted-foreground mb-1 px-1">💳 Cryptocurrencies</div>
          {currencies.filter(c => c.category === 'Crypto').map((currency) => (
            <DropdownMenuItem
              key={currency.code}
              className="flex items-center justify-between cursor-pointer bg-blue-50 dark:bg-blue-900/20 mb-1"
              onClick={async () => {
                setCurrency(currency.code);
                localStorage.setItem('preferred-currency', currency.code);
                console.log('💾 Saved crypto to localStorage:', currency.code);
                await new Promise(resolve => setTimeout(resolve, 300));
                window.location.href = `${window.location.pathname}?currency=${Date.now()}`;
              }}
              data-testid={`option-currency-${currency.code}`}
            >
              <span className={currentCurrency === currency.code ? 'font-medium text-blue-600' : ''}>
                {currency.name}
              </span>
              <span className="text-muted-foreground font-mono">
                {currency.code}
              </span>
            </DropdownMenuItem>
          ))}
        </div>
        
        <div className="border-t my-1"></div>
        
        {/* Fiat Currency Section */}
        <div className="px-2 py-2">
          <div className="text-xs font-semibold text-muted-foreground mb-1 px-1">💱 Fiat Currencies</div>
          {currencies.filter(c => !c.category).map((currency) => (
            <DropdownMenuItem
              key={currency.code}
              className="flex items-center justify-between cursor-pointer"
              onClick={async () => {
                setCurrency(currency.code);
                localStorage.setItem('preferred-currency', currency.code);
                console.log('💾 Saved currency to localStorage:', currency.code);
                await new Promise(resolve => setTimeout(resolve, 300));
                window.location.href = `${window.location.pathname}?currency=${Date.now()}`;
              }}
              data-testid={`option-currency-${currency.code}`}
            >
              <span className={currentCurrency === currency.code ? 'font-medium' : ''}>
                {currency.name}
              </span>
              <span className="text-muted-foreground">
                {currency.code} {currency.symbol}
              </span>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
