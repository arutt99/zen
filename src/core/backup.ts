import { parseSave, serializeSave, type SaveData } from './save';
import { hashString } from './util';

// A checksum catches truncated downloads and accidental edits. It isn't authentication.
export function backup(data: SaveData): string {
  const payload = serializeSave(data);
  return JSON.stringify({ game: 'Moss & Bell', checksum: hashString(payload), data });
}

export function readBackup(raw: string): SaveData | null {
  try {
    const file = JSON.parse(raw);
    const payload = JSON.stringify(file.data);
    if (file.game !== 'Moss & Bell' || !payload || file.checksum !== hashString(payload)) return null;
    const { data, recovered } = parseSave(payload);
    if (recovered || !data.places.includes(data.at.place)) return null;
    return data;
  } catch { return null; }
}
