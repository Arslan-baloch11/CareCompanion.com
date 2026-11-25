import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  rateAgainstUSD: number;
  name: string;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'USD', symbol: '$', rateAgainstUSD: 1.0, name: 'US Dollar (USD)' },
  { code: 'GBP', symbol: '£', rateAgainstUSD: 0.78, name: 'British Pound (GBP)' },
  { code: 'EUR', symbol: '€', rateAgainstUSD: 0.92, name: 'Euro (EUR)' },
  { code: 'CAD', symbol: 'C$', rateAgainstUSD: 1.36, name: 'Canadian Dollar (CAD)' },
  { code: 'AUD', symbol: 'A$', rateAgainstUSD: 1.52, name: 'Australian Dollar (AUD)' },
  { code: 'SGD', symbol: 'S$', rateAgainstUSD: 1.34, name: 'Singapore Dollar (SGD)' },
];

interface CurrencyContextType {
  currentCurrency: CurrencyConfig;
  setCurrency: (code: string) => void;
  formatPrice: (amountInUSD: number) => string;
  convertFromUSD: (amountInUSD: number) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentCurrency, setCurrentCurrency] = useState<CurrencyConfig>(() => {
    const saved = localStorage.getItem('kindred_currency');
    const match = SUPPORTED_CURRENCIES.find(c => c.code === saved);
    return match || SUPPORTED_CURRENCIES[0];
  });

  const setCurrency = (code: string) => {
    const found = SUPPORTED_CURRENCIES.find(c => c.code === code);
    if (found) {
      setCurrentCurrency(found);
      localStorage.setItem('kindred_currency', code);
    }
  };

  const convertFromUSD = (amountInUSD: number): number => {
    return Number((amountInUSD * currentCurrency.rateAgainstUSD).toFixed(2));
  };

  const formatPrice = (amountInUSD: number): string => {
    const converted = convertFromUSD(amountInUSD);
    return `${currentCurrency.symbol}${converted.toFixed(2)}`;
  };

  return (
    <CurrencyContext.Provider value={{ currentCurrency, setCurrency, formatPrice, convertFromUSD }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
