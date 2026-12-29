# webrtc-lite

Pure-Lin WebRTC-Lite **WHIP / WHEP & SFU** protocol core — 100% safe Lin (`0 unsafe`, `0 FFI`), cross-compiling cleanly to native (`aarch64-macos`, `x86_64-linux`) and `wasm32-wasi`.

## Features

- **STUN / ICE-Lite (RFC 5389 / RFC 8445)**:
  - Binding Request / Response / Error codec with magic cookie `0x2112A442`
  - `XOR-MAPPED-ADDRESS` (IPv4 & IPv6), `USERNAME`, `PRIORITY`, `USE-CANDIDATE`, `ICE-CONTROLLING`, `ICE-CONTROLLED`, `ERROR-CODE`
  - `MESSAGE-INTEGRITY` (RFC 5389 HMAC-SHA1 with constant-time verification) and `FINGERPRINT` (IEEE CRC-32 XOR `0x5354554E`)
  - ICE-Lite server agent with 3× pre-verification anti-amplification budget, bounded peer table, and 487 Role Conflict handling
- **SDP Offer / Answer (RFC 4566 / RFC 8829 / RFC 8841)**:
  - Strict parser & CRLF serializer for session and media (`video`, `audio`, `application`) descriptions
  - Full support for `a=group:BUNDLE`, `a=msid-semantic`, `a=mid`, `a=ice-ufrag`, `a=ice-pwd`, `a=ice-options:trickle`, `a=fingerprint:sha-256`, `a=setup`, directions, `a=rtpmap`, `a=fmtp`, `a=rtcp-fb` (`nack`, `nack pli`, `ccm fir`), `a=ssrc`, `a=candidate`
  - Offer → ICE-Lite Answer negotiation helper with strict validation
- **DTLS 1.2 / 1.3 Record & Handshake State Machine**:
  - 13-byte record header codec, 64-packet per-epoch anti-replay window, bounded out-of-order handshake fragment reassembly
  - Stateless HMAC-SHA256 `HelloVerifyRequest` anti-DoS cookie exchange
  - X25519 ECDHE key agreement + Ed25519 self-signed certificate with constant-time SDP `a=fingerprint:sha-256` pinning
  - RFC 5764 `use_srtp` negotiation (`SRTP_AEAD_AES_128_GCM` / `SRTP_AES128_CM_HMAC_SHA1_80`) and `EXTRACTOR-dtls_srtp` key exporter
- **SRTP / SRTCP (RFC 3711 & RFC 7714)**:
  - `SRTP_AEAD_AES_128_GCM` (RFC 7714) and `SRTP_AES128_CM_HMAC_SHA1_80` (RFC 3711)
  - 48-bit packet index with RFC 3711 Appendix A ROC wraparound tracking and 64-packet sliding anti-replay windows for both SRTP and SRTCP (`E`-flag + 31-bit index)
- **RTCP Feedback, RS-FEC & 1-to-N SFU Core**:
  - RFC 4585 Generic NACK (PT=205 FMT=1, PID+BLP), PLI (PT=206 FMT=1), RFC 5104 FIR (PT=206 FMT=4)
  - Bounded RTP retransmission ring buffer
  - `erasure`-backed Reed-Solomon media packet group FEC (recovering 15%+ / 20% burst & random packet loss)
  - 1-to-N SFU router with independent per-subscriber SSRCs, sequence spaces, and SRTP contexts
- **Sans-IO WHIP / WHEP Session Manager**:
  - `POST /whip`, `DELETE /whip/<id>`, `POST /whep`, `PATCH /whep/<id>` (Trickle ICE + `ETag`/`If-Match`), `DELETE /whep/<id>`
  - Constant-time Bearer token verification and RFC 7983 UDP datagram demultiplexing (STUN / DTLS / SRTP / SRTCP)

## License

Apache-2.0. See [LICENSE](LICENSE).
