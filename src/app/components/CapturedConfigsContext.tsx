import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

export interface CapturedConfig {
  temp: number;
  spins: number[][]; // 10x10 2D array (as captured in Module 2)
}

interface CapturedConfigsContextType {
  captures: CapturedConfig[];
  addCapture: (config: CapturedConfig) => void;
  clearCaptures: () => void;
}

const CapturedConfigsContext = createContext<CapturedConfigsContextType>({
  captures: [],
  addCapture: () => {},
  clearCaptures: () => {},
});

export function CapturedConfigsProvider({ children }: { children: React.ReactNode }) {
  const [captures, setCaptures] = useState<CapturedConfig[]>(() => {
    try {
      const saved = localStorage.getItem("physicsml-captured-configs");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const addCapture = useCallback((config: CapturedConfig) => {
    setCaptures((prev) => [...prev, config]);
  }, []);

  const clearCaptures = useCallback(() => {
    setCaptures([]);
  }, []);

  useEffect(() => {
    localStorage.setItem("physicsml-captured-configs", JSON.stringify(captures));
  }, [captures]);

  return (
    <CapturedConfigsContext.Provider value={{ captures, addCapture, clearCaptures }}>
      {children}
    </CapturedConfigsContext.Provider>
  );
}

export function useCapturedConfigs() {
  return useContext(CapturedConfigsContext);
}
