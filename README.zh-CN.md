# webrtc

[English](README.md) | 简体中文

纯 Lin WebRTC **WHIP / WHEP 与 SFU** 核心协议库（`v0.2.0`，`Lin >= 0.22.0`）——100% 安全 Lin（`0 unsafe`、`0 FFI`），可零警告交叉编译至全部 5 个目标（`native`、`x86_64-linux`、`x86_64-windows`、`wasm32-wasi`、`js-none`）。

## 核心特性

- **STUN / ICE-Lite（RFC 5389 / RFC 8445）**：
  - Binding Request / Response / Error 编解码（magic cookie `0x2112A442`）。
  - 支持 `XOR-MAPPED-ADDRESS`（IPv4/IPv6）、`USERNAME`、`PRIORITY`、`USE-CANDIDATE`、`ICE-CONTROLLING`、`ICE-CONTROLLED`、`ERROR-CODE`。
  - 支持 `MESSAGE-INTEGRITY`（恒定时间 HMAC-SHA1 校验）与 `FINGERPRINT`（IEEE CRC-32 XOR `0x5354554E`）。
  - `IceLiteAgent` 实施验证前 `3x` 防放大配额、有界对端表（`MAX_ICE_PEERS = 64`）以及 487 角色冲突处理。
- **SDP 协商（RFC 4566 / RFC 8829 / RFC 8841）**：
  - 严格的 `video` / `audio` / `application` 解析与 CRLF 序列化器（`ParseSdp`、`SerializeSdp`）。
  - 支持 `a=group:BUNDLE`、`a=msid-semantic`、`a=mid`、`a=ice-ufrag`、`a=ice-pwd`、`a=ice-options:trickle`、`a=fingerprint:sha-256`、`a=setup`、方向属性、`a=rtpmap`、`a=fmtp`、`a=rtcp-fb`（`nack`、`nack pli`、`ccm fir`）、`a=ssrc` 与 `a=candidate`。
  - 提供带严格校验的 `BuildIceLiteAnswer` 应答构造辅助函数。
- **DTLS 1.2 / 1.3 记录层与握手状态机**：
  - 13 字节记录头编解码、双 epoch 64 包抗重放窗口（`DtlsReplayWindow`）以及有界乱序握手分片重组（`DtlsFragmentReassembler`）。
  - 无状态 HMAC-SHA256 `HelloVerifyRequest` 抗 DoS Cookie 交换，结合恒定时间 Cookie 与指纹校验。
  - X25519 ECDHE + Ed25519 自签证书指纹固定（`a=fingerprint:sha-256`）、RFC 5764 `use_srtp` 协商与 `EXTRACTOR-dtls_srtp` 密钥导出。
- **SRTP / SRTCP（RFC 3711 & RFC 7714）**：
  - 支持 `SRTP_AEAD_AES_128_GCM` 与 `SRTP_AES128_CM_HMAC_SHA1_80`，含 48 位包索引 / ROC 回绕追踪与 64 包滑动防重放窗口。
- **RTCP 反馈、RS-FEC 与 1 对 N SFU 核心**：
  - 支持 Generic NACK（PT=205 FMT=1）、PLI（PT=206 FMT=1）、FIR（PT=206 FMT=4）及有界 RTP 重传环形缓冲区。
  - 基于 `lin-community/erasure` 的 Reed-Solomon 媒体包组纠删码（RS-FEC）。
  - 1 对 N SFU 转发器，为每个订阅端维护独立 SSRC、序列空间与 SRTP 上下文。
- **SFU Simulcast 多层选路（`q`/`h`/`f` = `180p`/`360p`/`720p`/`1080p`）**：
  - 支持 RFC 8285 单字节/双字节 RTP 扩展头解析（`FindRtpHeaderExt`、`BuildRtpWithOneByteExt`）与 RFC 8852 `rid` 提取（`ParseRtpRidExtension`）。
  - 内置 H.264（IDR/SPS/STAP-A/FU-A）与 VP8 关键帧检测，提供关键帧对齐切层、连续序列号/时间戳重写、掉层自动回退及节流 RFC 4585 PLI 自动下发（`SimulcastSelector`）。
- **RFC 8888 CCFB & WebRTC TWCC 与 AIMD/GCC 带宽估计**：
  - 完整编解码 RFC 8888 拥塞控制反馈（`PT=205, FMT=11`：`EncodeRfc8888Feedback`/`DecodeRfc8888Feedback`）与 WebRTC TWCC（`PT=205, FMT=15`：`EncodeTwccFeedback`/`DecodeTwccFeedback`）。
  - 延迟梯度过载检测 + 丢包率 AIMD/GCC 估算器（`GccBandwidthEstimator`），带防抖保持窗驱动 `SimulcastSelector` 自动降档与升档。
- **RFC 6464 音量扩展与活跃发言人 Top-K 追踪**：
  - 支持 `urn:ietf:params:rtp-hdrext:ssrc-audio-level` 编解码（`ParseRtpAudioLevel`、`BuildRtpWithAudioLevel`）及带 EWMA 平滑、dB 迟滞防闪烁、持续挑战窗与挂起衰减的 `ActiveSpeakerTracker`。
- **DataChannel SFU 房间中继（RFC 8831 / RFC 8832 DCEP）**：
  - 支持 `DATA_CHANNEL_OPEN`/`DATA_CHANNEL_ACK` 编解码及有界房间中继（`DataChannelRelay`），覆盖可靠聊天（`ReliableOrdered`）、限次重传白板（`PartialRetransmit*`）与限时过期实时字幕（`PartialLifetime*`），背压下优先保护可靠信道。
- **Sans-IO WHIP / WHEP 会话管理器（`WhipWhepServer`）**：
  - 支持 `POST /whip`、`DELETE /whip/<id>`、`POST /whep`、`PATCH /whep/<id>`（Trickle ICE + `ETag`/`If-Match`）与 `DELETE /whep/<id>`。
  - 恒定时间 Bearer Token 校验以及 RFC 7983 UDP 报文解复用（STUN / DTLS / SRTP / SRTCP）。

## 安装

在 `lin.toml` 中添加依赖（要求 `lin = ">=0.22.0"`）：

```toml
[dependencies]
webrtc = { pkg = "lin-community/webrtc", version = "^0.2.0" }
```

## 快速上手

```lin
import webrtc

let identity = webrtc.DtlsIdentity.FromSeed(seedBytes, "webrtc.local")
let addr = webrtc.StunAddr.NewV4(127u8, 0u8, 0u8, 1u8, 5000u16)

var server = webrtc.WhipWhepServer.New(webrtc.WhipWhepConfig{
	bearerToken: "secret-token"
	iceAddr: addr
	identity: identity
	cookieSecret: cookieKey
	preferredProfile: .AeadAes128Gcm
	maxSessions: 32
})

let resp = server.HandleHttp(req)
// 将收到的 UDP 报文传入 server.ProcessUdpPacket(...)
```

## 基准测试

在 Apple Silicon（`aarch64-macos`，`Lin 0.22.0`，`lin bench --opt speed --time 100ms --samples 3 .`）上实测：

| 基准项 | 0.2.0 中位数 | 吞吐 / 内存 |
| --- | ---: | ---: |
| `BenchSimulcastRoutePacket` | **`42.4 ns`** | `26.33 GB/s`，`0 B / 0 allocs` |
| `BenchAudioLevelParseAndTrack` | **`961.3 ns`** | `36.7 MB/s`，`258 B / 6 allocs` |
| `BenchTwccDecodeAndEstimate` | **`1.2 us`** | `35.3 MB/s`，`496 B / 4 allocs` |
| `BenchDataChannelRelayFanout` | **`1.8 us`** | `74.7 MB/s`，`879 B / 10 allocs` |
| `BenchSrtpGcmSealUnseal` | **`1.4 us`** | `797.6 MB/s`，`0 B / 0 allocs` |
| `BenchStunBindingIntegrity` | **`3.4 us`** | `28.1 MB/s`，`38 B / 1 alloc` |
| `BenchSdpOfferAnswer` | **`15.6 us`** | `62.9 MB/s`，`6.2 KB / 57 allocs` |
| `BenchSrtpCmHmacSealUnseal` | **`31.8 us`** | `36.4 MB/s`，`0 B / 0 allocs` |
| `BenchRsFecRecover` | **`291.4 us`** | `54.2 MB/s`，`47.3 KB / 83 allocs` |

## 跨目标支持与状态说明

- 已通过 `native --include-tests`、`x86_64-linux`、`x86_64-windows`、`wasm32-wasi` 与 `js-none` 零警告检查。
- 依赖：`lin-community/erasure`（`>=0.1.0`）。
- **状态与限制**：单元测试、协议向量、RS-FEC、SFU Simulcast/TWCC/活跃发言人/DataChannel 与原生 UDP 回环测试全部通过（`16/16`，覆盖默认、`--opt speed` 与 `--race`）。与外部真实浏览器（Chrome / Firefox / Safari）的互通测试尚待开展。

## 验证

```bash
lin fmt --check .
lin check --deny-warnings --include-tests .
lin check --target x86_64-linux --deny-warnings .
lin check --target wasm32-wasi --deny-warnings .
lin test --no-cache .
```

## 许可证

Apache-2.0 — 详见 [LICENSE](LICENSE)。
