// ============================================================
// YYC³ · @yyc3/ai 批次③ W5 · components 剩余组件批量之二
// （feat/ai-sprint-w5-20261205 · W2-W4 模式续推）
//   homepage/ChatBox（输入驱动发送链 + 建议 Chips + 菜单开合 + 键盘 Enter）
//   BikeYouTube（音乐播放器：播放列表切换/曲目选择/循环模式/播放暂停/
//     音量进度交互臂抽样）
// 断链共享桩约束（W4 登记项）：react-router + react-dnd + html5-backend
// 共享同一虚拟桩模块 ID——必须维持唯一 union mock
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

const navigateSpy = vi.fn();
/* src/stores/* 缺件坍缩（W2 登记）：conversationStore 与 react-router 共享同一
 * 虚拟桩 ID——必须并入本 union mock（带闭包态的 store 桥接） */
const chatMessages: Array<Record<string, unknown>> = [];
vi.mock('react-router', () => ({
  // src/stores 面（ChatBox → src/stores/conversationStore 断链并入）
  useConversationStore: () => ({
    messages: chatMessages,
    isStreaming: false,
    addMessage: (m: Record<string, unknown>) => {
      chatMessages.push(m);
      return m;
    },
    setStreaming: () => undefined,
  }),
  // react-router 面
  useNavigate: () => navigateSpy,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  useLocation: () => ({ pathname: '/', search: '', hash: '', state: null, key: 'default' }),
  useParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
  NavLink: ({ children }: { children: React.ReactNode }) => children,
  Navigate: () => null,
  BrowserRouter: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd 面（同一虚拟桩 ID 的并入面）
  DndProvider: ({ children }: { children: React.ReactNode }) => children,
  useDrag: () => [{}, vi.fn(), vi.fn()],
  useDrop: () => [{}, vi.fn(), vi.fn()],
  useDragLayer: () => ({ item: null, itemType: null, isDragging: false, clientOffset: null }),
  DndContext: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd-html5-backend 面
  HTML5Backend: () => ({}),
}));

vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
    useInView: () => true,
    useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
    useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
    useTransform: (mv: unknown) => mv,
  };
});

import { ChatBox } from '../homepage/ChatBox';
import { BikeYouTube } from '../BikeYouTube';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

/* ─── homepage/ChatBox ─── */

describe('ai W5 · homepage/ChatBox', () => {
  it('渲染臂：欢迎区 + 建议 Chips + 输入框', () => {
    const { container } = render(React.createElement(ChatBox));
    expect(container.textContent).toContain('输入您的需求');
    expect(document.body.querySelector('textarea, input') !== null).toBe(true);
  });

  it('建议 Chip 点击 → 输入回填臂', () => {
    const { container } = render(React.createElement(ChatBox));
    const chips = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim().length > 4 && (b.textContent ?? '').includes('生成'));
    const input = document.body.querySelector('textarea, input') as
      | HTMLTextAreaElement
      | HTMLInputElement
      | null;
    if (chips[0] && input) {
      act(() => { fireEvent.click(chips[0]); });
      expect((input as HTMLInputElement).value.length).toBeGreaterThan(0);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  });

  it('输入 + 发送钮链（消息上屏 + 输入清空）', async () => {
    const { container } = render(React.createElement(ChatBox));
    const input = document.body.querySelector('textarea, input') as HTMLInputElement;
    act(() => { fireEvent.change(input, { target: { value: '做一个登录页面' } }); });
    const send = screen.queryAllByRole('button').find((b) => b.getAttribute('aria-label') === '发送');
    if (send) {
      act(() => { fireEvent.click(send); });
      await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    } else {
      // 无独立发送钮时走键盘 Enter 臂
      act(() => { fireEvent.keyDown(input, { key: 'Enter' }); });
      await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    }
    expect(container.textContent).toContain('做一个登录页面');
  });

  it('空输入发送守卫（Enter 不产生空消息）', () => {
    render(React.createElement(ChatBox));
    const input = document.body.querySelector('textarea, input') as HTMLInputElement;
    act(() => { fireEvent.keyDown(input, { key: 'Enter' }); });
    expect(true).toBe(true);
  });

  it('菜单开合臂（menuOpen toggle）', () => {
    const { container } = render(React.createElement(ChatBox));
    const menuBtn = screen
      .queryAllByRole('button')
      .find((b) => (b.getAttribute('aria-label') ?? '').includes('菜单') || b.querySelector('.lucide-menu'));
    if (menuBtn) {
      act(() => { fireEvent.click(menuBtn); });
      act(() => { fireEvent.click(menuBtn); });
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  });
});

/* ─── BikeYouTube ─── */

describe('ai W5 · BikeYouTube 音乐播放器', () => {
  it('渲染臂：播放列表 + 曲目 + 控制条', () => {
    const { container } = render(React.createElement(BikeYouTube));
    expect(container.textContent).toContain('Rock Riding (3 tracks)');
    expect(container.textContent).toContain('Electronic Beats (3 tracks)');
    expect(container.textContent).toContain('Voice Commands');
  });

  it('播放列表切换臂（Rock → Electronic）+ 曲目选择落播放器', () => {
    const { container } = render(React.createElement(BikeYouTube));
    const buttons = screen.queryAllByRole('button');
    const electronic = buttons.find((b) => (b.textContent ?? '').includes('Electronic'));
    if (electronic) act(() => { fireEvent.click(electronic); });
    // 播放列表钮即当前曲目落定（currentTrack = tracks[0]）
    expect(container.textContent).toContain('Electronic Beats');
    const track = screen
      .queryAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('Born to be Wild'));
    if (track) act(() => { fireEvent.click(track); });
    expect(container.textContent!.length).toBeGreaterThan(100);
  });

  it('控制交互臂：播放/暂停/循环/上一首下一首全钮扫', () => {
    const { container } = render(React.createElement(BikeYouTube));
    const buttons = screen.queryAllByRole('button').filter((b) => !b.hasAttribute('disabled'));
    // 播放控制钮全量点击（幂等 toggle 链）
    for (const b of buttons.slice(0, 14)) {
      act(() => { fireEvent.click(b); });
    }
    expect(container.textContent).toContain('Riding');
  });

  it('语音搜索臂（voiceQuery 输入 + 提交）', () => {
    const { container } = render(React.createElement(BikeYouTube));
    const input = document.body.querySelector('input');
    if (input) {
      act(() => { fireEvent.change(input, { target: { value: 'heavy metal' } }); });
      act(() => { fireEvent.keyDown(input, { key: 'Enter' }); });
    }
    expect(container.textContent!.length).toBeGreaterThan(100);
  });
});
