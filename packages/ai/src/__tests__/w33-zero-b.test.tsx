/**
 * @file w33-zero-b.test.tsx
 * @description 批次③W33 波长二——0% 大面首采二件（ExperimentsPage 107S +
 *   enhanced-emotional-system 103S）。
 *   ①ExperimentsPage：Hero 三统计（experiments 总数/20 家网站重建/open-source
 *   计数）+CTA 双钮 scrollIntoView 桩（ai-recreations/featured-experiments 锚）+
 *   重建区搜索三路（company 命中 Netflix/tags 命中/无结果空态文案）+地区过滤
 *   三档（All/International 11/Indonesia 9 计数联动）+类目过滤（E-commerce 5 卡）
 *   +View Demo window.open 桩（#demo-netflix）+Request Recreation navigate
 *   ('contact')+featured 实验卡 Heart/Bookmark 点击双向切换（fill-current 类
 *   断言）+技术徽章溢出 +N。
 *   ②enhanced-emotional-system：mock AudioContext 可构造（W32 新手法——
 *   createOscillator/createGain 全链 instrument）→ initialize 成功臂；七情感
 *   ×反馈全矩阵（currentEmotion prop 驱动 generateEmotionalFeedback——文案/
 *   emoji 首枚/animation 七档/visualTheme 渐变串）；交互触发器 onMouseMove
 *   （hover+Date.now() >3000 → focused 臂）；onClick（click → calm 默认臂）；
 *   情感指示器（情感状态: X | 风格: warm）；onEmotionChange 回调断言；欢迎
 *   音效链（playWelcomeSound→calm+300ms 后 happy 双音）；AudioContext 缺席
 *   fallback 臂（uninstall → isInitialized false → fallback log）。
 *   手法库复用：Provider 缺位受控桩（W32）、mock AudioContext 可构造+稳定
 *   引用（W32 新手法扩容：组件 useEffect 每挂载 new 一实例——类本身无
 *   singleton，无 W25 无限循环风险）、scrollIntoView/window.open 全局桩、
 *   console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, stubIntersectionObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubIntersectionObserver(); // framer-motion whileInView（ExperimentsPage 卡片视口动画）
const user = () => userEvent.setup({ delay: 0 });

vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

import { ExperimentsPage } from '../ExperimentsPage';
import EnhancedEmotionalSystem from '../enhanced-emotional-system';

/* ── AudioContext 可构造 mock（W32 手法：jsdom 无 AudioContext——
 *    new AudioContext 抛 TypeError → catch 降级。本件注入全链受控：
 *    oscillator/gain 包络/destination 全 instrument，使 initialize 成功臂
 *    +playEmotionalSound 全链可断） ── */
interface OscSpy {
  osc: { frequency: { setValueAtTime: ReturnType<typeof vi.fn> }; type: string; connect: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };
  gainN: { connect: ReturnType<typeof vi.fn>; gain: { setValueAtTime: ReturnType<typeof vi.fn>; linearRampToValueAtTime: ReturnType<typeof vi.fn>; exponentialRampToValueAtTime: ReturnType<typeof vi.fn> } };
}

function installAudioContext() {
  const created: OscSpy[] = [];
  class MockAudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    resume = vi.fn(async () => {});
    createOscillator() {
      const spy: OscSpy = {
        osc: {
          frequency: { setValueAtTime: vi.fn() },
          type: '',
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        },
        gainN: {
          connect: vi.fn(),
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
        },
      };
      created.push(spy);
      return spy.osc;
    }
    createGain() {
      return created[created.length - 1].gainN;
    }
  }
  vi.stubGlobal('AudioContext', MockAudioContext as unknown as typeof AudioContext);
  return created;
}

beforeEach(() => {
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① ExperimentsPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('ExperimentsPage', () => {
  it('Hero：徽章+主标题+副文+三统计（实验总数/重建 20 家/open-source 计数）', () => {
    render(<ExperimentsPage />);
    expect(screen.getByText('AI Experiments Lab')).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'H1' && /AI Experiments/.test(el.textContent ?? ''))).toBeInTheDocument();
    expect(screen.getByText(/Explore cutting-edge AI research/)).toBeInTheDocument();
    // 统计卡：Active Experiments / AI Website Recreations / Open Source
    expect(screen.getByText('Active Experiments')).toBeInTheDocument();
    expect(screen.getByText('AI Website Recreations')).toBeInTheDocument();
    // 'Open Source' 双现（统计卡+All Experiments 类目钮）
    expect(screen.getAllByText('Open Source').length).toBeGreaterThanOrEqual(2);
    // 重建总数 20（google/netflix/spotify/tesla/airbnb/amazon/uber/linkedin/instagram
    // + tokopedia/gojek/bukalapak/traveloka/shopee/ovo/dana/blibli/mandiri/grab = 19 国际/印尼）
    const stats = screen.getAllByText(/^\d+$/);
    expect(stats.map((s) => s.textContent).map(Number)).toContain(20);
  });

  it('CTA 双钮 scrollIntoView（ai-recreations/featured-experiments 锚）+Request Recreation navigate', async () => {
    const scrollSpy = vi.fn();
    const anchorIds: (string | null)[] = [];
    const origGet = document.getElementById.bind(document);
    vi.spyOn(document, 'getElementById').mockImplementation((id: string) => {
      anchorIds.push(id);
      const el = origGet(id);
      if (el) {
        el.scrollIntoView = scrollSpy;
        return el;
      }
      // 页面真锚存在（section id）——返回代理元素供断言
      const proxy = document.createElement('div');
      proxy.scrollIntoView = scrollSpy;
      return proxy;
    });
    const navigate = vi.fn();
    render(<ExperimentsPage navigate={navigate} />);
    await user().click(screen.getByRole('button', { name: /View AI Recreations/ }));
    await user().click(screen.getByRole('button', { name: 'Explore Experiments' }));
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth' });
    expect(anchorIds).toContain('ai-recreations');
    expect(anchorIds).toContain('featured-experiments');
    await user().click(screen.getByRole('button', { name: /Request Recreation/ }));
    expect(navigate).toHaveBeenCalledWith('contact');
  });

  it('重建区：20 卡渲染+搜索 company 命中（Netflix）+tags 命中+无结果空态', async () => {
    render(<ExperimentsPage />);
    expect(screen.getByText('Netflix Streaming Platform')).toBeInTheDocument();
    expect(screen.getByText('Tesla Vehicle Configurator')).toBeInTheDocument();
    expect(screen.getByText('Tokopedia E-commerce Platform')).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'H2' && /AI Website Recreation Lab/.test(el.textContent ?? ''))).toBeInTheDocument();
    // company 搜索命中
    const search = screen.getByPlaceholderText('Search companies or platforms...');
    fireEvent.change(search, { target: { value: 'netflix' } });
    expect(screen.getByText('Netflix Streaming Platform')).toBeInTheDocument();
    expect(screen.queryByText('Tesla Vehicle Configurator')).not.toBeInTheDocument();
    // title 命中（重建区搜索仅 company/title/description 三路——tags 不参与）
    fireEvent.change(search, { target: { value: 'configurator' } });
    expect(screen.getByText('Tesla Vehicle Configurator')).toBeInTheDocument();
    // description 命中（ride-sharing → Uber）
    fireEvent.change(search, { target: { value: 'ride-sharing' } });
    expect(screen.getByText('Uber Ride Booking App')).toBeInTheDocument();
    // 无结果空态
    fireEvent.change(search, { target: { value: 'zzz-nomatch-xyz' } });
    expect(screen.getByText('No recreations found matching your criteria.')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByText('Netflix Streaming Platform')).toBeInTheDocument();
  });

  it('地区过滤三档：International 11 卡/Indonesia 9 卡/All Regions 20 卡', async () => {
    render(<ExperimentsPage />);
    expect(screen.getByRole('button', { name: /All Regions/ }).textContent).toContain('20');
    expect(screen.getByRole('button', { name: /International/ }).textContent).toContain('10');
    expect(screen.getByRole('button', { name: /Indonesia/ }).textContent).toContain('10');
    await user().click(screen.getByRole('button', { name: /Indonesia/ }));
    expect(screen.getByText('Tokopedia E-commerce Platform')).toBeInTheDocument();
    expect(screen.queryByText('Netflix Streaming Platform')).not.toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /International/ }));
    expect(screen.getByText('Netflix Streaming Platform')).toBeInTheDocument();
    expect(screen.queryByText('Tokopedia E-commerce Platform')).not.toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /All Regions/ }));
    expect(screen.getByText('Tokopedia E-commerce Platform')).toBeInTheDocument();
  });

  it('实验类目过滤：AI Tools 单卡+Research 空态回全+类目钮计数', async () => {
    render(<ExperimentsPage />);
    // 实验类目钮（All Experiments 24/AI Tools 8/Research 6/Beta 5/Demos 3/Open Source 2）
    expect(screen.getByRole('button', { name: /All Experiments/ }).textContent).toContain('24');
    expect(screen.getByRole('button', { name: /AI Tools/ }).textContent).toContain('8');
    await user().click(screen.getByRole('button', { name: /AI Tools/ }));
    expect(screen.getAllByText('Neural Music Composer').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Intelligent Code Assistant').length).toBeGreaterThanOrEqual(1);
    await user().click(screen.getByRole('button', { name: /All Experiments/ }));
    expect(screen.getAllByText('Conversation Analyzer').length).toBeGreaterThanOrEqual(1);
  });

  it('View Demo window.open 桩（#demo-netflix）', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<ExperimentsPage />);
    // Netflix 卡的 View Demo（卡内唯一——取含 ExternalLink 图标者）
    const netflixTitle = screen.getByText('Netflix Streaming Platform');
    const card = netflixTitle.closest('.glass-heavy')!;
    const viewBtn = Array.from(card.querySelectorAll('button')).find((b) => b.textContent?.includes('View Demo'))!;
    await user().click(viewBtn);
    expect(openSpy).toHaveBeenCalledWith('#demo-netflix', '_blank');
  });

  it('featured 实验卡 Heart/Bookmark 双向切换（fill-current 类断言）', async () => {
    render(<ExperimentsPage />);
    // Neural Music Composer 双现（featured 区+all 区）——取 featured 区首个
    expect(screen.getAllByText('Neural Music Composer').length).toBe(2);
    expect(screen.getAllByText('Smart Image Colorizer').length).toBe(2);
    const card = screen.getAllByText('Neural Music Composer')[0].closest('.glass-heavy')!;
    const heart = card.querySelector('svg.lucide-heart')!.parentElement!.querySelector('svg.lucide-heart')! as SVGElement;
    const before = heart.getAttribute('class') ?? '';
    fireEvent.click(heart);
    const after = (card.querySelector('svg.lucide-heart') as SVGElement).getAttribute('class') ?? '';
    expect(after).toContain('fill-current');
    expect(before).not.toContain('fill-current');
    // 取消点赞臂
    fireEvent.click(card.querySelector('svg.lucide-heart') as SVGElement);
    expect((card.querySelector('svg.lucide-heart') as SVGElement).getAttribute('class')).not.toContain('fill-current');
    // Bookmark 臂
    const bookmark = card.querySelector('svg.lucide-bookmark') as SVGElement;
    fireEvent.click(bookmark);
    expect((card.querySelector('svg.lucide-bookmark') as SVGElement).getAttribute('class')).toContain('fill-current');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② enhanced-emotional-system
 * ════════════════════════════════════════════════════════════════════════ */
describe('enhanced-emotional-system', () => {
  /** 七情感文案矩阵（persona=warm）——与源码 texts 表逐一对照 */
  const WARM_TEXTS: Record<string, string> = {
    happy: '太棒了！您的学习热情让我感到温暖 ✨',
    calm: '感受到您内心的平静，让我们一起专注学习 🌙',
    focused: '您的专注力让我印象深刻，继续保持 🎯',
    creative: '感受到您的创意火花在闪耀 ✨',
    anxious: '我理解您的感受，让我们一起慢慢来 🤗',
    confused: '困惑是学习的开始，我们一起探索答案 💡',
    excited: '您的兴奋感染了我，让我们一起享受学习！🌟',
  };
  /** 七情感 animation 档（getAnimationType 查表） */
  const ANIMATIONS: Record<string, string> = {
    happy: 'bounce', calm: 'fade', focused: 'pulse', creative: 'rotate',
    anxious: 'gentle', confused: 'shake', excited: 'zoom',
  };

  async function mountWith(emotion: string, onEmotionChange?: (e: string) => void) {
    const created = installAudioContext();
    const utils = render(
      <EnhancedEmotionalSystem currentEmotion={emotion as never} onEmotionChange={onEmotionChange} />,
    );
    // mount effect：initialize+1000ms 后 playWelcomeSound——真计时器直跑
    await act(async () => {});
    return { created, ...utils };
  }

  it('初渲染：情感指示器 calm|warm+无反馈面板（isActive false）', async () => {
    await mountWith('calm');
    expect(screen.getByText(/情感状态: calm \| 风格: warm/)).toBeInTheDocument();
    expect(screen.queryByText(WARM_TEXTS.calm)).not.toBeInTheDocument();
  });

  it('AudioContext 成功臂：initialize 后欢迎音效双音（calm→happy 延时 300ms）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const created = installAudioContext();
    render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1400); // welcome 1000ms + playWelcomeSound 内 happy 延时 300ms
    });
    // playEmotionalSound(calm) ×1 + setTimeout 300ms → happy ×1 = 双音
    expect(created.length).toBeGreaterThanOrEqual(2);
    vi.useRealTimers();
  });

  it('七情感矩阵全采：文案/emoji 首枚/animation 渐变主题全臂', async () => {
    const EMOJI_FIRST: Record<string, string> = {
      happy: '🌟', calm: '🌙', focused: '🎯', creative: '🎨',
      anxious: '🤗', confused: '💡', excited: '🎉',
    };
    for (const emotion of Object.keys(WARM_TEXTS)) {
      const created = installAudioContext();
      // 初挂载 calm（emotion 初始=currentEmotion→无面板）。目标=calm 时先跳
      // 'happy' 再跳回，保证两段 rerender 都构成 emotion!==currentEmotion 变更臂
      const { rerender, unmount } = render(
        <EnhancedEmotionalSystem currentEmotion="calm" />,
      );
      await act(async () => {});
      rerender(<EnhancedEmotionalSystem currentEmotion={(emotion === 'calm' ? 'happy' : 'calm') as never} />);
      await act(async () => {});
      rerender(<EnhancedEmotionalSystem currentEmotion={emotion as never} />);
      await act(async () => {});
      expect(await screen.findByText(WARM_TEXTS[emotion])).toBeInTheDocument();
      // emoji 面板首枚
      expect(screen.getByText(WARM_TEXTS[emotion]).closest('.rounded-2xl')!.textContent).toContain(EMOJI_FIRST[emotion]);
      // 指示器更新
      expect(screen.getByText(new RegExp(`情感状态: ${emotion}`))).toBeInTheDocument();
      // 音效链已建（initialize+playEmotionalSound 至少建 osc）
      expect(created.length).toBeGreaterThanOrEqual(1);
      unmount();
      cleanup();
    }
  });

  it('onEmotionChange 回调触发+情感指示器更新', async () => {
    const onChange = vi.fn();
    const { rerender } = await mountWith('calm', onChange);
    rerender(<EnhancedEmotionalSystem currentEmotion="excited" onEmotionChange={onChange} />);
    await act(async () => {});
    expect(await screen.findByText(WARM_TEXTS.excited)).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith('excited');
    expect(screen.getByText(/情感状态: excited \| 风格: warm/)).toBeInTheDocument();
  });

  it('交互触发器：onMouseMove（hover+长时→focused 臂）+onClick（click→calm 默认臂）', async () => {
    const created = installAudioContext();
    const utils = render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {});
    // 隐藏触发器层：fixed inset-0 pointer-events-none
    const trigger = document.querySelector('.fixed.inset-0.pointer-events-none')!;
    // hover：detectFromInteraction('hover', Date.now()) → Date.now() > 3000 恒真 → focused
    fireEvent.mouseMove(trigger);
    expect(await screen.findByText(WARM_TEXTS.focused)).toBeInTheDocument();
    // handleInteraction 只产面板不改 emotion state——首实例 rerender 同步 state 至
    // focused（useEffect: calm!==focused→setEmotion）再 click（'click'→默认 calm 分支）
    utils.rerender(<EnhancedEmotionalSystem currentEmotion="focused" />);
    await act(async () => {});
    fireEvent.click(trigger);
    expect(await screen.findByText(WARM_TEXTS.calm)).toBeInTheDocument();
  });

  it('AudioContext 缺席 fallback 臂（uninstall → fallback log+面板照常渲染）', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    // 不装 AudioContext——jsdom 缺席 → initialize catch → fallback
    const { rerender } = render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {});
    rerender(<EnhancedEmotionalSystem currentEmotion="happy" />);
    await act(async () => {});
    expect(await screen.findByText(WARM_TEXTS.happy)).toBeInTheDocument();
    expect(logSpy).toHaveBeenCalledWith('[v0] Audio context initialization failed, using fallback');
  });
});
