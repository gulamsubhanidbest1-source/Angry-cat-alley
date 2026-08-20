import { getAccessToken } from './firebaseAuth';

export interface DriveSaveMetadata {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  modifiedTime?: string;
  size?: string;
  description?: string;
}

export interface GameSavePayload {
  version: string;
  savedAt: string;
  highScore: number;
  totalRatsHunted: number;
  selectedCatId: string;
  selectedTrailId: string;
  unlockedSkins: string[];
  unlockedTrails: string[];
  unlockedAchievements: string[];
  stats: {
    maxCombo: number;
    bossesDefeated: number;
    powerupsCollected: number;
  };
  notes?: string;
}

const APP_FOLDER_NAME = 'Angry Alley Cat - Game Data';

/**
 * Helper to ensure a dedicated folder exists in the user's Google Drive.
 */
export async function getOrCreateAppFolder(): Promise<string> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  // Search for existing folder
  const query = `name = '${APP_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id, name)`;
  
  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`Failed to search Drive folder: ${errText}`);
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Create folder if not found
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      description: 'Cloud saves and hunt records for Angry Alley Cat',
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create Drive folder: ${errText}`);
  }

  const newFolder = await createRes.json();
  return newFolder.id;
}

/**
 * List all Alley Cat save files and export records in Google Drive.
 */
export async function listDriveSaveFiles(): Promise<DriveSaveMetadata[]> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  try {
    const folderId = await getOrCreateAppFolder();
    const query = `'${folderId}' in parents and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id, name, mimeType, modifiedTime, size, description)&orderBy=modifiedTime desc`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      throw new Error(`Google Drive API error: ${res.statusText}`);
    }

    const data = await res.json();
    return data.files || [];
  } catch (error) {
    console.error('Error listing Drive saves:', error);
    throw error;
  }
}

/**
 * Upload a new cloud save snapshot JSON file to Google Drive.
 */
export async function uploadGameSaveToDrive(
  fileName: string,
  savePayload: GameSavePayload,
  description: string = 'Angry Alley Cat Cloud Save'
): Promise<DriveSaveMetadata> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const folderId = await getOrCreateAppFolder();
  const fileContent = JSON.stringify(savePayload, null, 2);

  const metadata = {
    name: fileName.endsWith('.json') ? fileName : `${fileName}.json`,
    mimeType: 'application/json',
    parents: [folderId],
    description,
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    closeDelim;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to upload save to Drive: ${errText}`);
  }

  return await res.json();
}

/**
 * Download and parse save payload from a specific file ID in Google Drive.
 */
export async function loadGameSaveFromDrive(fileId: string): Promise<GameSavePayload> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to load save content from Drive: ${errText}`);
  }

  return await res.json();
}

/**
 * Export Hunter Trophy / Match Summary Report to Google Drive.
 */
export async function exportHuntReportToDrive(
  reportTitle: string,
  markdownContent: string
): Promise<DriveSaveMetadata> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const folderId = await getOrCreateAppFolder();
  const fileName = `${reportTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}.md`;

  const metadata = {
    name: fileName,
    mimeType: 'text/markdown',
    parents: [folderId],
    description: 'Angry Alley Cat Hunter Certificate & Stats Report',
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: text/markdown; charset=UTF-8\r\n\r\n' +
    markdownContent +
    closeDelim;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to export report to Drive: ${errText}`);
  }

  return await res.json();
}

/**
 * Delete a file in Google Drive (Destructive operation).
 */
export async function deleteDriveFile(fileId: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to delete Drive file: ${errText}`);
  }
}
