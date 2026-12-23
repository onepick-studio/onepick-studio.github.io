/* ============================================================
   광고 관리자 (ad-manager.js)
   ------------------------------------------------------------
   - 안드로이드 앱(Capacitor)에서는 실제 Google AdMob 플러그인 실행
   - PC 브라우저(index.html)에서는 3초 테스트 광고 팝업으로 흐름 검증
   ============================================================ */
(function () {
  const CFG = window.ADMOB_CONFIG;
  const LS_REMOVE = "derproll_remove_ads";

  function nativeAdMob() {
    const C = window.Capacitor;
    if (C && typeof C.isNativePlatform === "function" && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob) {
      return C.Plugins.AdMob;
    }
    return null;
  }

  const AdManager = {
    initialized: false,
    _activeOverlay: null,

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
  };

  function browserTestAd(kind, label) {
    return new Promise((resolve) => {
      const secs = CFG.BROWSER_TEST_AD_SECONDS || 3;
      const ov = document.createElement("div");
      ov.id = "test-ad-overlay";
      ov.setAttribute("data-ad-kind", kind);
      ov.style.cssText = [
        "position:fixed;inset:0;z-index:9999;background:rgba(20,20,28,0.88);",
        "display:flex;align-items:center;justify-content:center;padding:20px;",
        "font-family:'DoHyeon','Malgun Gothic',sans-serif;"
      ].join("");

      const card = document.createElement("div");
      card.style.cssText = [
        "width:min(360px,90vw);background:#FFFDF7;border:5px solid #1E1E24;",
        "border-radius:24px;padding:26px 22px;text-align:center;",
        "box-shadow:8px 8px 0 #1E1E24;color:#1E1E24;"
      ].join("");

      const isReward = kind === "rewarded";
      const badgeText = isReward ? "TEST REWARDED AD · 보상형 테스트 광고" : "TEST INTERSTITIAL AD · 전면 테스트 광고";
      const titleText = isReward
        ? (label || "보상형 광고 시청 중...")
        : "잠시 쉬어가는 전면 광고";
      const subText = isReward
        ? "안드로이드 앱에서는 실제 구글 애드몹 영상 광고가 나옵니다."
        : "광고 제거를 켜면 게임 사이 전면 광고가 나오지 않습니다.";

      card.innerHTML =
        '<div style="display:inline-block;background:' + (isReward ? "#FFE066" : "#ACD4EE") +
        ';border:3px solid #1E1E24;border-radius:999px;padding:4px 12px;font-size:12px;margin-bottom:14px;">' + badgeText + '</div>' +
        '<div style="font-size:24px;margin-bottom:8px;">' + titleText + '</div>' +
        '<div style="font-size:14px;color:#555;line-height:1.45;margin-bottom:18px;">' + subText + '</div>' +
        '<div id="test-ad-bar-wrap" style="height:14px;background:#EAE4D6;border:3px solid #1E1E24;border-radius:999px;overflow:hidden;margin-bottom:14px;">' +
        '<div id="test-ad-bar" style="height:100%;width:0%;background:#63C776;transition:width 0.2s linear;"></div></div>' +
        '<div id="test-ad-timer" style="font-size:18px;margin-bottom:16px;">' + secs + '초 남음...</div>' +
        '<div style="display:flex;gap:10px;justify-content:center;">' +
        (isReward ? '<button id="test-ad-cancel" style="padding:10px 16px;border:3px solid #1E1E24;border-radius:14px;background:#F3EFE6;font-family:inherit;font-size:15px;cursor:pointer;">취소</button>' : '') +
        '<button id="test-ad-close" disabled style="padding:10px 22px;border:3px solid #1E1E24;border-radius:14px;background:#D8D4C8;color:#777;font-family:inherit;font-size:16px;cursor:not-allowed;">잠시만요...</button>' +
        '</div>';

      ov.appendChild(card);
      document.body.appendChild(ov);
      AdManager._activeOverlay = ov;

      const bar = card.querySelector("#test-ad-bar");
      const timerEl = card.querySelector("#test-ad-timer");
      const closeBtn = card.querySelector("#test-ad-close");
      const cancelBtn = card.querySelector("#test-ad-cancel");

      let remain = secs;
      let done = false;
      function cleanup(result) {
        if (done) return;
        done = true;
        clearInterval(iv);
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        AdManager._activeOverlay = null;
        resolve(result);
      }

      if (cancelBtn) {
        cancelBtn.addEventListener("click", () => cleanup(false));
      }

      setTimeout(() => { if (bar) bar.style.width = "100%"; }, 40);
      const iv = setInterval(() => {
        remain -= 1;
        if (remain > 0) {
          timerEl.textContent = remain + "초 남음...";
        } else {
          clearInterval(iv);
          timerEl.textContent = isReward ? "보상 지급 준비 완료!" : "광고 완료!";
          closeBtn.disabled = false;
          closeBtn.textContent = isReward ? "보상 받고 닫기" : "닫기";
          closeBtn.style.background = "#FFE066";
          closeBtn.style.color = "#1E1E24";
          closeBtn.style.cursor = "pointer";
          closeBtn.addEventListener("click", () => cleanup(true));
        }
      }, 1000);
    });
  }

  window.AdManager = AdManager;
})();
