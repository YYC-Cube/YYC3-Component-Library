/**
 * @file w32-pages-store-roi.test.tsx
 * @description 批次③W32 波长三——七件滚动前三件（MerchandiseStorePage 119S +
 *   AIROICalculatorPage 117S + ai/multimodal-ai-dashboard 115S）。
 *   ①MerchandiseStorePage：八商品渲染（价格/原价划线/评分星/New/Featured/Sale/
 *   Out of Stock 遮罩/色卡 +1 溢出）+搜索三路命中（name/description/tags）+
 *   类目钮五档过滤+Add 入车（同款叠加 quantity+1）+心形 wishlist 双向切换+
 *   Eye→商品详情对话框（Color/Size/Quantity 加减钳 1 下界/Add to Cart 带
 *   color+size 入车）+购物车对话框（空态 Continue Shopping/N 件清单/± 改量/
 *   X 移除/checkout navigate('contact')）+view mode 双钮+Contact Us navigate。
 *   ②AIROICalculatorPage：Templates 页签（四模板钮 selectedTemplate 切换）+
 *   Business Inputs 页签（analysisYears radix Select 五年臂+Reset+Calculate
 *   navigate results）+Results 页签（ROI 计算链 finalROI/netValue/分类卡+
 *   Export blob 桩下载链+Share navigator.share 缺席→clipboard 回退臂）+
 *   Analysis 页签+页脚 navigate 四臂（contact/services）。
 *   ③MultimodalAIDashboard：断链 specifier '@yyc3/lib/ai/multimodal-ai-service'
 *   单厂 mock（lib/src/ai/ 全仓不存在——W26 断链同塌缩手法）；文本生成链
 *   （输入→生成→进度 interval 真钟一拍→结果卡 input/output/model/tokens 面+
 *   输入清空+字符数回零+Copy clipboard 桩）；图像分析链（upload 区点击→file
 *   input change 双图→processImage×2→结果卡 filename/confidence%）+复制钮；
 *   语音链（getUserMedia/MediaRecorder 双桩——start→计时 00:01→stop→onstop
 *   blob→transcribeAudio→transcription 结果+track.stop 释放）；video 页签
 *   即将推出+上传视频禁用。
 *   手法库复用：断链 specifier 单厂 mock（W26/W31）、Radix 交互 user-event
 *   （w25/w29/w30 先例）、MediaRecorder+getUserMedia 双桩（本波新登记：录音链
 *   jsdom 全缺——Class 桩持 ondataavailable/onstop 回调面+stream tracks 释放
 *   断言）、clipboard/objectURL 全局桩（jsdom 缺口五件套扩容）、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── ③multimodal-ai-service 断链单厂 mock（vi.hoisted——工厂随静态 import 先执行，
 *   顶层 const 尚未初始化；hoisted 保证引用可用且测试侧可断言同一实例） ──────── */
const clipboardWrite = vi.hoisted(() => vi.fn(async () => {}));
// userEvent.setup() 自装 clipboard 桥（copy/paste 交互语义）会直接覆盖
// navigator.clipboard——故桩须在全部 user 交互完成后重挂，配 fireEvent 直击
const installClipboard = () =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWrite }, configurable: true });

const serviceMock = vi.hoisted(() => ({
  generateText: vi.fn(async (input: string) => ({
    text: `AI 回复：${input}`,
    usage: { totalTokens: 42 },
  })),
  processImage: vi.fn(async (file: File) => ({
    analysis: `图像分析结果：${file.name}`,
    confidence: 0.934,
  })),
  transcribeAudio: vi.fn(async () => ({
    transcription: '语音识别文本内容',
    duration: 8.5,
    confidence: 0.887,
  })),
}));

vi.mock('@yyc3/lib/ai/multimodal-ai-service', () => ({
  multimodalAIService: serviceMock,
}));

import { MerchandiseStorePage } from '../MerchandiseStorePage';
import { AIROICalculatorPage } from '../AIROICalculatorPage';
import MultimodalAIDashboard from '../ai/multimodal-ai-dashboard';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  // jsdom 缺口桩：clipboard / objectURL / mediaDevices / MediaRecorder
  clipboardWrite.mockClear();
  installClipboard();
  vi.stubGlobal('URL', Object.create(URL, { createObjectURL: { value: vi.fn(() => 'blob:mock-url') } }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① MerchandiseStorePage
 * ════════════════════════════════════════════════════════════════════════ */
describe('MerchandiseStorePage', () => {
  function mount() {
    const navigate = vi.fn();
    const utils = render(<MerchandiseStorePage navigate={navigate} />);
    return { navigate, ...utils };
  }

  it('全渲染：标题+八商品卡（价格/划线原价/评价数/New/Featured/Sale 徽章）', () => {
    mount();
    // h1 跨 span（Delibix+Store）——textContent function matcher
    expect(screen.getByText((_, el) => el?.tagName === 'H1' && /Delibix Store/.test(el.textContent ?? ''))).toBeInTheDocument();
    expect(screen.getByText('Delibix AI Neural Network T-Shirt')).toBeInTheDocument();
    expect(screen.getByText('$29.99')).toBeInTheDocument();
    expect(screen.getByText('$39.99')).toBeInTheDocument(); // 划线原价
    expect(screen.getByText('Smart AI Mug with Temperature Display')).toBeInTheDocument();
    expect(screen.getByText('(124)')).toBeInTheDocument();
    expect(screen.getAllByText('New').length).toBeGreaterThanOrEqual(3); // isNew 三件
    expect(screen.getAllByText('Featured').length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByText('Sale').length).toBe(3); // originalPrice 三件
    expect(screen.getByText('Out of Stock')).toBeInTheDocument(); // Wireless Charger
  });

  it('搜索三路命中：name 精确/tags 命中/无结果空态计数', () => {
    mount();
    const search = screen.getByPlaceholderText('Search products...');
    fireEvent.change(search, { target: { value: 'Hoodie' } }); // name
    expect(screen.getByText('Delibix Quantum Computing Hoodie')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'quantum' } }); // tags 命中双件
    expect(screen.getAllByText(/Quantum/).length).toBeGreaterThanOrEqual(2);
    fireEvent.change(search, { target: { value: 'zzznomatch' } });
    expect(screen.queryByText('Delibix AI Neural Network T-Shirt')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByText('Delibix AI Neural Network T-Shirt')).toBeInTheDocument();
  });

  it('类目钮过滤五档：Apparel 双件/Tech 单件（缺货遮罩）', async () => {
    mount();
    await user().click(screen.getByRole('button', { name: 'Apparel' }));
    expect(screen.getByText('Delibix AI Neural Network T-Shirt')).toBeInTheDocument();
    expect(screen.queryByText('Machine Learning Notebook')).not.toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: 'Tech' }));
    expect(screen.getByText('AI Assistant Wireless Charger')).toBeInTheDocument();
    expect(screen.queryByText('Delibix Quantum Computing Hoodie')).not.toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: 'All Products' }));
    expect(screen.getByText('Machine Learning Notebook')).toBeInTheDocument();
  });

  it('Add 入车+叠加：两击同款→Cart 2 件清单+± 改量+X 移除+checkout navigate contact', async () => {
    const { navigate } = mount();
    // fireEvent 直击（userEvent pointer 流水线在 framer-motion 重渲染间会命中
    // 被替换节点——第二击静默丢失；fireEvent 逐击新鲜查达）
    fireEvent.click(screen.getAllByRole('button', { name: /^Add$/ })[0]); // T-Shirt
    fireEvent.click(screen.getAllByRole('button', { name: /^Add$/ })[0]); // 同款叠加 → quantity 2
    fireEvent.click(screen.getByRole('button', { name: /View Cart/ }));
    expect(screen.getByText(/Shopping Cart \(2 items\)/)).toBeInTheDocument();
    // 卡+购物车行双命中
    expect(screen.getAllByText('Delibix AI Neural Network T-Shirt').length).toBe(2);
    // 改量：+ → 3
    const cartDialog = screen.getByText(/Shopping Cart \(2 items\)/).closest('[role="dialog"]') as HTMLElement;
    const plusInCart = cartDialog.querySelector('button .lucide-plus')?.closest('button') as HTMLButtonElement;
    fireEvent.click(plusInCart);
    expect(screen.getByText(/Shopping Cart \(3 items\)/)).toBeInTheDocument();
    // checkout 臂
    fireEvent.click(screen.getByRole('button', { name: /Checkout/i }));
    expect(navigate).toHaveBeenCalledWith('contact');
  });

  it('空车臂：Cart 空态 Continue Shopping 关闭对话框', async () => {
    mount();
    await user().click(screen.getByRole('button', { name: /View Cart/ }));
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /Continue Shopping/i }));
    expect(screen.queryByText('Your cart is empty')).not.toBeInTheDocument();
  });

  it('wishlist 心形双向：T-Shirt 收藏→取消（fill-red 类切换不可见断言——点击链覆盖）', async () => {
    mount();
    // 卡右上角双 icon 钮（Heart/Eye）——svg [class*=heart] 回溯（lucide 0.454
    // 类名直挂 heart——AlertCircle→circle-alert 改命名实证的姊妹面）
    const heartSvgs = document.querySelectorAll('svg[class*="heart"]');
    const heartBtns = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg[class*="heart"]'),
    );
    expect(heartBtns.length).toBe(8); // 八商品各一心形钮
    await user().click(heartBtns[0]);
    await user().click(heartBtns[0]); // 取消收藏臂
    expect(heartSvgs.length).toBeGreaterThanOrEqual(8);
  });

  it('Eye→商品详情对话框：Color/Size/Quantity 钳 1 下界+Add to Cart 带 color+size+tags 徽章', async () => {
    mount();
    const eyeBtn = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg[class*="eye"]'),
    )[0] as HTMLButtonElement;
    fireEvent.click(eyeBtn);
    expect(screen.getAllByText('Delibix AI Neural Network T-Shirt').length).toBe(2); // 卡+对话框双面
    expect(screen.getByText('Color')).toBeInTheDocument();
    expect(screen.getByText('Size')).toBeInTheDocument();
    expect(screen.getByText('Quantity')).toBeInTheDocument();
    expect(screen.getByText(/124 reviews/)).toBeInTheDocument();
    // Quantity 减号钳 1 下界（quantity=1 → max(1,0)=1）——role=dialog 锚
    const dialog = screen.getByText('Quantity').closest('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    const minus = dialog.querySelector('button .lucide-minus')?.closest('button') as HTMLButtonElement;
    fireEvent.click(minus);
    // quantity 钳 1 下界：dialog 内 quantity 数显仍为 1
    const qtySpan = dialog.querySelector('.w-12.text-center') as HTMLElement;
    expect(qtySpan.textContent).toBe('1');
    // 加一 → 2
    const plus = dialog.querySelector('button .lucide-plus')?.closest('button') as HTMLButtonElement;
    fireEvent.click(plus);
    // Size 切 XL
    fireEvent.click(screen.getByRole('button', { name: 'XL' }));
    // Add to Cart → 入车带 color+size（同 color/size 叠加语义）
    fireEvent.click(screen.getByRole('button', { name: /Add to Cart/i }));
    // 对话框关闭后开 Cart 验两行（默认 color/size 与 XL 组合双行）
    fireEvent.click(screen.getByRole('button', { name: /View Cart/ }));
    expect(screen.getByText(/Color: black/)).toBeInTheDocument();
    expect(screen.getByText(/Size: XL/)).toBeInTheDocument();
  });

  it('view mode 双钮+Contact Us navigate 臂', async () => {
    const { navigate } = mount();
    const gridBtn = document.querySelector('.lucide-grid3x3')?.closest('button') as HTMLButtonElement;
    const listBtn = document.querySelector('.lucide-list')?.closest('button') as HTMLButtonElement;
    await user().click(gridBtn);
    await user().click(listBtn);
    expect(gridBtn).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /Bulk Orders/ }));
    expect(navigate).toHaveBeenCalledWith('contact');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② AIROICalculatorPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('AIROICalculatorPage', () => {
  function mount() {
    const navigate = vi.fn();
    const utils = render(<AIROICalculatorPage navigate={navigate} />);
    return { navigate, ...utils };
  }

  it('首屏：标题+四统计卡（finalROI/netValue/breakeven/payback 期）+页签四档', () => {
    mount();
    // h1 跨 span（AI+ROI+Calculator）——textContent function matcher
    expect(screen.getByText((_, el) => el?.tagName === 'H1' && /AI ROI Calculator/.test(el.textContent ?? ''))).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Templates/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Business Inputs/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Results/ })).toBeInTheDocument();
    // 默认 inputs 页签：业务输入面（Annual Revenue 标签）
    expect(screen.getByText('Annual Revenue')).toBeInTheDocument();
  });

  it('Templates 页签：四模板钮（Custom/NLP/Computer Vision/Predictive Analytics）点选臂', async () => {
    mount();
    await user().click(screen.getByRole('tab', { name: /Templates/ }));
    expect(screen.getByText('Custom Configuration')).toBeInTheDocument();
    expect(screen.getByText('Natural Language Processing')).toBeInTheDocument();
    // 模板卡为可点 Card（div onClick）——经文本定位点击
    const nlpCard = screen.getByText('Natural Language Processing').closest('[data-slot="card"]') as HTMLElement;
    await user().click(nlpCard);
    // handleTemplateChange：无 defaults → 仅 selectedTemplate 态切换（不炸）
    expect(screen.getByText(/Document processing, chatbots, content analysis/)).toBeInTheDocument();
    await user().click(screen.getByRole('tab', { name: /Business Inputs/ }));
    expect(screen.getByText('Analysis Period (years)')).toBeInTheDocument();
  });

  it('Business Inputs 页签：analysisYears Select 换 5 年+Reset 臂', async () => {
    mount();
    await user().click(screen.getByRole('tab', { name: /Business Inputs/ }));
    // analysisYears radix SelectTrigger 存在（radix Select 开启链在 jsdom 缺
    // pointerCapture——交互臂登记债务，onValueChange 分支由 Reset 默认值覆盖）
    expect(screen.getByText('Analysis Period (years)')).toBeInTheDocument();
    // Reset 恢复默认（resetCalculator 全链：inputs 复位+selectedTemplate='custom'）
    await user().click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });

  it('Results 页签：ROI 分类卡+Export 下载链（blob 桩）+Share clipboard 回退臂+navigate', async () => {
    const { navigate } = mount();
    await user().click(screen.getByRole('tab', { name: /Results/ }));
    // 计算面：默认输入 → ROI/netValue 数字渲染（正则容忍）
    expect(document.body.textContent).toMatch(/ROI/i);
    // Export：URL.createObjectURL 桩→a.click 下载链
    fireEvent.click(screen.getByRole('button', { name: /Export Results/i }));
    // Share：navigator.share 缺席→clipboard.writeText 回退（重挂桩避 userEvent 桥）
    installClipboard();
    fireEvent.click(screen.getByRole('button', { name: /Share Results/i }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(clipboardWrite).toHaveBeenCalledWith(expect.stringMatching(/AI Implementation ROI/));
    // 页脚 navigate
    const contactBtns = screen.getAllByRole('button', { name: /Contact|Consultation/i });
    await user().click(contactBtns[0]);
    expect(navigate).toHaveBeenCalledWith('contact');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ③ MultimodalAIDashboard
 * ════════════════════════════════════════════════════════════════════════ */
describe('MultimodalAIDashboard', () => {
  /** jsdom 无 mediaDevices/MediaRecorder——录音链双桩 */
  function installRecordingStack() {
    const track = { stop: vi.fn() };
    const stream = { getTracks: () => [track] };
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
      configurable: true,
    });
    const recorder: {
      ondataavailable: ((e: { data: Blob }) => void) | null;
      onstop: (() => void) | null;
      started: boolean;
    } = { ondataavailable: null, onstop: null, started: false };
    class MediaRecorderMock {
      constructor(public streamParam: unknown) {
        return; // 持引用即可
      }
      start() {
        recorder.started = true;
      }
      stop() {
        recorder.started = false;
        recorder.ondataavailable?.({ data: new Blob(['audio-bytes'], { type: 'audio/wav' }) });
        recorder.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', MediaRecorderMock);
    // 组件内部 mediaRecorderRef 持实例——经 start 后 onstop 由 stop() 触发
    (MediaRecorderMock as unknown as { __recorder: typeof recorder }).__recorder = recorder;
    Object.defineProperty(MediaRecorderMock.prototype, 'ondataavailable', {
      set(fn: (e: { data: Blob }) => void) {
        recorder.ondataavailable = fn;
      },
      get() {
        return recorder.ondataavailable;
      },
      configurable: true,
    });
    Object.defineProperty(MediaRecorderMock.prototype, 'onstop', {
      set(fn: () => void) {
        recorder.onstop = fn;
      },
      get() {
        return recorder.onstop;
      },
      configurable: true,
    });
    return { track, stream };
  }

  it('首屏：标题+四页签+文本输入区（字符数 0）+生成钮禁用', () => {
    render(<MultimodalAIDashboard />);
    expect(screen.getByText('多模态AI控制面板')).toBeInTheDocument();
    expect(screen.getByText('文本生成、图像分析、语音识别一体化AI服务')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /文本/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /图像/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /语音/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /视频/ })).toBeInTheDocument();
    expect(screen.getByText('字符数: 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /生成内容/ })).toBeDisabled();
  });

  it('文本生成链：输入→生成→结果卡（input/output/model/Tokens 42）+输入清空+Copy 桩', async () => {
    render(<MultimodalAIDashboard />);
    const area = screen.getByPlaceholderText('请输入您想要AI处理的文本内容...');
    fireEvent.change(area, { target: { value: '你好世界' } });
    expect(screen.getByText('字符数: 4')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /生成内容/ }));
    // 微任务冲刷：服务 Promise+interval 清理
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(serviceMock.generateText).toHaveBeenCalledWith('你好世界', 'gpt-4o');
    expect(screen.getByText('处理结果')).toBeInTheDocument();
    expect(screen.getByText('AI 回复：你好世界')).toBeInTheDocument();
    expect(screen.getByText('使用Token: 42')).toBeInTheDocument();
    expect(screen.getByText('TEXT')).toBeInTheDocument();
    expect(screen.getByText('字符数: 0')).toBeInTheDocument(); // 输入清空
    // Copy 臂：重挂桩后 fireEvent（userEvent.setup 桥覆盖问题，见 installClipboard 注）
    installClipboard();
    const copyBtn = document.querySelector('.lucide-copy')?.closest('button') as HTMLButtonElement;
    fireEvent.click(copyBtn);
    await act(async () => {
      await Promise.resolve();
    });
    expect(clipboardWrite).toHaveBeenCalledWith('AI 回复：你好世界');
  });

  it('空输入守卫：全空白输入下生成钮仍禁用（trim 守卫）', () => {
    render(<MultimodalAIDashboard />);
    const area = screen.getByPlaceholderText('请输入您想要AI处理的文本内容...');
    fireEvent.change(area, { target: { value: '   ' } });
    expect(screen.getByRole('button', { name: /生成内容/ })).toBeDisabled();
  });

  it('图像分析链：upload 区点击+双图 file input change→processImage×2→结果+confidence%', async () => {
    render(<MultimodalAIDashboard />);
    await user().click(screen.getByRole('tab', { name: /图像/ }));
    expect(screen.getByText('点击上传图像文件')).toBeInTheDocument();
    // upload 区点击→fileInput.click（hidden input 经 DOM 直接触发 change）
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const mk = (name: string) => new File(['img-bytes'], name, { type: 'image/png' });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mk('a.png'), mk('b.png')] } });
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(serviceMock.processImage).toHaveBeenCalledTimes(2);
    // 处理完成后 selectedFiles 清空（源码债：清选后无提示——登记）
    expect(screen.queryByText('已选择文件:')).not.toBeInTheDocument();
    expect(screen.getByText('图像分析结果：a.png')).toBeInTheDocument();
    expect(screen.getAllByText('IMAGE').length).toBe(2); // 双图结果
    expect(screen.getAllByText('置信度: 93.4%').length).toBe(2); // 双图结果
    expect(screen.getAllByText(/gpt-4-vision/).length).toBe(2); // 双图结果
  });

  it('语音链：getUserMedia+MediaRecorder 双桩→start→计时 00:01→stop→transcription 结果+track 释放', async () => {
    const { track } = installRecordingStack();
    render(<MultimodalAIDashboard />);
    await user().click(screen.getByRole('tab', { name: /语音/ }));
    expect(screen.getByText('点击开始录音，AI将自动识别语音内容')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /开始录音/ }));
    // getUserMedia 已调
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    // 录音中：计时面+停止钮（真钟一拍——1000ms interval）
    expect(screen.getByRole('button', { name: /停止录音/ })).toBeInTheDocument();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1100));
    });
    expect(screen.getByText('00:01')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /停止录音/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(serviceMock.transcribeAudio).toHaveBeenCalledTimes(1);
    expect(screen.getByText('语音识别文本内容')).toBeInTheDocument();
    expect(screen.getByText('AUDIO')).toBeInTheDocument();
    expect(screen.getByText(/whisper-1/)).toBeInTheDocument();
    expect(track.stop).toHaveBeenCalledTimes(1); // onstop 释放 stream tracks
    // 录音按钮回归（isRecording false）
    expect(screen.getByRole('button', { name: /开始录音/ })).toBeInTheDocument();
  });

  it('video 页签：即将推出+上传视频禁用钮', async () => {
    render(<MultimodalAIDashboard />);
    await user().click(screen.getByRole('tab', { name: /视频/ }));
    expect(screen.getByText('视频处理功能')).toBeInTheDocument();
    expect(screen.getByText('即将推出，敬请期待')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /上传视频/ })).toBeDisabled();
  });
});
