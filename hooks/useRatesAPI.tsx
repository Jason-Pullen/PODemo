import { useState, useEffect, useCallback } from "react";
import { API_KEY, APP_DEFAULT_CURRENCY_PAIR, BASE_URL, FAKE_API_DELAY_AMOUNT, REFETCH_INTERVAL } from "../constants";
import { CurrencyRate, RatesData } from "../types";

type RequestOptions = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  body?: BodyInit | null;
  headers?: HeadersInit;
};

type useRatesAPIReturnProps = {
  data: RatesData | null;
  isLoading: boolean;
  error: Error | null;
};

export const useRatesAPI = (endpoint: string, options?: Partial<RequestOptions>): useRatesAPIReturnProps => {
  const [data, setData] = useState<RatesData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const baseCurrency = APP_DEFAULT_CURRENCY_PAIR.split("-")[0];

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${BASE_URL}${endpoint}${baseCurrency}`, {
        method: options?.method || "GET",
        body: options?.body || null,
        headers: { "x-api-key": API_KEY },
      });

      if (!response.ok) {
        throw new Error(`API call failed with status: ${response.status}`);
      }

      const initialRates: Record<string, CurrencyRate> = await response.json();
      const ratesData: RatesData = { [baseCurrency]: initialRates };

      const currencyEntries = await Promise.all(
        Object.keys(initialRates).map(async (currency) => {
          const currencyResponse = await fetch(`${BASE_URL}/rates/${currency}`, {
            method: options?.method || "GET",
            body: options?.body || null,
            headers: { "x-api-key": API_KEY },
          });
          if (!currencyResponse.ok) {
            throw new Error(`API call failed with status: ${currencyResponse.status}`);
          }
          const rates = await currencyResponse.json();
          return [currency, rates] as const;
        })
      );

      for (const [currency, rates] of currencyEntries) {
        ratesData[currency] = rates;
      }

      setTimeout(() => {
        setData(ratesData);
        setIsLoading(false);
      }, FAKE_API_DELAY_AMOUNT);
    } catch (e: unknown) {
      setError(e instanceof Error ? e : new Error("An unknown error occurred"));
      setIsLoading(false);
    }
  }, [endpoint, options?.method, options?.body, options?.headers]);

  useEffect(() => {
    fetchData();
    const intervalId = setInterval(fetchData, REFETCH_INTERVAL);
    return () => clearInterval(intervalId);
  }, [fetchData]);

  return { data, isLoading, error };
};
