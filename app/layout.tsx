import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { lightOriginTheme } from "@montage-ui/theme";
import "./globals.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";

export const metadata: Metadata = {
  title: "Café Recipe | 카페 레시피",
  description: "원두와 음료, 디저트 레시피를 만나는 카페 레시피 마켓",
};

const { foreground, line } = lightOriginTheme.semantic;
const tokens = {
  "--ink": foreground.neutral.primary,
  "--muted": foreground.neutral.secondary,
  "--line": line.neutral.secondaryOpaque,
  "--brand": "#C6F24A",
  "--paper": "#F7F7F3",
  "--on-brand": "#19200E",
  "--radius": lightOriginTheme.radius[12],
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" style={tokens}>
      <body>{children}</body>
    </html>
  );
}
