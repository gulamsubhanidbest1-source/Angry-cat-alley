/**
 * Browser file download helper for game saves, backups, and trophy certificates.
 */

export function downloadFile(filename: string, content: string, mimeType: string = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadGameSaveBackup(saveData: Record<string, unknown>) {
  const jsonContent = JSON.stringify(saveData, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadFile(`angry-alley-cat-save-${dateStr}.json`, jsonContent, 'application/json');
}

export function downloadHuntReportCertificate(stats: {
  score: number;
  ratsCaught: number;
  maxCombo: number;
  bossesDefeated: number;
  catName: string;
}) {
  const timestamp = new Date().toLocaleString();
  const text = `=====================================================
🐾 ANGRY ALLEY CAT - OFFICIAL HUNTING CERTIFICATE 🐾
=====================================================
Hunter Cat: ${stats.catName}
Date & Time: ${timestamp}
-----------------------------------------------------
🏆 Final Score:       ${stats.score.toLocaleString()} PTS
🐁 Rats Captured:      ${stats.ratsCaught}
🔥 Maximum Combo:      ${stats.maxCombo}x
👑 Boss Rats Sliced:   ${stats.bossesDefeated}
-----------------------------------------------------
Issued by: Alley Cat Patrol District #9
Status: VERIFIED MASTER HUNTER
=====================================================
`;
  downloadFile(`alley-cat-trophy-${Date.now()}.txt`, text, 'text/plain');
}
