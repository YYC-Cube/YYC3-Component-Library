// ============================================================
// YYC³ · @yyc3/lib utils（S3 AI 域滚动批·通用基础件第二批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/network-utils.ts
// 意图保留：网络配置（WS URL 推导/持久化/重置）+ WebRTC 本机 IP + 连接测试四式
// 改造点：① NetworkInterface/NetworkConfig/ConnectionTestResult/NetworkMode 类型随件内联
//            （源散于 ../types；三类型网络通用语义，单点使用收拢）
//         ② STORAGE_KEY 裸键 "network_config" → "yyc3_network_config"
//            （键空间隔离，mockDB yyc3_mock_ 同款先例；lib 无存量用户）
// ============================================================

export interface NetworkInterface {
  name: string
  type: string
  ip: string
  status: 'active' | 'inactive' | 'unknown'
}

/** 网络配置模式 */
export type NetworkMode = 'auto' | 'wifi' | 'manual'

/** 网络配置项 */
export interface NetworkConfig {
  serverAddress: string
  port: string
  nasAddress: string
  wsUrl: string
  mode: NetworkMode
}

/** 连接测试结果 */
export interface ConnectionTestResult {
  success: boolean
  latency: number
  error?: string
}

/** 根据服务器地址和端口自动生成 WebSocket URL */
export function generateWsUrl(address: string, port: string): string {
  return `ws://${address}:${port}/ws`
}

// RF-001: DEFAULT_NETWORK_CONFIG.wsUrl 由 serverAddress+port 推导，保持内部一致
const _DEFAULT_SERVER = 'localhost'
const _DEFAULT_PORT = '3113'

export const DEFAULT_NETWORK_CONFIG: NetworkConfig = {
  serverAddress: _DEFAULT_SERVER,
  port: _DEFAULT_PORT,
  nasAddress: `${_DEFAULT_SERVER}:9898`,
  wsUrl: generateWsUrl(_DEFAULT_SERVER, _DEFAULT_PORT),
  mode: 'auto',
}

const STORAGE_KEY = 'yyc3_network_config'

/** 从 localStorage 读取网络配置（存量覆盖默认值） */
export function loadNetworkConfig(): NetworkConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return { ...DEFAULT_NETWORK_CONFIG, ...JSON.parse(stored) }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_NETWORK_CONFIG }
}

/** 保存网络配置到 localStorage */
export function saveNetworkConfig(config: NetworkConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

/** 重置网络配置 */
export function resetNetworkConfig(): NetworkConfig {
  localStorage.removeItem(STORAGE_KEY)
  return { ...DEFAULT_NETWORK_CONFIG }
}

/** WebRTC 获取本机 IP（浏览器环境；不可用回退 127.0.0.1） */
export async function getLocalIP(): Promise<string> {
  try {
    const pc = new RTCPeerConnection({ iceServers: [] })
    pc.createDataChannel('test')
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)

    const sdp = offer.sdp || ''
    const regex = /c=IN IP4 (\d+\.\d+\.\d+\.\d+)/
    const match = sdp.match(regex)
    pc.close()

    if (match && match[1] && match[1] !== '0.0.0.0') {
      return match[1]
    }
  } catch {
    // WebRTC 不可用
  }
  return '127.0.0.1'
}

/** 检测网络接口信息（WebRTC + navigator.connection 推导；接口列表为模拟） */
export async function getNetworkInterfaces(): Promise<NetworkInterface[]> {
  const ip = await getLocalIP()
  const connection = (navigator as { connection?: { effectiveType?: string; type?: string } }).connection
  const effectiveType = connection?.effectiveType || 'unknown'
  const isWifi = effectiveType === '4g' || connection?.type === 'wifi'

  const interfaces: NetworkInterface[] = [
    {
      name: isWifi ? 'wlan0' : 'en0',
      type: isWifi ? 'WiFi' : '有线以太网',
      ip,
      status: navigator.onLine ? 'active' : 'inactive',
    },
  ]

  // 非回环 IP 时补充模拟回环接口
  if (ip !== '127.0.0.1') {
    interfaces.push({
      name: 'lo0',
      type: 'Loopback',
      ip: '127.0.0.1',
      status: 'active',
    })
  }

  return interfaces
}

/** 测试 WebSocket 连接（超时/拒绝/关闭三臂结构化结果） */
export function testWebSocketConnection(url: string, timeoutMs = 5000): Promise<ConnectionTestResult> {
  return new Promise((resolve) => {
    const start = Date.now()
    let resolved = false

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true
        resolve({ success: false, latency: timeoutMs, error: '连接超时' })
      }
    }, timeoutMs)

    try {
      const ws = new WebSocket(url)

      ws.onopen = () => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          const latency = Date.now() - start
          ws.close()
          resolve({ success: true, latency })
        }
      }

      ws.onerror = () => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          const latency = Date.now() - start
          resolve({ success: false, latency, error: '连接被拒绝' })
        }
      }

      ws.onclose = (event) => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          const latency = Date.now() - start
          resolve({
            success: false,
            latency,
            error: event.reason || '连接已关闭',
          })
        }
      }
    } catch (err: unknown) {
      if (!resolved) {
        resolved = true
        clearTimeout(timer)
        resolve({
          success: false,
          latency: Date.now() - start,
          error: (err as { message?: string })?.message || '网络不可达',
        })
      }
    }
  })
}

/** 测试 HTTP 端点可达性（HEAD + no-cors；AbortError 归超时） */
export async function testHTTPConnection(url: string, timeoutMs = 5000): Promise<ConnectionTestResult> {
  const start = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      mode: 'no-cors',
    })
    clearTimeout(timer)
    return { success: true, latency: Date.now() - start }
  } catch (err: unknown) {
    clearTimeout(timer)
    return {
      success: false,
      latency: Date.now() - start,
      error: err instanceof Error && err.name === 'AbortError' ? '连接超时' : '网络不可达',
    }
  }
}
