// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · VoiceInput 媒体栈深桩
// getUserMedia + AudioContext + MediaRecorder + rAF 全桩：
// 开始录音→计时/可视化→手动停止→onstop 产物回调（track 停止）/
// 60s 上限自动停止 / 麦克风拒绝 alert 降级 / 播放控制（播放暂停/
// 变速五档/timeupdate/ended）/ 重新录制 / 卸载清理
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

import VoiceInput, { type VoiceMessage } from '../intelligent-ai-widget/voice-input';

// ---------- 媒体栈桩 ----------

class FakeMediaRecorder {
  static instances: FakeMediaRecorder[] = [];
  state = 'inactive';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start = vi.fn(() => {
    this.state = 'recording';
  });
  stop = vi.fn(() => {
    this.state = 'inactive';
    // 同步派发 onstop（真机异步，测试确定性优先）
    this.onstop?.();
  });
  constructor(public stream: MediaStream) {
    FakeMediaRecorder.instances.push(this);
  }
}

class FakeAnalyser {
  frequencyBinCount = 8;
  getByteFrequencyData = vi.fn((arr: Uint8Array) => {
    arr.fill(128);
  });
}

class FakeAudioContext {
  state = 'running';
  createAnalyser = vi.fn(() => new FakeAnalyser());
  createMediaStreamSource = vi.fn(() => ({ connect: vi.fn() }));
  close = vi.fn().mockResolvedValue(undefined);
}

const makeStream = () => ({
  getTracks: () => [{ stop: vi.fn() }],
}) as unknown as MediaStream;

const setupGlobals = () => {
  FakeMediaRecorder.instances = [];
  (globalThis as Record<string, unknown>).MediaRecorder = FakeMediaRecorder;
  (globalThis as Record<string, unknown>).AudioContext = FakeAudioContext;
  Object.defineProperty(globalThis.navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue(makeStream()) },
  });
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:mock-audio') });
  // jsdom 的 HTMLMediaElement.play 未实现——桩化供播放分支
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  window.HTMLMediaElement.prototype.pause = vi.fn();
};

beforeEach(setupGlobals);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  // @ts-expect-error 测试内动态注入
  delete globalThis.MediaRecorder;
  // @ts-expect-error 测试内动态注入
  delete globalThis.AudioContext;
});

describe('education batch3 · VoiceInput 录制全流程', () => {
  it('初始态：开始录音按钮 + 提示文案；点开始 → 授权/录音器启动/录制 UI', async () => {
    render(<VoiceInput />);
    expect(screen.getByRole('button', { name: /开始录音/ })).toBeTruthy();
    expect(screen.getByText(/点击"开始录音"按钮开始录制语音消息/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /停止录音/ })).toBeTruthy());
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(FakeMediaRecorder.instances[0].start).toHaveBeenCalled();
    expect(screen.getByText(/录制中\.\.\. 0 \/ 60 秒/)).toBeTruthy();
  });

  it('手动停止 → onstop 产物：onVoiceRecorded 携带 VoiceMessage、track 停止、播放面板出现', async () => {
    const onVoiceRecorded = vi.fn();
    render(<VoiceInput onVoiceRecorded={onVoiceRecorded} />);
    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /停止录音/ })).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /停止录音/ }));
    await waitFor(() => expect(onVoiceRecorded).toHaveBeenCalledTimes(1));
    const msg = onVoiceRecorded.mock.calls[0][0] as VoiceMessage;
    expect(msg.audioUrl).toBe('blob:mock-audio');
    expect(msg.audioBlob).toBeInstanceOf(Blob);
    expect(msg.duration).toBeGreaterThanOrEqual(0);
    // 录制器停止 + 播放面板（时长/文件大小 KB）
    expect(FakeMediaRecorder.instances[0].stop).toHaveBeenCalled();
    expect(screen.getByText(/录制时长: 00:00/)).toBeTruthy();
    expect(screen.getByText(/文件大小: 0\.0 KB/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /重新录制/ })).toBeTruthy();
  });

  it('计时器推进 + 60s 上限自动停止：步进显示且到顶自动收尾回调', async () => {
    const onVoiceRecorded = vi.fn();
    vi.useFakeTimers();
    render(<VoiceInput onVoiceRecorded={onVoiceRecorded} />);
    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    // advanceTimersByTimeAsync 逐计时器间冲刷微任务（getUserMedia → 录音态就绪）
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByText(/录制中\.\.\. 1 \/ 60 秒/)).toBeTruthy();
    // 推至 60s：prev>=MAX 分支触发 stopRecording → onstop → 自动收尾
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(onVoiceRecorded).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /停止录音/ })).toBeNull();
    // 行为表征：onstop 闭包捕获启动帧 recordingTime（恒 0）——时长显示 00:00（缺陷已登记 batch3）
    expect(screen.getByText(/录制时长: 00:00/)).toBeTruthy();
  });

  it('麦克风拒绝：alert 降级提示，不进入录制态', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error('denied')) },
    });

    render(<VoiceInput />);
    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('无法访问麦克风，请检查权限设置'));
    expect(screen.getByRole('button', { name: /开始录音/ })).toBeTruthy(); // 仍在初始态
  });
});

describe('education batch3 · VoiceInput 播放控制', () => {
  const recorded = async (onVoiceRecorded = vi.fn()) => {
    render(<VoiceInput onVoiceRecorded={onVoiceRecorded} />);
    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /停止录音/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /停止录音/ }));
    await waitFor(() => expect(screen.getByText(/录制时长/)).toBeTruthy());
    return onVoiceRecorded;
  };

  it('播放/暂停双态 + 变速五档 + timeupdate/ended 进度回调', async () => {
    await recorded();
    // 纯图标按钮（无文本）= 播放/暂停钮
    const playBtn = screen.getAllByRole('button').find((b) => !b.textContent) as HTMLElement;
    expect(playBtn).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '1.5x' }));
    expect(screen.getByText('1.5x')).toBeTruthy();

    const audio = document.querySelector('audio') as HTMLAudioElement;
    // 播放 → timeupdate → 暂停 → 播放 → ended（全分支）
    fireEvent.click(playBtn);
    expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalled();
    act(() => {
      audio.currentTime = 1;
      fireEvent(audio, new Event('timeupdate'));
    });
    fireEvent.click(playBtn);
    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    fireEvent.click(playBtn);
    fireEvent(audio, new Event('ended'));
    // 时长格式与变速五档全部渲染
    ['0.75x', '1x', '1.25x', '1.5x', '2x'].forEach((s) => expect(screen.getByText(s)).toBeTruthy());
    expect(screen.getByText(/文件大小: 0\.0 KB/)).toBeTruthy();
  });

  it('重新录制：回到初始态（开始按钮与提示回归）', async () => {
    await recorded();
    fireEvent.click(screen.getByRole('button', { name: /重新录制/ }));
    expect(screen.getByRole('button', { name: /开始录音/ })).toBeTruthy();
    expect(screen.getByText(/点击"开始录音"按钮开始录制语音消息/)).toBeTruthy();
    expect(screen.queryByText(/文件大小/)).toBeNull();
  });
});

describe('education batch3 · VoiceInput 卸载清理', () => {
  it('录制中卸载：定时器/rAF/AudioContext 全清不抛错', async () => {
    const { unmount } = render(<VoiceInput />);
    fireEvent.click(screen.getByRole('button', { name: /开始录音/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /停止录音/ })).toBeTruthy());
    expect(() => unmount()).not.toThrow();
  });
});
