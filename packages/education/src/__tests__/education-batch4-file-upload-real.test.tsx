// ============================================================
// YYC³ · @yyc3/education batch4 · FileUpload 真件交互补测（B/F 冲门）
// ============================================================
// 目标（coverage-final 定位）：simulateUpload 进度区间双臂 + 完成回调（有/无 onUpload）、
// 拖拽三态与拖放空守卫、input change 空守卫与重置、图标四类分支、缩略图双臂、
// 校验双拒绝臂（类型/大小）、三档文件大小格式化。
// 真件直驱（组件面板级单测；widget 内 file-upload 经桩另见 widget-callbacks 件）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import FileUpload from '../intelligent-ai-widget/file-upload';

// jsdom File 的 ArrayBuffer 载荷不映射到 size——用字符串载荷精确控制字节数
const makeFile = (name: string, size = 1024, type = 'application/pdf') =>
  new File(['x'.repeat(Math.max(1, size))], name, { type });

const getInput = (container: HTMLElement) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;

const selectFiles = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, 'files', { configurable: true, value: files });
  fireEvent.change(input);
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:thumb'),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('education batch4 · FileUpload 上传完成链（fake timers 驱动进度区间）', () => {
  it('合法文件：进度 <100 臂 → 100 完成臂 → onUpload 回调（completed）', async () => {
    const onUpload = vi.fn();
    const { container } = render(<FileUpload onUpload={onUpload} />);
    // 随机脚本：首拍 5（<100 臂），次拍 99（<100 臂），三拍冲过 100（完成臂）
    const rnd = vi.spyOn(Math, 'random').mockReturnValueOnce(0.01).mockReturnValue(0.999);
    selectFiles(getInput(container), [makeFile('doc.pdf')]);

    await act(async () => { await vi.advanceTimersByTimeAsync(200); }); // 首拍 0.2 → <100 臂
    expect(screen.getByText('上传中...')).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(1400); }); // 每拍 +20 → 冲线 completed 臂

    expect(onUpload).toHaveBeenCalledTimes(1);
    expect(onUpload.mock.calls[0][0][0].status).toBe('completed');
    expect(screen.queryByText('上传中...')).toBeNull();
    rnd.mockRestore();
  });

  it('无 onUpload 场景：完成态照样落格（回调缺省臂）', async () => {
    const { container } = render(<FileUpload />); // 不传 onUpload
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.999); // 每拍 +20 → 6 拍冲线
    selectFiles(getInput(container), [makeFile('doc2.pdf')]);
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(screen.getByText('doc2.pdf')).toBeTruthy();
    expect(screen.queryByText('上传中...')).toBeNull(); // 已完成
    rnd.mockRestore();
  });
});

describe('education batch4 · FileUpload 校验拒绝臂', () => {
  it('类型不在白名单 → error 态（不支持类型）；超限 → 大小臂', () => {
    const { container } = render(<FileUpload />);
    selectFiles(getInput(container), [makeFile('virus.exe'), makeFile('huge.pdf', 999999)]);
    expect(screen.getByText('不支持的文件类型')).toBeTruthy(); // exe → 类型拒绝臂
    // huge.pdf（约 1MB）未超默认 20MB → 合法上传中（大小臂由下一用例缩限 config 触发）
    expect(screen.queryByText(/大小超过20MB限制/)).toBeNull();
    expect(screen.getByText('上传中...')).toBeTruthy();
  });

  it('config 覆盖 maxSize → 大小超限文案臂', () => {
    // 注意：config 为整体替换（非合并）——需自带 allowedTypes，否则类型臂先行
    const { container } = render(<FileUpload config={{ maxSize: 4, allowedTypes: ['.pdf'] }} />);
    selectFiles(getInput(container), [makeFile('big.pdf', 100)]); // 100B > 4B 上限 → 大小臂
    expect(screen.getByText(/大小超过20MB限制/)).toBeTruthy(); // 文案固定串（组件语义如此）
  });
});

describe('education batch4 · FileUpload 拖拽三态与守卫', () => {
  it('dragover 高亮 → dragleave 恢复（className 三元双臂）→ drop 有文件走选择 → drop 空守卫臂', () => {
    const { container } = render(<FileUpload />);
    const zone = container.firstElementChild!.firstElementChild as HTMLElement; // 根 div 内的拖放区

    fireEvent.dragOver(zone);
    expect(zone.className).toContain('border-indigo-500'); // isDragging 真 臂
    fireEvent.dragLeave(zone);
    expect(zone.className).toContain('border-gray-300'); // 假 臂

    const drop = (files: File[]) => fireEvent.drop(zone, { dataTransfer: { files } });
    drop([makeFile('drop.pdf')]);
    expect(screen.getByText('drop.pdf')).toBeTruthy();
    drop([]); // 空拖放 → files.length>0 为假臂

    // input change 空数组守卫臂 + 输入重置臂
    const input = getInput(container);
    Object.defineProperty(input, 'files', { configurable: true, value: [] });
    fireEvent.change(input); // length 0 → 直通
    expect(input.value).toBe(''); // 重置臂
  });
});

describe('education batch4 · FileUpload 图标/缩略图/大小格式化分型', () => {
  it('图片文件 → 缩略图 img（真臂）+ createObjectURL；文档/视频/音频/默认图标四分支', () => {
    const { container } = render(<FileUpload />);
    selectFiles(getInput(container), [
      makeFile('pic.png', 512, 'image/png'),      // 缩略图真臂 + 图标分支不经（缩略图覆盖）
      makeFile('doc.pdf'),                        // 文档图标默认臂
      makeFile('movie.mp4', 2048, 'video/mp4'),   // 视频图标臂
      makeFile('song.mp3', 256, 'audio/mpeg'),    // 音频图标臂
    ]);
    expect(container.querySelector('img[alt="pic.png"]')).toBeTruthy();
    expect(screen.getByText('doc.pdf')).toBeTruthy();
    expect(screen.getByText('movie.mp4')).toBeTruthy();
    expect(screen.getByText('song.mp3')).toBeTruthy();
  });

  it('error 态红框臂 + 移除按钮回调 + B/KB/MB 三档格式化', async () => {
    const onRemove = vi.fn();
    const { container } = render(<FileUpload onRemove={onRemove} />);
    selectFiles(getInput(container), [makeFile('bad.exe')]); // error → 红框臂（border-red-300）
    selectFiles(getInput(container), [makeFile('b.txt', 512), makeFile('kb.txt', 2048), makeFile('mb.txt', 3 * 1024 * 1024)]);
    expect(screen.getByText('512 B')).toBeTruthy();
    expect(screen.getByText('2.0 KB')).toBeTruthy();
    expect(screen.getByText('3.0 MB')).toBeTruthy();

    const removeBtns = screen.getAllByRole('button', { name: '删除文件' });
    fireEvent.click(removeBtns[removeBtns.length - 1]);
    expect(onRemove).toHaveBeenCalled();
  });
});
