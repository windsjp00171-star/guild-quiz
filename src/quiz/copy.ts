import type { ClassKey } from './config';

export interface ClassInfo {
  name: string;
  tagline: string; // 10 字內
  description: string; // 60～80 字
  best: ClassKey; // 最佳拍檔
  rival: ClassKey; // 冤家
  color: string; // 代表色（卡框、能力圖）
  colorSoft: string; // 代表色的深色底
}

export const CLASS_INFO: Record<ClassKey, ClassInfo> = {
  knight: {
    name: '騎士',
    tagline: '有我在，沒事的',
    description:
      '你是團隊裡最可靠的那面盾。出包時你不先問是誰的錯，而是把責任攬到肩上，讓大家安心往前走。你不愛邀功，卻總站在最前面。偶爾也可以把盾放下，讓別人替你扛一次。',
    best: 'healer',
    rival: 'rogue',
    color: '#7fb2ff',
    colorSoft: '#1b2a52',
  },
  healer: {
    name: '補師',
    tagline: '先喝口水，慢慢來',
    description:
      '你很會察覺別人的情緒，誰不太對勁，你常比本人更早發現。團隊慌亂或爭執時，你的溫柔就是大家的安定力量。只是也要記得照顧自己，因為你同樣值得被好好對待。',
    best: 'knight',
    rival: 'ranger',
    color: '#f3d58a',
    colorSoft: '#3a3358',
  },
  mage: {
    name: '法師',
    tagline: '想清楚，再出手',
    description:
      '你習慣先想透再行動，腦中總有一張周全的計畫表，連備案的備案都準備好了。別人還在慌，你已經找到問題的根源。只是有時想太多，先踏出第一步也很好。',
    best: 'rogue',
    rival: 'bard',
    color: '#b48cff',
    colorSoft: '#2a1f5c',
  },
  rogue: {
    name: '刺客',
    tagline: '一擊，搞定',
    description:
      '你把效率放第一，看準目標就出手，不拖泥帶水。大家還在討論時，你已經完成一半。你的爆發力在關鍵時刻特別可靠，只是偶爾也放慢腳步，讓夥伴跟上你的節奏。',
    best: 'mage',
    rival: 'knight',
    color: '#ff6b6b',
    colorSoft: '#3a1620',
  },
  bard: {
    name: '吟遊詩人',
    tagline: '氣氛，我來負責',
    description:
      '你是氣氛的發動機，走到哪裡笑聲就跟到哪裡。一句玩笑就能化解僵局，讓大家重新有精神。有你在，每次聚會、每個專案都更好玩。你自己低潮的時候，也可以放心依靠夥伴。',
    best: 'ranger',
    rival: 'mage',
    color: '#ffa062',
    colorSoft: '#4a2430',
  },
  ranger: {
    name: '遊俠',
    tagline: '地圖外才有風景',
    description:
      '你不愛被框住，對沒看過的東西永遠有好奇心。巷口的小店、冷門的新工具，你都想親自試一試。你的自由與探索，讓團隊看見新的可能。只是偶爾也要回營地，跟夥伴分享發現。',
    best: 'bard',
    rival: 'healer',
    color: '#7fd18b',
    colorSoft: '#1d3a2c',
  },
};
