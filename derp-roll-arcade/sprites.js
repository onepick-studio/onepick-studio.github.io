/* ============================================================
   헤벌멍 대굴대굴 아케이드 — 스프라이트 & 배경 에셋 로더 (v3)
   ============================================================ */
(function () {
  "use strict";

  const MANIFEST = {
    bg_snow: "assets/bg_snow.jpg",
    bg_living: "assets/bg_living.jpg",
    derp_happy: "assets/derp_happy.png",
    derp_excited: "assets/derp_excited.png",
    derp_dizzy: "assets/derp_dizzy.png",
    derp_snowman: "assets/derp_snowman.png",
    ding_deadpan: "assets/ding_deadpan.png",
    ding_smug: "assets/ding_smug.png",
    hamster: "assets/hamster.png",
    turtle: "assets/turtle.png",
    snowball: "assets/snowball.png",
    vacuum: "assets/vacuum.png",
    obs_mini_snowman: "assets/obs_mini_snowman.png",
    obs_big_snowman: "assets/obs_big_snowman.png",
    obs_ice_puddle: "assets/obs_ice_puddle.png",
    obs_rolling_head: "assets/obs_rolling_head.png",
    obs_slipper: "assets/obs_slipper.png",
    obs_parcel_box: "assets/obs_parcel_box.png",
    obs_banana: "assets/obs_banana.png",
    obs_cushion: "assets/obs_cushion.png",
    obs_remote: "assets/obs_remote.png",
    obs_sock: "assets/obs_sock.png",
    pickup_bone: "assets/pickup_bone.png",
    pickup_snow: "assets/pickup_snow.png",
  };

  const images = {};
  let loadedCount = 0;
  const totalCount = Object.keys(MANIFEST).length;

  for (const [key, src] of Object.entries(MANIFEST)) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { loadedCount++; };
    img.onerror = () => { loadedCount++; };
    img.src = src;
    images[key] = img;
  }

  function get(key) {
    const im = images[key];
    return (im && im.complete && im.naturalWidth > 0) ? im : null;
  }

  function ready() {
    return loadedCount >= totalCount;
  }

  function progress() {
    return totalCount ? loadedCount / totalCount : 1;
  }

  /**
   * 이미지를 비율 유지하며 중심(x, y)에 targetMax 크기 기준으로 그린다.
   * opts: { scaleX, scaleY, rot, flipX, anchorY (0.5=center, 1=bottom), alpha }
   */
  function draw(ctx, key, x, y, targetMax, opts = {}) {
    const im = get(key);
    if (!im) return false;
    const nw = im.naturalWidth;
    const nh = im.naturalHeight;
    const sc = targetMax / Math.max(nw, nh);
    const dw = nw * sc;
    const dh = nh * sc;
    const anchorY = opts.anchorY !== undefined ? opts.anchorY : 0.5;

    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    const sx = (opts.flipX ? -1 : 1) * (opts.scaleX || 1);
    const sy = opts.scaleY || 1;
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(im, -dw / 2, -dh * anchorY, dw, dh);
    ctx.restore();
    return true;
  }

  window.Sprites = { get, ready, progress, draw };
})();
