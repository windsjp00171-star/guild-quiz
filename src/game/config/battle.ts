// 戰鬥全域數值（SPEC 第 6 節）。邏輯程式碼裡不能散寫數字，都從這裡拿。
export const TICK = 0.05; // 模擬的固定步長（秒）
export const MAX_STEPS_PER_FRAME = 20;
export const MAX_BATTLE_SECONDS = 900; // 保險：超過視為失敗，避免無限迴圈
export const TOTAL_WAVES = 10;
export const ELITE_WAVE = 5;
export const BOSS_WAVE = 10;
export const PARTY_SIZE = 4;

export const CRIT_MULTIPLIER = 1.8;
export const BASE_CRIT_RATE = 0.05;
export const BASIC_ATTACK_MULTIPLIER = 1;

export const MERCENARY_STAT_MULT = 0.7; // 傭兵的生命、攻擊、防禦
export const BOND_PER_EXTRA_REAL = 0.05; // 每多一位真人隊友，全隊 +5%
export const ENEMY_GROWTH_PER_WAVE = 0.12;

export const WAVE_INTRO_SECONDS = 1.2; // 每波開打前，敵人入場的緩衝時間
export const REVIVE_HP_PCT = 0.3; // 波與波之間，倒下的隊員以此血量比例復活
export const BETWEEN_WAVE_HEAL_PCT = 0.2; // 波與波之間，存活隊員回復的血量比例
export const CARD_CHOICES = 3;
export const MIN_COOLDOWN_MULT = 0.4; // 冷卻縮減的下限
