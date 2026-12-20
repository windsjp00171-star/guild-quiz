import { supabase } from '../lib/supabase';
import type { ClassKey } from '../quiz/config';
import type { ClassNumbers } from '../quiz/score';
import { CODE_RETRIES, PARTY_MAX } from './config';
import { generateCode, myDeviceId } from './identity';

export interface Member {
  deviceId: string;
  nickname: string;
  classKey: ClassKey;
}
export interface Party {
  id: string;
  code: string;
  members: Member[]; // 已依加入順序排列，第一位是隊長
}

export class PartyFullError extends Error {
  constructor() {
    super('小隊已滿');
  }
}

const UNIQUE_VIOLATION = '23505';

export async function fetchParty(code: string): Promise<Party | null> {
  const sb = supabase();
  const { data: party, error } = await sb.from('parties').select('id, code').eq('code', code).maybeSingle();
  if (error) throw error;
  if (!party) return null;
  const { data, error: e2 } = await sb
    .from('party_members')
    .select('device_id, nickname, class_key')
    .eq('party_id', party.id)
    .order('created_at');
  if (e2) throw e2;
  const members = (data ?? []).map((m) => ({
    deviceId: m.device_id as string,
    nickname: m.nickname as string,
    classKey: m.class_key as ClassKey,
  }));
  return { id: party.id, code: party.code, members };
}

async function addMember(partyId: string, nickname: string, classKey: ClassKey, scores: ClassNumbers) {
  const { error } = await supabase()
    .from('party_members')
    .insert({ party_id: partyId, device_id: await myDeviceId(), nickname, class_key: classKey, scores });
  if (!error) return;
  if (error.message.includes('小隊已滿')) throw new PartyFullError();
  if (error.code === UNIQUE_VIOLATION) return; // 這個裝置已經在隊裡，視同成功
  throw error;
}

export async function createParty(nickname: string, classKey: ClassKey, scores: ClassNumbers): Promise<string> {
  const sb = supabase();
  for (let i = 0; i < CODE_RETRIES; i++) {
    const code = generateCode();
    const { data, error } = await sb.from('parties').insert({ code }).select('id').single();
    if (error?.code === UNIQUE_VIOLATION) continue; // 代碼剛好撞到，換一個
    if (error) throw error;
    await addMember(data.id, nickname, classKey, scores);
    return code;
  }
  throw new Error('暫時產生不出小隊代碼，請再試一次');
}

export async function joinParty(code: string, nickname: string, classKey: ClassKey, scores: ClassNumbers): Promise<void> {
  const party = await fetchParty(code);
  if (!party) throw new Error('找不到這個小隊');
  const me = await myDeviceId();
  if (party.members.some((m) => m.deviceId === me)) return;
  if (party.members.length >= PARTY_MAX) throw new PartyFullError();
  await addMember(party.id, nickname, classKey, scores);
}

/** 紀錄一場戰鬥。注意不能加 .select()：runs 沒有開放讀取。失敗不影響玩家，只回傳 false。 */
export async function logRun(
  partyCode: string | null,
  classKeys: ClassKey[],
  realMembers: number,
  waveReached: number,
  cleared: boolean,
): Promise<boolean> {
  try {
    const sb = supabase();
    let partyId: string | null = null;
    if (partyCode) partyId = (await fetchParty(partyCode))?.id ?? null;
    const { error } = await sb
      .from('runs')
      .insert({ party_id: partyId, class_keys: classKeys, real_members: realMembers, wave_reached: waveReached, cleared });
    return !error;
  } catch {
    return false;
  }
}
