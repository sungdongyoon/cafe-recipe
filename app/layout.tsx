import NavigationProgress from "./navigation-progress";
import ScrollTop from "./scroll-top";
import { LanguageProvider } from "./language";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { lightOriginTheme } from "@montage-ui/theme";
import "./globals.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";

export const metadata: Metadata = {
  title: "Café Recipe | 카페 레시피",
  description: "음료와 디저트 레시피를 만나는 카페 레시피 마켓",
};

const tokens = { "--radius": lightOriginTheme.radius[12] } as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" style={tokens}>
      <body>
        <LanguageProvider>
          {children}
          <ScrollTop />
          <NavigationProgress />
        </LanguageProvider>
      </body>
    </html>
  );
}
