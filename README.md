# webrtc-lite

English | [简体中文](README.zh-CN.md)

Pure-Lin WebRTC-Lite **WHIP / WHEP & SFU** protocol core (`v0.1.0`, `Lin >= 0.22.0`) — 100% safe Lin (`0 unsafe`, `0 FFI`), cross-compiling cleanly to native (`aarch64-macos`, `x86_64-linux`) and `wasm32-wasi`.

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

Add `webrtc-lite` to your `lin.toml` (requires `lin = ">=0.22.0"`):

```toml
[dependencies]
webrtc_lite = { pkg = "lin-community/webrtc-lite", version = ">=0.1.0" }
```

## Quick Start

```lin
import webrtc_lite

let identity = webrtc_lite.DtlsIdentity.FromSeed(seedBytes, "webrtc-lite.local")
let addr = webrtc_lite.StunAddr.NewV4(127u8, 0u8, 0u8, 1u8, 5000u16)

var server = webrtc_lite.WhipWhepServer.New(webrtc_lite.WhipWhepConfig{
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

Verified on `Lin 0.22.0-dev` snapshot (native, commit `b7f3bdc`):

| Benchmark | Time | Throughput / Memory |
| --- | --- | --- |
| `BenchSrtpGcmSealUnseal` | `1.4 us` | `807.5 MB/s`, `0 B` |
| `BenchSrtpCmHmacSealUnseal` | `188.5 us` | `0 B` |
| `BenchStunBindingIntegrity` | `4.9 us` | — |
| `BenchSdpOfferAnswer` | `29.9 us` | — |
| `BenchRsFecRecover` | `293.3 us` | — |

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
