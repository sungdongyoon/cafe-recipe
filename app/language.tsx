"use client";
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
type Language = 0 | 1;
const LanguageContext = createContext<
  [Language, Dispatch<SetStateAction<Language>>] | null
>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const state = useState<Language>(0);
  return (
    <LanguageContext.Provider value={state}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  const state = useContext(LanguageContext);
  if (!state) throw new Error("LanguageProvider is required");
  return state;
}
