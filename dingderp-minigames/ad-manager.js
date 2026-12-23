/* ============================================================
   광고 관리자 (ad-manager.js)
   ------------------------------------------------------------
   - 안드로이드 앱(Capacitor) 안에서는 진짜 구글 애드몹 광고를 띄웁니다.
   - PC 브라우저에서 index.html 을 열었을 때는 "테스트 광고" 화면을
     3초 동안 보여줘서, 광고 흐름을 미리 시험해 볼 수 있습니다.
   게임 쪽에서는 아래 두 가지만 부르면 됩니다.
     AdManager.showRewarded()      → 끝까지 보면 true (보상 지급)
     AdManager.showInterstitial()  → 전면 광고 (광고 제거 구매 시 자동 생략)
   ============================================================ */
(function () {
  const CFG = window.ADMOB_CONFIG;
  const LS_REMOVE = "dingderp_remove_ads";

  // 안드로이드 앱 안에서 실행 중인지 확인
  function nativeAdMob() {
    const C = window.Capacitor;
    if (C && typeof C.isNativePlatform === "function" && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob) {
      return C.Plugins.AdMob;
    }
    return null;
  }

  const AdManager = {
    initialized: false,

    isNative() { return !!nativeAdMob(); },

    // 광고 제거를 구매했는지
    adsRemoved() {
      try { return localStorage.getItem(LS_REMOVE) === "1"; } catch (e) { return false; }
    },
    setAdsRemoved(v) {
      try { localStorage.setItem(LS_REMOVE, v ? "1" : "0"); } catch (e) {}
    },

    // 앱 시작 시 한 번 호출 (애드몹 준비)
    async init() {
      const admob = nativeAdMob();
      if (!admob || this.initialized) return;
      try {
        await admob.initialize({ initializeForTesting: CFG.IS_TEST });
        this.initialized = true;
      } catch (e) { console.warn("AdMob init 실패", e); }
    },

    /* ---------- 보상형 광고 ---------- */
    async showRewarded() {
      const admob = nativeAdMob();
      if (admob) {
        try {
          await this.init();
          await admob.prepareRewardVideoAd({ adId: CFG.REWARDED_ID, isTesting: CFG.IS_TEST });
          const reward = await admob.showRewardVideoAd();
          return !!reward; // 끝까지 시청하면 보상 정보가 돌아옴
        } catch (e) {
          console.warn("보상형 광고 실패", e);
          return false;
        }
      }
      return browserTestAd("rewarded");
    },

    /* ---------- 전면 광고 ---------- */
    async showInterstitial() {
      if (this.adsRemoved()) return false; // 광고 제거 구매자는 전면 광고 없음
      const admob = nativeAdMob();
      if (admob) {
        try {
          await this.init();
          await admob.prepareInterstitial({ adId: CFG.INTERSTITIAL_ID, isTesting: CFG.IS_TEST });
          await admob.showInterstitial();
          return true;
        } catch (e) {
          console.warn("전면 광고 실패", e);
          return false;
        }
      }
      return browserTestAd("interstitial");
    },

    /* ---------- 광고 제거 구매 ----------
       실제 결제는 구글 플레이 결제(인앱 상품)를 연결해야 합니다.
       지금은 연결 자리만 만들어 두었습니다.
       - 브라우저: 시험용으로 켜기/끄기 전환
       - 앱: 결제 플러그인(예: cordova-plugin-purchase)을 붙이면 여기서 호출 */
    async purchaseRemoveAds() {
      if (!this.isNative()) {
        const next = !this.adsRemoved();
        this.setAdsRemoved(next);
        return { ok: true, removed: next, test: true };
      }
      // TODO: 실제 구글 플레이 인앱 결제 연결 위치
      // 예) const result = await store.order("remove_ads");
      //     if (result 성공) this.setAdsRemoved(true);
      return { ok: false, removed: this.adsRemoved(), test: false, reason: "iap_not_connected" };
    },
  };

  /* ---------- 브라우저용 테스트 광고 화면 ---------- */
  function browserTestAd(kind) {
    return new Promise((resolve) => {
      const rewarded = kind === "rewarded";
      const total = CFG.BROWSER_TEST_AD_SECONDS || 3;
      const overlay = document.createElement("div");
      overlay.className = "dd-ad-overlay";
      overlay.setAttribute("data-ad", kind);
      overlay.style.cssText = [
        "position:fixed", "inset:0", "z-index:9999", "background:#1b1b22",
        "display:flex", "align-items:center", "justify-content:center",
        "font-family:'DoHyeon','Malgun Gothic',sans-serif", "color:#fff",
        "touch-action:none"
      ].join(";");
      overlay.innerHTML = `
        <div style="position:relative;width:min(92vw,420px);height:min(88vh,760px);border-radius:18px;overflow:hidden;
                    background:linear-gradient(160deg,#4ECDC4 0%,#6aa8ff 55%,#FFD166 100%);box-shadow:0 10px 40px rgba(0,0,0,.5)">
          <div style="position:absolute;top:10px;left:10px;background:#FFD166;color:#1E1E24;font-size:13px;padding:3px 8px;border-radius:6px;border:2px solid #1E1E24">테스트 광고 · Test Ad</div>
          <div class="dd-ad-timer" style="position:absolute;top:10px;right:10px;background:rgba(0,0,0,.55);padding:4px 12px;border-radius:14px;font-size:16px">${total}</div>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px">
            <div style="font-size:64px;line-height:1">${rewarded ? "🎁" : "📺"}</div>
            <div style="font-family:'ComicRelief',sans-serif;font-weight:bold;font-size:34px;color:#1E1E24;margin-top:10px;text-shadow:2px 2px 0 #fff">DingDerp 10s</div>
            <div style="font-size:20px;color:#1E1E24;margin-top:6px">${rewarded ? "광고를 끝까지 보면 보상을 받아요!" : "잠시 후 게임으로 돌아갑니다"}</div>
            <div style="margin-top:22px;background:#fff;color:#1E1E24;border:3px solid #1E1E24;border-radius:30px;padding:10px 26px;font-size:20px">INSTALL ▶</div>
          </div>
          <div style="position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:12px;color:#1E1E24;opacity:.75">PC 미리보기용 가짜 광고입니다. 실제 앱에서는 구글 애드몹 광고가 나옵니다.</div>
          <button class="dd-ad-close" style="display:none;position:absolute;top:44px;right:10px;width:40px;height:40px;border-radius:20px;border:2px solid #fff;background:rgba(0,0,0,.6);color:#fff;font-size:20px;cursor:pointer">✕</button>
        </div>`;
      document.body.appendChild(overlay);

      const timerEl = overlay.querySelector(".dd-ad-timer");
      const closeBtn = overlay.querySelector(".dd-ad-close");
      let left = total;
      let finished = false;
      const tick = setInterval(() => {
        left -= 1;
        if (left > 0) { timerEl.textContent = String(left); return; }
        clearInterval(tick);
        finished = true;
        if (rewarded) {
          // 보상형: 끝나면 닫기 버튼 표시, 누르면 보상
          timerEl.textContent = "✓ 보상 획득";
          closeBtn.style.display = "block";
        } else {
          done(true);
        }
      }, 1000);
      closeBtn.addEventListener("click", (e) => { e.stopPropagation(); done(finished); });

      function done(success) {
        clearInterval(tick);
        overlay.remove();
        resolve(success);
      }
    });
  }

  window.AdManager = AdManager;
})();
