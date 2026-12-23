/* ============================================================
   광고 관리자 (ad-manager.js)
   ------------------------------------------------------------
   - 안드로이드 앱(Capacitor) 안에서는 진짜 구글 애드몹 광고를 띄웁니다.
   - PC 브라우저에서 index.html을 열었을 때는 3초짜리 "테스트 광고"를
     보여주어 아이템·이어하기·전면광고 흐름을 미리 확인할 수 있습니다.
   ============================================================ */
(function () {
  const CFG = window.ADMOB_CONFIG;
  const LS_REMOVE = "dingderp_merge_remove_ads";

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

    adsRemoved() {
      try { return localStorage.getItem(LS_REMOVE) === "1"; } catch (e) { return false; }
    },
    setAdsRemoved(v) {
      try { localStorage.setItem(LS_REMOVE, v ? "1" : "0"); } catch (e) {}
    },

    async init() {
      const admob = nativeAdMob();
      if (!admob || this.initialized) return;
      try {
        await admob.initialize({ initializeForTesting: CFG.IS_TEST });
        this.initialized = true;
      } catch (e) { console.warn("AdMob init 실패", e); }
    },

    async showRewarded(label) {
      const admob = nativeAdMob();
      if (admob) {
        try {
          await this.init();
          await admob.prepareRewardVideoAd({ adId: CFG.REWARDED_ID, isTesting: CFG.IS_TEST });
          const reward = await admob.showRewardVideoAd();
          return !!reward;
        } catch (e) {
          console.warn("보상형 광고 실패", e);
          return false;
        }
      }
      return browserTestAd("rewarded", label);
    },

    async showInterstitial() {
      if (this.adsRemoved()) return false;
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

    async purchaseRemoveAds() {
      if (!this.isNative()) {
        const next = !this.adsRemoved();
        this.setAdsRemoved(next);
        return { ok: true, removed: next, test: true };
      }
      // TODO: 실제 구글 플레이 인앱 결제 연결 위치
      return { ok: false, removed: this.adsRemoved(), test: false, reason: "iap_not_connected" };
    },
  };

  function browserTestAd(kind, label) {
    return new Promise((resolve) => {
      const rewarded = kind === "rewarded";
      const total = CFG.BROWSER_TEST_AD_SECONDS || 3;
      const overlay = document.createElement("div");
      overlay.className = "dd-ad-overlay";
      overlay.setAttribute("data-ad", kind);
      overlay.style.cssText = [
        "position:fixed", "inset:0", "z-index:9999", "background:rgba(24,24,32,0.88)",
        "display:flex", "align-items:center", "justify-content:center",
        "font-family:'DoHyeon','Malgun Gothic',sans-serif", "color:#fff",
        "touch-action:none"
      ].join(";");
      const subText = rewarded
        ? (label ? label + " 보상을 받으려면 끝까지 보세요!" : "광고를 끝까지 보면 보상을 받아요!")
        : "잠시 후 게임으로 돌아갑니다";
      overlay.innerHTML = `
        <div style="position:relative;width:min(90vw,400px);height:min(84vh,720px);border-radius:20px;overflow:hidden;border:4px solid #1E1E24;
                    background:linear-gradient(155deg,#A9C1A2 0%,#ACD4EE 52%,#FFE5A3 100%);box-shadow:0 16px 48px rgba(0,0,0,.5)">
          <div style="position:absolute;top:12px;left:12px;background:#FFD166;color:#1E1E24;font-size:13px;padding:4px 10px;border-radius:8px;border:2.5px solid #1E1E24">테스트 광고 · Test Ad</div>
          <div class="dd-ad-timer" style="position:absolute;top:12px;right:12px;background:#1E1E24;color:#FFFDF7;padding:4px 12px;border-radius:14px;font-size:15px">${total}</div>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px">
            <div style="font-size:66px;line-height:1">${rewarded ? "🎁" : "📺"}</div>
            <div style="font-family:'ComicRelief',sans-serif;font-weight:bold;font-size:32px;color:#1E1E24;margin-top:12px;text-shadow:2px 2px 0 #FFFDF7">DingDerp Merge</div>
            <div style="font-size:18px;color:#1E1E24;margin-top:8px;background:rgba(255,253,247,0.85);padding:8px 14px;border-radius:12px;border:2px solid #1E1E24">${subText}</div>
            <div style="margin-top:22px;background:#FFFDF7;color:#1E1E24;border:3px solid #1E1E24;border-radius:30px;padding:10px 26px;font-size:19px;box-shadow:0 4px 0 #1E1E24">PLAY ▶</div>
          </div>
          <div style="position:absolute;bottom:10px;left:0;right:0;text-align:center;font-size:12px;color:#1E1E24;opacity:.8">PC 미리보기용 테스트 광고입니다. 실제 앱에서는 애드몹 광고가 나옵니다.</div>
          <button class="dd-ad-close" style="display:none;position:absolute;top:48px;right:12px;width:42px;height:42px;border-radius:21px;border:3px solid #1E1E24;background:#FFFDF7;color:#1E1E24;font-size:20px;font-weight:bold;cursor:pointer;box-shadow:0 3px 0 #1E1E24">✕</button>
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
          timerEl.textContent = "✓ 보상 완료";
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
