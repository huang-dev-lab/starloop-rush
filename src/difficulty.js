/* ============================================================
   星环疾驰 · 难度曲线与碰撞辅助（无 DOM 依赖，可单独测试）
   ============================================================ */
(function(root, factory){
  const api = factory();
  if(typeof module === 'object' && module.exports){
    module.exports = api;
  }
  root.StarloopDifficulty = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(){
  'use strict';

  const SPEED_BASE = 15;
  const SPEED_PER_METER = 0.011;
  const SPEED_STAGE1_CAP = 38;
  const SPEED_SOFT_START = (SPEED_STAGE1_CAP - SPEED_BASE) / SPEED_PER_METER; // 2090.91m
  const SPEED_CEILING = 50;
  const SPEED_GROWTH_SPAN = 5000;

  const DOUBLE_BASE = 0.22;
  const DOUBLE_PER_METER = 1 / 9000;
  const DOUBLE_STAGE1_CAP = 0.37;
  const DOUBLE_SOFT_START = (DOUBLE_STAGE1_CAP - DOUBLE_BASE) / DOUBLE_PER_METER; // 1350m
  const DOUBLE_CEILING = 0.50;
  const DOUBLE_GROWTH_SPAN = 6000;

  // 0～约 2091m 保持原来的线性加速；之后按递减增量平滑逼近 50，不再卡在 38。
  function speedForDistance(dist){
    const d = Math.max(0, Number(dist) || 0);
    const linear = SPEED_BASE + d * SPEED_PER_METER;
    if(linear <= SPEED_STAGE1_CAP) return linear;
    return SPEED_STAGE1_CAP + (SPEED_CEILING - SPEED_STAGE1_CAP) *
      (1 - Math.exp(-(d - SPEED_SOFT_START) / SPEED_GROWTH_SPAN));
  }

  // 320m 后开始双车道封堵；1350m 前保持原来的线性增长，之后平滑逼近 0.50。
  // 调用方仍保留 "dist > 320" 的前置判断。
  function doubleLaneChance(dist){
    const d = Math.max(0, Number(dist) || 0);
    if(d <= DOUBLE_SOFT_START) return DOUBLE_BASE + d * DOUBLE_PER_METER;
    return DOUBLE_STAGE1_CAP + (DOUBLE_CEILING - DOUBLE_STAGE1_CAP) *
      (1 - Math.exp(-(d - DOUBLE_SOFT_START) / DOUBLE_GROWTH_SPAN));
  }

  // 物体沿 +z 移动时，判断这一帧的位移区间 [prevZ, curZ] 是否扫过 z=0 的碰撞窗口。
  function sweptCrosses(prevZ, curZ, halfDepth){
    return curZ >= -halfDepth && prevZ <= halfDepth;
  }

  return {
    SPEED_BASE, SPEED_STAGE1_CAP, SPEED_SOFT_START, SPEED_CEILING, SPEED_GROWTH_SPAN,
    DOUBLE_BASE, DOUBLE_STAGE1_CAP, DOUBLE_SOFT_START, DOUBLE_CEILING, DOUBLE_GROWTH_SPAN,
    speedForDistance, doubleLaneChance, sweptCrosses
  };
});
