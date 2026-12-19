export const MAX_UNIFIED_VRAM_GB = 60;
export const PHYSICAL_RAM_OPTIONS = [8, 12, 16, 24] as const;
export const UNIFIED_VRAM_PRESETS = [12, 24, 36, 48, 60] as const;

export interface UnifiedMemoryPlan {
  physicalRamGb: number;
  targetTotalGb: number;
  zramGb: number;
  swapfileGb: number;
  effectiveVramGb: number;
  diskRequiredGb: number;
  modelRecommendation: string;
  speedProfile: string;
}

/**
 * Computes an honest unified RAM + ZRAM + UFS swap/mmap allocation plan
 * up to 60 GB for native mobile Linux AI runtimes (llama.cpp / Ollama / Vulkan).
 */
export function calculateUnifiedMemoryPlan(
  rawPhysicalRamGb: number,
  rawTargetTotalGb: number,
): UnifiedMemoryPlan {
  const physicalRamGb = Math.max(4, Math.min(24, Math.round(rawPhysicalRamGb || 12)));
  const targetTotalGb = Math.max(
    physicalRamGb,
    Math.min(MAX_UNIFIED_VRAM_GB, Math.round(rawTargetTotalGb || physicalRamGb)),
  );

  const overflowGb = Math.max(0, targetTotalGb - physicalRamGb);
  const zramCap = Math.min(physicalRamGb, 16);
  const zramGb = overflowGb === 0 ? 0 : Math.min(zramCap, Math.max(2, Math.round(overflowGb * 0.3)));
  const swapfileGb = Math.max(0, overflowGb - zramGb);
  const effectiveVramGb = Math.min(
    MAX_UNIFIED_VRAM_GB,
    Math.max(physicalRamGb - 2, Math.round(targetTotalGb * 0.92)),
  );
  const diskRequiredGb = swapfileGb === 0 ? 0 : swapfileGb + 2;

  let modelRecommendation = '7B–8B (Q4_K_M)';
  if (targetTotalGb >= 56) {
    modelRecommendation = '70B (Q4_K_M) · 32B (Q8)';
  } else if (targetTotalGb >= 42) {
    modelRecommendation = '70B (Q3_K_M) · 32B (Q6)';
  } else if (targetTotalGb >= 30) {
    modelRecommendation = '32B (Q4_K_M) · 14B (Q8)';
  } else if (targetTotalGb >= 20) {
    modelRecommendation = '14B–24B (Q4_K_M)';
  } else if (targetTotalGb >= 12) {
    modelRecommendation = '8B–14B (Q4_K_M)';
  }

  let speedProfile = '최고 속도 (LPDDR 직접 로드)';
  if (swapfileGb >= 24) {
    speedProfile = '대용량 우선 (UFS mmap 스트리밍 · 느림)';
  } else if (swapfileGb > 0) {
    speedProfile = '균형 모드 (RAM + ZRAM + UFS 스왑)';
  } else if (zramGb > 0) {
    speedProfile = '고속 압축 (RAM + zstd ZRAM)';
  }

  return {
    physicalRamGb,
    targetTotalGb,
    zramGb,
    swapfileGb,
    effectiveVramGb,
    diskRequiredGb,
    modelRecommendation,
    speedProfile,
  };
}
