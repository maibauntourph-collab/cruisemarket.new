import { useState, useEffect } from 'react';

// Fallback exchange rates if API fails
const FALLBACK_RATES: Record<string, number> = {
  // Cryptocurrencies (1 KRW = X crypto)
  BTC: 0.00000017,
  USDC: 0.00073,
  USDT: 0.00073,
  DAI: 0.00073,
  
  // Fiat currencies
  KRW: 1,
  USD: 0.00073,
  EUR: 0.00067,
  GBP: 0.00058,
  JPY: 0.11,
  CNY: 0.0053,
  HKD: 0.0057,
  TWD: 0.023,
  SGD: 0.00098,
  IDR: 11.5,
  VND: 18.5,
  THB: 0.025,
  PHP: 0.042,
  MYR: 0.0031,
  AUD: 0.0011,
  CAD: 0.0010,
  NZD: 0.0013,
  CHF: 0.00065,
  SEK: 0.0077,
  NOK: 0.0078,
  DKK: 0.0050,
  AED: 0.0027,
  SAR: 0.0027,
  INR: 0.061,
  BRL: 0.0043,
  MXN: 0.013,
  ZAR: 0.013,
  TRY: 0.024,
  RUB: 0.073,
  PLN: 0.0029,
  CZK: 0.017,
  HUF: 0.28,
  RON: 0.0032,
  BGN: 0.0013,
  HRK: 0.0050,
  ILS: 0.0027,
  EGP: 0.036,
};

interface ExchangeRatesCache {
  rates: Record<string, number>;
  date: string;
}

export function useExchangeRates() {
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        // Get today's date
        const today = new Date();
        const dateString = today.toISOString().split('T')[0]; // YYYY-MM-DD

        // Check if cached rates are from today
        const cachedData = localStorage.getItem('exchangeRates_cache');
        if (cachedData) {
          const cached: ExchangeRatesCache = JSON.parse(cachedData);
          if (cached.date === dateString) {
            setRates(cached.rates);
            setLastUpdated(`Updated: ${dateString} (Live Rates)`);
            setLoading(false);
            setError(null);
            return;
          }
        }

        // Fetch from our backend API (which fetches from Frankfurter)
        const response = await fetch('/api/exchange-rates');
        
        if (!response.ok) {
          throw new Error('Failed to fetch exchange rates');
        }

        const data = await response.json();

        if (data.rates && typeof data.rates === 'object') {
          const newRates: Record<string, number> = data.rates;

          // Cache the rates
          const cacheData: ExchangeRatesCache = {
            rates: newRates,
            date: data.date || dateString,
          };
          localStorage.setItem('exchangeRates_cache', JSON.stringify(cacheData));

          setRates(newRates);
          const sourceLabel = data.source === 'live' ? '(Live Rates)' : '(Standard Rates)';
          setLastUpdated(`Updated: ${data.date || dateString} ${sourceLabel}`);
          setLoading(false);
          setError(null);
        } else {
          throw new Error('Invalid response format from API');
        }
      } catch (err) {
        console.error('Exchange rate fetch error:', err);
        // Use fallback rates
        setRates(FALLBACK_RATES);
        setLastUpdated('Using standard rates (API unavailable)');
        setError(err instanceof Error ? err.message : 'Failed to fetch rates');
        setLoading(false);
      }
    };

    fetchExchangeRates();
  }, []);

  return { rates, loading, error, lastUpdated };
}
