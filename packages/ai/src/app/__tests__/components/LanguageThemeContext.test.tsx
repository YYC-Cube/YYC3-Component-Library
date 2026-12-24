/**
 * @file LanguageThemeContext.test.tsx
 * @description 双语 + 主题双上下文渲染测试 — Provider 注入/切换链/持久化/CSS 变量同步/Switcher 悬停切换
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, language-context, theme-context, i18n
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

import { stubIntersectionObserver, stubResizeObserver } from "../../../../../ui/src/__tests__/helpers";

import { LanguageProvider, useLanguage } from "../../components/LanguageContext";
import { ThemeProvider, useTheme } from "../../components/ThemeContext";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { ThemeSwitcher } from "../../components/ThemeSwitcher";

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
});

const LangProbe = () => {
  const { language, toggleLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="t">{t("中文", "English")}</span>
      <button onClick={toggleLanguage}>toggle</button>
    </div>
  );
};

const ThemeProbe = () => {
  const { mode, isDark, colors, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="isdark">{String(isDark)}</span>
      <span data-testid="bg">{colors.pageBg ? "yes" : "no"}</span>
      <button onClick={toggleTheme}>toggle</button>
    </div>
  );
};

describe("LanguageContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("默认 zh 且 t 取中文", () => {
    render(
      <LanguageProvider>
        <LangProbe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang").textContent).toBe("zh");
    expect(screen.getByTestId("t").textContent).toBe("中文");
  });

  it("toggleLanguage 切 en 且 t 取英文（往返两臂）", () => {
    render(
      <LanguageProvider>
        <LangProbe />
      </LanguageProvider>
    );
    fireEvent.click(screen.getByText("toggle"));
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(screen.getByTestId("t").textContent).toBe("English");
    fireEvent.click(screen.getByText("toggle"));
    expect(screen.getByTestId("lang").textContent).toBe("zh");
  });

  it("无 Provider 调 useLanguage 应抛错（守卫分支）", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<LangProbe />)).toThrow("useLanguage must be used within a LanguageProvider");
    silence.mockRestore();
  });

  it("LanguageSwitcher 渲染指示器（默认「中」）", () => {
    render(
      <LanguageProvider>
        <ThemeProvider>
          <LanguageSwitcher />
        </ThemeProvider>
      </LanguageProvider>
    );
    expect(screen.getByText("中")).toBeInTheDocument();
  });
});

describe("ThemeContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("默认 dark 且 colors 全量就绪", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(screen.getByTestId("isdark").textContent).toBe("true");
    expect(screen.getByTestId("bg").textContent).toBe("yes");
  });

  it("localStorage 已存 light 应初始 light（持久化分支）", () => {
    localStorage.setItem("yyc3-theme-mode", "light");
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("mode").textContent).toBe("light");
    expect(screen.getByTestId("isdark").textContent).toBe("false");
  });

  it("toggleTheme 应切换并把偏好写回 localStorage", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    act(() => {
      fireEvent.click(screen.getByText("toggle"));
    });
    expect(screen.getByTestId("mode").textContent).toBe("light");
    expect(localStorage.getItem("yyc3-theme-mode")).toBe("light");
    fireEvent.click(screen.getByText("toggle"));
    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(localStorage.getItem("yyc3-theme-mode")).toBe("dark");
  });

  it("应同步 CSS 自定义属性到 :root", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    const style = document.documentElement.style;
    expect(style.getPropertyValue("--theme-text-primary")).toBeTruthy();
    expect(style.getPropertyValue("--theme-separator")).toBeTruthy();
  });

  it("无 Provider 调 useTheme 应抛错（守卫分支）", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ThemeProbe />)).toThrow("useTheme must be used within a ThemeProvider");
    silence.mockRestore();
  });

  it("ThemeSwitcher 渲染不抛（依赖双语上下文）", () => {
    render(
      <LanguageProvider>
        <ThemeProvider>
          <ThemeSwitcher />
        </ThemeProvider>
      </LanguageProvider>
    );
    expect(document.body.querySelector("[class*='fixed']")).not.toBeNull();
  });
});
