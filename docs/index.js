(() => {
  "use strict";

  const THEME_KEY = "lin-doc-theme";
  const root = document.documentElement;
  const isZh = root.dataset.defaultLang === "zh" || root.lang.toLowerCase().startsWith("zh");

  // Theme toggle
  const themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch {}
    });
  }

  // Mobile nav toggle
  const menuBtn = document.getElementById("menuBtn");
  const mainNav = document.getElementById("mainNav");
  if (menuBtn && mainNav) {
    menuBtn.addEventListener("click", () => {
      const open = !mainNav.classList.contains("open");
      mainNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Copy helpers
  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (btn) {
      const label = btn.querySelector("[data-copy-label]");
      const orig = label ? label.textContent : null;
      if (label) {
        label.textContent = isZh ? "已复制" : "Copied";
        setTimeout(() => { label.textContent = orig; }, 1400);
      }
    }
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-copy") || "";
      if (text) copyText(text, btn);
    });
  });

  // Domain Interactive Proof Block: WebRTC Media Pipeline & Packet Overhead Inspector
  const stagesEl = document.getElementById("pipelineStages");
  const metricsEl = document.getElementById("pipelineMetrics");
  const badgesEl = document.getElementById("pipelineBadges");
  const codeOut = document.getElementById("pipelineCodeOut");
  const copyBtn = document.getElementById("copyPipelineCode");

  if (stagesEl && metricsEl && codeOut) {
    const state = {
      srtp: "gcm",     // gcm | cm
      dtls: "1.2",     // 1.2 | 1.3
      rtcp: "nack",    // nack | pli | fir
      fec: "k16m4"     // off | k16m2 | k16m4
    };

    const SRTP_META = {
      gcm: {
        enumName: ".AeadAes128Gcm",
        profileId: "0x0007",
        label: "SRTP_AEAD_AES_128_GCM",
        rfc: "RFC 7714",
        saltBytes: 12,
        rtpTag: 16,
        srtcpAdd: 20,
        benchTime: "1.4 us",
        benchTp: "852.7 MB/s",
        benchAlloc: "0 B / 0 allocs"
      },
      cm: {
        enumName: ".Aes128CmHmacSha1_80",
        profileId: "0x0001",
        label: "SRTP_AES128_CM_HMAC_SHA1_80",
        rfc: "RFC 3711",
        saltBytes: 14,
        rtpTag: 10,
        srtcpAdd: 14,
        benchTime: "32.9 us",
        benchTp: "35.1 MB/s",
        benchAlloc: "0 B / 0 allocs"
      }
    };

    const DTLS_META = {
      "1.2": {
        wireHex: "0xFEFD",
        constName: "DTLS_VERSION_1_2",
        rfc: "RFC 6347",
        noteEn: "Default handshake + stateless HVR cookie + 13B record hdr",
        noteZh: "默认握手版本 + 无状态 HVR Cookie + 13B 记录头"
      },
      "1.3": {
        wireHex: "0xFEFC",
        constName: "DTLS_VERSION_1_3",
        rfc: "RFC 9147",
        noteEn: "Record codec version 0xFEFC + dual-epoch 64-pkt replay",
        noteZh: "记录层支持 0xFEFC 版本标识 + 双 epoch 64 包防重放"
      }
    };

    const RTCP_META = {
      nack: {
        ptFmt: "PT=205 FMT=1",
        plainBytes: 16,
        label: "Generic NACK (RFC 4585)",
        detailEn: "12B header + 4B PID/BLP entry; resolves from RtpRetransmitBuffer",
        detailZh: "12B 头部 + 4B PID/BLP；从 RtpRetransmitBuffer 环形缓存重传",
        code: [
          "let nack = webrtc.RtcpNack.FromMissingSeqs(1u32, pubSsrc, [104u16, 106u16].AsSlice())",
          "let rtcpWire = try webrtc.EncodeRtcpNack(nack)",
          "let srtcpWire = try subSendSrtp.ProtectRtcp(rtcpWire.AsSlice())"
        ]
      },
      pli: {
        ptFmt: "PT=206 FMT=1",
        plainBytes: 12,
        label: "PLI (RFC 4585)",
        detailEn: "Fixed 12B Picture Loss Indication; SFU relays keyframe request",
        detailZh: "固定 12B 图像丢失指示；SFU 自动转发关键帧请求至推流端",
        code: [
          "let pli = webrtc.RtcpPli{ senderSsrc: 1u32; mediaSsrc: pubSsrc }",
          "let rtcpWire = webrtc.EncodeRtcpPli(pli)",
          "let srtcpWire = try subSendSrtp.ProtectRtcp(rtcpWire.AsSlice())"
        ]
      },
      fir: {
        ptFmt: "PT=206 FMT=4",
        plainBytes: 20,
        label: "FIR (RFC 5104)",
        detailEn: "12B header + 8B FCI (SSRC + seqNr); triggers IDR keyframe",
        detailZh: "12B 头部 + 8B FCI（SSRC + seqNr）；触发推流端生成 IDR 关键帧",
        code: [
          "let fir = webrtc.RtcpFir{ senderSsrc: 1u32; mediaSsrc: pubSsrc; entries: [webrtc.FirEntry{ ssrc: pubSsrc; seqNr: 1u8 }] }",
          "let rtcpWire = try webrtc.EncodeRtcpFir(fir)",
          "let srtcpWire = try subSendSrtp.ProtectRtcp(rtcpWire.AsSlice())"
        ]
      }
    };

    const FEC_META = {
      off: {
        parity: 0,
        labelEn: "Off (0% parity)",
        labelZh: "关闭（0% 冗余）",
        lossTol: "0%",
        overheadPct: "0%",
        benchNote: null
      },
      k16m2: {
        parity: 2,
        labelEn: "k=16, m=2 (+12.5% parity)",
        labelZh: "k=16, m=2（+12.5% 校验包）",
        lossTol: "11.1%",
        overheadPct: "+12.5%",
        benchNote: "284.1 us · 55.6 MB/s (BenchRsFecRecover)"
      },
      k16m4: {
        parity: 4,
        labelEn: "k=16, m=4 (+25.0% parity)",
        labelZh: "k=16, m=4（+25.0% 校验包）",
        lossTol: "20.0%",
        overheadPct: "+25.0%",
        benchNote: "284.1 us · 55.6 MB/s (BenchRsFecRecover)"
      }
    };

    function bindGroup(attr, key) {
      const btns = document.querySelectorAll(`[data-${attr}]`);
      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          state[key] = btn.getAttribute(`data-${attr}`);
          btns.forEach((b) => b.classList.toggle("active", b === btn));
          render();
        });
      });
    }

    function addStage(name, detail, bytes) {
      const row = document.createElement("div");
      row.className = "stage-row";
      const left = document.createElement("div");
      const n = document.createElement("div");
      n.className = "stage-name";
      n.textContent = name;
      const d = document.createElement("div");
      d.className = "stage-detail";
      d.textContent = detail;
      left.appendChild(n);
      left.appendChild(d);
      const b = document.createElement("span");
      b.className = "stage-bytes";
      b.textContent = bytes;
      row.appendChild(left);
      row.appendChild(b);
      stagesEl.appendChild(row);
    }

    function addMetric(val, lbl) {
      const box = document.createElement("div");
      box.className = "metric-box";
      const v = document.createElement("div");
      v.className = "mv";
      v.textContent = val;
      const l = document.createElement("div");
      l.className = "ml";
      l.textContent = lbl;
      box.appendChild(v);
      box.appendChild(l);
      metricsEl.appendChild(box);
    }

    function render() {
      const srtp = SRTP_META[state.srtp];
      const dtls = DTLS_META[state.dtls];
      const rtcp = RTCP_META[state.rtcp];
      const fec = FEC_META[state.fec];

      const rtpWireOverhead = 12 + srtp.rtpTag;
      const srtcpWireBytes = rtcp.plainBytes + srtp.srtcpAdd;

      stagesEl.innerHTML = "";
      addStage(
        isZh ? "1. STUN / ICE-Lite 验证 + RFC 7983 解复用" : "1. STUN / ICE-Lite + RFC 7983 UDP Demux",
        isZh ? "20B STUN 头 + 0x2112A442 + 3x 防放大配额" : "20B STUN hdr + magic 0x2112A442 + 3x anti-amplification",
        "0..3 | 20..63 | 128..191"
      );
      addStage(
        isZh ? `2. DTLS ${state.dtls} 握手 + EXTRACTOR-dtls_srtp` : `2. DTLS ${state.dtls} + EXTRACTOR-dtls_srtp`,
        isZh ? dtls.noteZh : dtls.noteEn,
        `13B + 12B (${dtls.wireHex})`
      );
      addStage(
        isZh ? `3. SRTP 媒体加密 (${srtp.label})` : `3. SRTP Protection (${srtp.label})`,
        isZh
          ? `12B RTP 头 + ${srtp.rtpTag}B 认证标签 · 16B Key / ${srtp.saltBytes}B Salt · 64 包防重放`
          : `12B RTP hdr + ${srtp.rtpTag}B auth tag · 16B key / ${srtp.saltBytes}B salt · 64-pkt replay`,
        `+${rtpWireOverhead} B / pkt`
      );
      addStage(
        isZh ? `4. SRTCP 反馈 (${rtcp.label})` : `4. SRTCP Feedback (${rtcp.label})`,
        isZh ? rtcp.detailZh : rtcp.detailEn,
        `${srtcpWireBytes} B (${rtcp.ptFmt})`
      );
      addStage(
        isZh ? "5. RS-FEC 媒体包组保护 (erasure)" : "5. RS-FEC Packet Group (erasure)",
        isZh ? `${fec.labelZh} · 最高可恢复 ${fec.lossTol} 丢包` : `${fec.labelEn} · recovers up to ${fec.lossTol} loss`,
        fec.overheadPct
      );

      metricsEl.innerHTML = "";
      addMetric(
        `+${rtpWireOverhead} B`,
        isZh ? `RTP 封装+SRTP 认证 (${srtp.rfc})` : `RTP hdr + SRTP tag (${srtp.rfc})`
      );
      addMetric(
        srtp.benchTime,
        isZh ? `实测 Seal+Unseal (${srtp.benchTp})` : `Verified Seal+Unseal (${srtp.benchTp})`
      );
      addMetric(
        `${srtcpWireBytes} B`,
        isZh ? `SRTCP 反馈总长 (+${srtp.srtcpAdd}B)` : `SRTCP wire size (+${srtp.srtcpAdd}B)`
      );

      if (badgesEl) {
        const list = [
          `${srtp.profileId} · ${srtp.benchAlloc}`,
          `${dtls.rfc} (${dtls.wireHex})`,
          `${rtcp.ptFmt}`,
          isZh ? `抗丢包容忍 ${fec.lossTol}` : `Loss Tolerance ${fec.lossTol}`
        ];
        if (fec.benchNote) list.push(fec.benchNote);
        badgesEl.innerHTML = "";
        list.forEach((txt) => {
          const span = document.createElement("span");
          span.className = "posture-badge";
          span.textContent = txt;
          badgesEl.appendChild(span);
        });
      }

      const lines = [
        "import webrtc",
        "",
        `// 1. Configure WhipWhepServer with ${srtp.label} (${srtp.profileId})`,
        "let identity = webrtc.DtlsIdentity.FromSeed(seedBytes, \"webrtc.local\")",
        "var server = webrtc.WhipWhepServer.New(webrtc.WhipWhepConfig{",
        "    bearerToken: \"secret-token\"",
        "    iceAddr: webrtc.StunAddr.NewV4(127u8, 0u8, 0u8, 1u8, 5000u16)",
        "    identity: identity",
        "    cookieSecret: cookieKey",
        `    preferredProfile: ${srtp.enumName}`,
        "    maxSessions: 32",
        "})",
        "",
        `// 2. DTLS ${state.dtls} record check (${dtls.constName} = ${dtls.wireHex}) & SRTP export`,
        "let exported = try dtls.ExportSrtpKeyingMaterial()",
        `let srtp = try webrtc.SrtpContext.New(${srtp.enumName}, exported.serverMasterKey.AsSlice(), exported.serverMasterSalt.AsSlice())`,
        "try srtp.ProtectRtpInto(plainRtp, wireBuf) // 0 B / 0 allocs hot path",
        "",
        `// 3. ${rtcp.label} (${rtcp.ptFmt})`
      ];
      rtcp.code.forEach((c) => lines.push(c));

      if (fec.parity > 0) {
        lines.push("");
        lines.push(`// 4. Reed-Solomon FEC (k=16 data packets, m=${fec.parity} parity -> ${fec.lossTol} loss recovery)`);
        lines.push(`let fecPackets = try webrtc.EncodeMediaFecGroup(groupId, mediaGroup, ${fec.parity})`);
        lines.push(`let recovered = try webrtc.RecoverMediaFecGroup(groupId, 16, ${fec.parity}, surviving)`);
      }

      const snippet = lines.join("\n");
      codeOut.textContent = snippet;
      if (copyBtn) copyBtn.setAttribute("data-copy", snippet);
    }

    bindGroup("srtp", "srtp");
    bindGroup("dtls", "dtls");
    bindGroup("rtcp", "rtcp");
    bindGroup("fec", "fec");
    render();
  }
})();
