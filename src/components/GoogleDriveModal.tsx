import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Cloud,
  HardDrive,
  Upload,
  Download,
  Trash2,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertTriangle,
  X,
  LogOut,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { googleSignIn, logout } from '../services/firebaseAuth';
import {
  listDriveSaveFiles,
  uploadGameSaveToDrive,
  loadGameSaveFromDrive,
  deleteDriveFile,
  exportHuntReportToDrive,
  DriveSaveMetadata,
  GameSavePayload,
} from '../services/googleDriveService';
import { GameStats, Achievement } from '../types';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAuthChange: (user: User | null) => void;
  currentStats: GameStats;
  highScore: number;
  selectedCatId: string;
  selectedTrailId: string;
  unlockedSkins: string[];
  unlockedTrails: string[];
  achievements: Achievement[];
  onRestoreSave: (payload: GameSavePayload) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAuthChange,
  currentStats,
  highScore,
  selectedCatId,
  selectedTrailId,
  unlockedSkins,
  unlockedTrails,
  achievements,
  onRestoreSave,
}) => {
  const [files, setFiles] = useState<DriveSaveMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [snapshotName, setSnapshotName] = useState('');
  const [fileToDelete, setFileToDelete] = useState<DriveSaveMetadata | null>(null);
  const [fileToRestore, setFileToRestore] = useState<DriveSaveMetadata | null>(null);

  // Auto-refresh file list when user is authenticated and modal is open
  useEffect(() => {
    if (isOpen && currentUser) {
      fetchDriveFiles();
    }
  }, [isOpen, currentUser]);

  const showStatus = (text: string, type: 'success' | 'error' | 'info') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const fetchDriveFiles = async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const driveFiles = await listDriveSaveFiles();
      setFiles(driveFiles);
    } catch (err: unknown) {
      console.error('Error fetching drive files:', err);
      showStatus('Failed to load files from Google Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        onAuthChange(res.user);
        showStatus(`Connected to Google Drive as ${res.user.displayName || res.user.email}!`, 'success');
      }
    } catch (err: unknown) {
      console.error('Sign-in error:', err);
      showStatus('Sign in was canceled or failed.', 'error');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      onAuthChange(null);
      setFiles([]);
      showStatus('Signed out of Google Drive', 'info');
    } catch (err: unknown) {
      console.error('Logout error:', err);
    }
  };

  // Build current game save payload
  const createSavePayload = (customNotes?: string): GameSavePayload => {
    return {
      version: '1.0.0',
      savedAt: new Date().toISOString(),
      highScore: Math.max(highScore, currentStats.score),
      totalRatsHunted: currentStats.ratsCaught,
      selectedCatId,
      selectedTrailId,
      unlockedSkins,
      unlockedTrails,
      unlockedAchievements: achievements.filter((a) => a.unlocked).map((a) => a.id),
      stats: {
        maxCombo: currentStats.maxCombo,
        bossesDefeated: currentStats.bossesDefeated,
        powerupsCollected: currentStats.powerupsCollected,
      },
      notes: customNotes,
    };
  };

  const handleQuickSave = async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const name = snapshotName.trim() || `Alley_Cat_Save_${dateStr.replace(/[\s,:]+/g, '_')}`;
      const payload = createSavePayload(`High Score: ${Math.max(highScore, currentStats.score)} pts`);

      await uploadGameSaveToDrive(name, payload, `Alley Cat Save (${dateStr})`);
      showStatus(`Saved "${name}" to Google Drive!`, 'success');
      setSnapshotName('');
      await fetchDriveFiles();
    } catch (err: unknown) {
      console.error('Save error:', err);
      showStatus('Failed to upload save to Google Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportHuntReport = async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const reportDate = new Date().toLocaleString();
      const reportContent = `# 🐾 ANGRY ALLEY CAT - HUNTER CERTIFICATE & LOG
**Date:** ${reportDate}
**Player:** ${currentUser.displayName || currentUser.email}

---

## 🏆 Hunt Statistics
- **Best Record Score:** ${Math.max(highScore, currentStats.score).toLocaleString()} pts
- **Total Rats Caught:** ${currentStats.ratsCaught}
- **Max Hunter Combo:** ${currentStats.maxCombo}x
- **Alley Bosses Neutralized:** ${currentStats.bossesDefeated}
- **Powerups Harvested:** ${currentStats.powerupsCollected}

---

## 🐱 Prowler Loadout
- **Selected Skin:** ${selectedCatId.toUpperCase()}
- **Claw Trail:** ${selectedTrailId.toUpperCase()}
- **Unlocked Skins:** ${unlockedSkins.join(', ')}
- **Unlocked Trails:** ${unlockedTrails.join(', ')}

---

## 🎖️ Achievements Earned (${achievements.filter((a) => a.unlocked).length}/${achievements.length})
${achievements
  .filter((a) => a.unlocked)
  .map((a) => `- [x] **${a.title}**: ${a.desc}`)
  .join('\n')}

*Generated automatically by Angry Alley Cat Prowler Engine*
`;

      const title = `Hunter_Certificate_${Date.now()}`;
      await exportHuntReportToDrive(title, reportContent);
      showStatus('Hunter Certificate exported to your Google Drive!', 'success');
      await fetchDriveFiles();
    } catch (err: unknown) {
      console.error('Export report error:', err);
      showStatus('Failed to export certificate to Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // User confirmation for destructive file delete
  const executeDelete = async () => {
    if (!fileToDelete || !currentUser) return;
    setIsLoading(true);
    try {
      await deleteDriveFile(fileToDelete.id);
      showStatus(`Deleted "${fileToDelete.name}" from Google Drive`, 'info');
      setFileToDelete(null);
      await fetchDriveFiles();
    } catch (err: unknown) {
      console.error('Delete error:', err);
      showStatus('Failed to delete file from Google Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // User confirmation for restoring save file
  const executeRestore = async () => {
    if (!fileToRestore || !currentUser) return;
    setIsLoading(true);
    try {
      const payload = await loadGameSaveFromDrive(fileToRestore.id);
      onRestoreSave(payload);
      showStatus(`Restored save data from "${fileToRestore.name}"!`, 'success');
      setFileToRestore(null);
    } catch (err: unknown) {
      console.error('Restore error:', err);
      showStatus('Failed to restore save data from Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Google Drive Cloud Saves
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Cloud Sync
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Backup high scores, cat skins, and trophies directly to your Google Drive
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Toast */}
        <AnimatePresence>
          {statusMessage && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className={`px-6 py-2.5 text-xs font-medium flex items-center gap-2 border-b ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
                  : statusMessage.type === 'error'
                  ? 'bg-rose-950/70 border-rose-800 text-rose-200'
                  : 'bg-blue-950/70 border-blue-800 text-blue-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : statusMessage.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!currentUser ? (
            /* Sign-in prompt with official GSI button */
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-inner">
                <Cloud className="w-9 h-9" />
              </div>
              <div className="max-w-md space-y-2">
                <h3 className="text-base font-bold text-white">Connect Your Google Drive</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sign in with Google to sync your unlocked cat skins, high scores, achievements, and export hunt trophy logs across all devices.
                </p>
              </div>

              {/* Official Google Sign-In Button */}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="group relative inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm border border-slate-300 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
              >
                <svg className="w-5 h-5" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
                <span>{isSigningIn ? 'Connecting to Drive...' : 'Sign in with Google'}</span>
              </button>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>Stores game data securely in your Google Drive</span>
              </div>
            </div>
          ) : (
            /* Authenticated Drive Dashboard */
            <div className="space-y-6">
              {/* User Account Bar */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div className="flex items-center gap-3">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full border border-slate-600"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-bold text-amber-400 text-sm">
                      {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {currentUser.displayName || 'Google Drive User'}
                    </div>
                    <div className="text-xs text-slate-400">{currentUser.email}</div>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-700/60 hover:bg-slate-700 border border-slate-600/50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Upload Snapshot */}
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Backup Current Game State
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Upload high scores, unlocked skins ({unlockedSkins.length}), and achievements to Drive.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Snapshot Name (optional)"
                      value={snapshotName}
                      onChange={(e) => setSnapshotName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      onClick={handleQuickSave}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isLoading ? 'Saving...' : 'Save to Google Drive'}</span>
                    </button>
                  </div>
                </div>

                {/* Export Trophy Report */}
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" /> Export Hunter Certificate
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Export a formatted Markdown trophy report of your hunt records to your Drive folder.
                    </p>
                  </div>
                  <button
                    onClick={handleExportHuntReport}
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isLoading ? 'Exporting...' : 'Export Trophy Log (.md)'}</span>
                  </button>
                </div>
              </div>

              {/* Files in Google Drive */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-amber-400" /> Files in "Angry Alley Cat" Drive Folder
                  </h4>
                  <button
                    onClick={fetchDriveFiles}
                    disabled={isLoading}
                    className="p-1 rounded text-slate-400 hover:text-white transition-colors"
                    title="Refresh Files"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {files.length === 0 ? (
                  <div className="py-8 text-center rounded-xl bg-slate-950/40 border border-dashed border-slate-800 space-y-2">
                    <HardDrive className="w-8 h-8 mx-auto text-slate-600" />
                    <p className="text-xs text-slate-400">No cloud saves found in your Drive yet.</p>
                    <p className="text-[11px] text-slate-500">Click "Save to Google Drive" above to create your first backup.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80 rounded-xl bg-slate-950/60 border border-slate-800 overflow-hidden">
                    {files.map((file) => {
                      const isJson = file.name.endsWith('.json') || file.mimeType === 'application/json';
                      const formattedDate = file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : '';

                      return (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-3 hover:bg-slate-800/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 shrink-0">
                              {isJson ? <HardDrive className="w-4 h-4 text-amber-400" /> : <FileText className="w-4 h-4 text-cyan-400" />}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate max-w-[220px] sm:max-w-xs">
                                {file.name}
                              </div>
                              <div className="text-[10px] text-slate-400 flex items-center gap-2">
                                <span>{formattedDate}</span>
                                {file.size && <span>• {Math.round(parseInt(file.size, 10) / 1024)} KB</span>}
                                {file.description && <span className="truncate max-w-[150px]">• {file.description}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isJson && (
                              <button
                                onClick={() => setFileToRestore(file)}
                                className="p-1.5 rounded-lg text-xs font-medium text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-colors"
                                title="Restore Save from Google Drive"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => setFileToDelete(file)}
                              className="p-1.5 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-colors"
                              title="Delete from Google Drive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-amber-400" />
            Google Drive Storage Sync
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition-colors"
          >
            Close
          </button>
        </div>

        {/* User Confirmation Dialog for Destructive File Deletion (Mandatory for Workspace APIs) */}
        <AnimatePresence>
          {fileToDelete && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-sm rounded-xl bg-slate-900 border border-rose-600/50 p-5 space-y-4 text-center shadow-2xl"
              >
                <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">Delete file from Google Drive?</h3>
                  <p className="text-xs text-slate-300">
                    Are you sure you want to permanently delete <strong className="text-rose-300">"{fileToDelete.name}"</strong>? This action cannot be undone.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setFileToDelete(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={executeDelete}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg shadow-rose-600/30"
                  >
                    {isLoading ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* User Confirmation Dialog for Restoring Save Payload */}
        <AnimatePresence>
          {fileToRestore && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-sm rounded-xl bg-slate-900 border border-amber-600/50 p-5 space-y-4 text-center shadow-2xl"
              >
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
                  <Download className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">Restore Game Save?</h3>
                  <p className="text-xs text-slate-300">
                    Load game data from <strong className="text-amber-300">"{fileToRestore.name}"</strong>? Your unlocked skins and achievements will be updated with the saved state.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setFileToRestore(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={executeRestore}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors shadow-lg shadow-amber-500/30"
                  >
                    {isLoading ? 'Loading...' : 'Confirm Restore'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
