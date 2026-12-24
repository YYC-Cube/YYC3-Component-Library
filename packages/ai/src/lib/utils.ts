import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── W24 真修（W24 页面冒烟实证）：generate/poster、generate/ppt 页以
//    `import { gestureUtils, voiceUtils } from "@/lib/utils"` 消费以下两
//    工具族，而本文件此前仅导出 cn——具名导入恒 undefined，页面渲染链
//    useEffect 即崩（voiceUtils.initSpeechRecognition undefined TypeError）。
//    按 W22 demo Provider 断链根修先例补齐最小实现（additive，不影响既有
//    cn 消费面）。

/* ─── 语音工具族（Web Speech API 受控封装；环境不支持时返回 null 降级）─── */
export interface InitSpeechRecognitionOptions {
  onResult: (transcript: string) => void;
  /** 开始聆听（Web Speech onstart 位） */
  onListening?: () => void;
  /** 聆听结束（Web Speech onend 位） */
  onStopped?: () => void;
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
}

export const voiceUtils = {
  /**
   * 创建 SpeechRecognition 实例；不支持的环境（如 jsdom/旧浏览器）返回 null。
   * W35 onend 接线源修（W34 单向门登记翻转）：第二/三参语义回归页面调用形
   * (onResult, onListening, onStopped)——W30 适配曾把 onListening 落 onError
   * 位（红标仅 error 事件显）、onStopped 落 lang 位被 typeof 守卫静默丢弃
   * （isListening 恒不熄）。现正接 onstart/onend：start→红标显，end（含
   * error 后的收束）→红标熄。lang 仅接受 string（防 legacy 传参污染）。
   */
  initSpeechRecognition(
    onResult: (transcript: string) => void,
    onListening?: () => void,
    onStopped?: () => void,
    lang = "zh-CN",
    continuous = false,
    interimResults = true,
  ): { start: () => void; stop: () => void } | null {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onstart: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;
    if (!Ctor) return null;

    const recognition = new Ctor();
    // 第三参曾为 lang 位（W30 适配期）：仅接受 string 型 lang，其余回落默认
    // （防 legacy 传参污染——函数型第三参现为 onStopped，lang 兜底保持）
    recognition.lang = typeof lang === "string" ? lang : "zh-CN";
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last?.[0]) onResult(last[0].transcript);
    };
    recognition.onstart = () => onListening?.();
    recognition.onend = () => onStopped?.();
    return {
      start: () => recognition.start(),
      stop: () => recognition.stop(),
    };
  },
};

/* ─── 手势工具族（触感反馈受控封装；无 vibrate 能力的环境静默降级）─── */
export const gestureUtils = {
  /** 触感反馈：pattern 为毫秒序列（单值或 [震, 停, 震] 形）；无 navigator.vibrate 时 no-op */
  hapticFeedback(pattern: number | number[]): void {
    const w = window as unknown as Record<string, unknown>;
    const vibrate = w.navigator
      ? (w.navigator as unknown as Record<string, unknown>).vibrate
      : undefined;
    if (typeof vibrate === "function") {
      (vibrate as (p: number | number[]) => boolean).call(w.navigator, pattern);
    }
  },
};
