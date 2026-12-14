import { backup, readBackup } from '../core/backup';
import type { SaveData } from '../core/save';

export function download(file: Blob, name: string) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export function setupBackups(current: () => SaveData, restore: (data: SaveData) => boolean) {
  const picker = document.getElementById('backup-file') as HTMLInputElement;
  const result = document.getElementById('backup-status')!;
  document.getElementById('backup')!.onclick = () => {
    download(new Blob([backup(current())], { type: 'application/json' }), 'Moss-and-Bell-save.json');
  };
  document.getElementById('restore')!.onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    const data = file.size <= 1024 * 1024 ? readBackup(await file.text().catch(() => '')) : null;
    if (!data) {
      result.textContent = 'This file could not be read as a Moss & Bell backup. Your game is unchanged.';
      return;
    }
    if (!confirm('Replace your current game and settings with this backup and reload? Cancel to save a copy first.')) return;
    if (!restore(data)) result.textContent = 'Could not restore this backup. Check browser storage or try another file.';
  };
}
