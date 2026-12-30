# webrtc

English | [简体中文](README.zh-CN.md)

Pure-Lin WebRTC **WHIP / WHEP & SFU** protocol core (`v0.1.1`, `Lin >= 0.22.0-rc.1`) — 100% safe Lin (`0 unsafe`, `0 FFI`), cross-compiling cleanly across all 5 targets (`native`, `x86_64-linux`, `x86_64-windows`, `wasm32-wasi`, `js-none`).

## Features

- **STUN / ICE-Lite (RFC 5389 / RFC 8445)**:
  - Binding Request / Response / Error codec with magic cookie `0x2112A442`.
  - `XOR-MAPPED-ADDRESS` (IPv4 & IPv6), `USERNAME`, `PRIORITY`, `USE-CANDIDATE`, `ICE-CONTROLLING`, `ICE-CONTROLLED`, `ERROR-CODE`.
  - `MESSAGE-INTEGRITY` (HMAC-SHA1 with constant-time verification) and `FINGERPRINT` (IEEE CRC-32 XOR `0x5354554E`).
  - `IceLiteAgent` with `3x` pre-verification anti-amplification budget, bounded peer table (`MAX_ICE_PEERS = 64`), and 487 Role Conflict handling.
- **SDP Offer / Answer (RFC 4566 / RFC 8829 / RFC 8841)**:
  - Strict parser & CRLF serializer (`ParseSdp`, `SerializeSdp`) for `video`, `audio`, and `application` media descriptions.
  - Supports `a=group:BUNDLE`, `a=msid-semantic`, `a=mid`, `a=ice-ufrag`, `a=ice-pwd`, `a=ice-options:trickle`, `a=fingerprint:sha-256`, `a=setup`, directions, `a=rtpmap`, `a=fmtp`, `a=rtcp-fb` (`nack`, `nack pli`, `ccm fir`), `a=ssrc`, and `a=candidate`.
  - `BuildIceLiteAnswer` helper with strict validation.
- **DTLS 1.2 / 1.3 Record & Handshake State Machine**:
  - 13-byte record header codec, dual-epoch 64-packet anti-replay windows (`DtlsReplayWindow`), and bounded out-of-order handshake fragment reassembly (`DtlsFragmentReassembler`).
  - Stateless HMAC-SHA256 `HelloVerifyRequest` cookie exchange with constant-time cookie/fingerprint checks.
  - X25519 ECDHE + Ed25519 self-signed certificate pinning (`a=fingerprint:sha-256`), RFC 5764 `use_srtp` negotiation, and `EXTRACTOR-dtls_srtp` key exporter.
- **SRTP / SRTCP (RFC 3711 & RFC 7714)**:
  - `SRTP_AEAD_AES_128_GCM` and `SRTP_AES128_CM_HMAC_SHA1_80` with 48-bit index / ROC wraparound tracking and 64-packet anti-replay windows.
- **RTCP Feedback, RS-FEC & 1-to-N SFU Core**:
  - Generic NACK (PT=205 FMT=1), PLI (PT=206 FMT=1), and FIR (PT=206 FMT=4) with bounded RTP retransmission ring buffer.
  - `lin-community/erasure`-backed Reed-Solomon media packet group FEC.
  - 1-to-N SFU router with independent per-subscriber SSRCs, sequence spaces, and SRTP contexts.
- **Sans-IO WHIP / WHEP Session Manager (`WhipWhepServer`)**:
  - `POST /whip`, `DELETE /whip/<id>`, `POST /whep`, `PATCH /whep/<id>` (Trickle ICE + `ETag`/`If-Match`), `DELETE /whep/<id>`.
  - Constant-time Bearer token verification and RFC 7983 UDP datagram demultiplexing (STUN / DTLS / SRTP / SRTCP).

## Installation

Add `webrtc` to your `lin.toml` (requires `lin = ">=0.22.0"`):

```toml
[dependencies]
webrtc = { pkg = "lin-community/webrtc", version = "^0.1.1" }
```

## Quick Start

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
// Feed incoming UDP datagrams to server.ProcessUdpPacket(...)
```

## Benchmarks

Verified on Apple Silicon (`aarch64-macos`, `Lin 0.22.0-rc.1`, `lin bench --opt speed --samples 5 --time 200ms .`):

| Benchmark | 0.1.0 | 0.1.1 | Speedup | Throughput / Memory |
| --- | ---: | ---: | ---: | --- |
| `BenchSrtpGcmSealUnseal` | `1.4 us` | **`1.4 us`** | `1.01x` | `852.7 MB/s`, `0 B / 0 allocs` |
| `BenchSrtpCmHmacSealUnseal` | `202.9 us` | **`32.9 us`** | **`6.17x`** | `35.1 MB/s`, `0 B / 0 allocs` |
| `BenchStunBindingIntegrity` | `5.5 us` | **`3.8 us`** | **`1.45x`** | `24.9 MB/s`, `30 B / 1 alloc` |
| `BenchSdpOfferAnswer` | `33.9 us` | **`16.2 us`** | **`2.09x`** | `60.8 MB/s`, `9.2 KB / 70 allocs` |
| `BenchRsFecRecover` | `377.6 us` | **`284.1 us`** | **`1.33x`** | `55.6 MB/s`, `48.0 KB / 84 allocs` |

## Cross-Target Support & Status

- Checked with zero warnings on `native --include-tests`, `x86_64-linux`, and `wasm32-wasi`.
- Dependency: `lin-community/erasure` (`>=0.1.0`).
- **Status / Honest Limits**: Unit, protocol, RS-FEC, and live UDP loopback tests pass (`9/9`). External interoperability testing against real WebRTC browsers (Chrome / Firefox / Safari) is pending.

## Verification

```bash
lin fmt --check .
lin check --deny-warnings --include-tests .
lin check --target x86_64-linux --deny-warnings .
lin check --target wasm32-wasi --deny-warnings .
lin test --no-cache .
```

## License

Apache-2.0 — see [LICENSE](LICENSE).
