import React, { useState, useEffect } from 'react';
import { Song, UserPlaylist } from '../types';
import { 
  ListPlus, 
  Plus, 
  Check, 
  X, 
  FolderPlus, 
  Music2 
} from 'lucide-react';
import { 
  subscribeToUserPlaylists, 
  saveUserPlaylistCloud 
} from '../services/firebase';

interface AddToPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: Song | null;
  isEnglish: boolean;
  isNightMode: boolean;
  onPlaylistUpdated?: () => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  isOpen,
  onClose,
  song,
  isEnglish,
  isNightMode,
  onPlaylistUpdated
}) => {
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToUserPlaylists((list) => {
      if (list && list.length > 0) {
        setPlaylists(list);
      } else {
        const local = localStorage.getItem('madh_user_playlists');
        if (local) setPlaylists(JSON.parse(local));
      }
    });
    return () => unsub();
  }, [isOpen]);

  if (!isOpen || !song) return null;

  const handleToggleSongInPlaylist = async (playlist: UserPlaylist) => {
    const isAlreadyIn = playlist.songIds.includes(song.id);
    const updatedSongIds = isAlreadyIn
      ? playlist.songIds.filter(id => id !== song.id)
      : [...playlist.songIds, song.id];

    const updatedPl: UserPlaylist = {
      ...playlist,
      songIds: updatedSongIds
    };

    const updatedList = playlists.map(p => p.id === playlist.id ? updatedPl : p);
    setPlaylists(updatedList);

    try {
      localStorage.setItem('madh_user_playlists', JSON.stringify(updatedList));
      await saveUserPlaylistCloud(updatedPl);
      setSuccessMessage(isAlreadyIn 
        ? (isEnglish ? 'Removed from playlist' : 'പ്ലേലിസ്റ്റിൽ നിന്ന് നീക്കം ചെയ്തു')
        : (isEnglish ? 'Added to playlist!' : 'പ്ലേലിസ്റ്റിലേക്ക് ചേർത്തു!'));
      
      if (onPlaylistUpdated) onPlaylistUpdated();
      setTimeout(() => setSuccessMessage(null), 1500);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;

    const newPl: UserPlaylist = {
      id: `pl_${Date.now()}`,
      name: newPlaylistName.trim(),
      createdAt: Date.now(),
      songIds: [song.id],
      coverColor: '#2D4A2D'
    };

    const updated = [newPl, ...playlists];
    setPlaylists(updated);
    setIsCreatingNew(false);
    setNewPlaylistName('');

    try {
      localStorage.setItem('madh_user_playlists', JSON.stringify(updated));
      await saveUserPlaylistCloud(newPl);
      setSuccessMessage(isEnglish ? 'Created & Added!' : 'പുതിയ പ്ലേലിസ്റ്റ് നിർമ്മിച്ച് ചേർത്തു!');
      if (onPlaylistUpdated) onPlaylistUpdated();
      setTimeout(() => setSuccessMessage(null), 1500);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        id="add-to-playlist-modal"
        className={`relative w-full max-w-md rounded-2xl border shadow-2xl p-4 sm:p-5 transition-all ${
          isNightMode 
            ? 'bg-[#152216] border-[#253D27] text-[#E8ECE6]' 
            : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
        }`}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-inherit">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#2D4A2D] text-[#D4AF37] flex items-center justify-center">
              <ListPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-[#2D4A2D] dark:text-[#D4AF37] truncate">
                {isEnglish ? 'Add to Playlist' : 'പ്ലേലിസ്റ്റിലേക്ക് ചേർക്കുക'}
              </h3>
              <p className="text-[11px] opacity-75 truncate">
                🎵 {isEnglish ? song.titleEn : song.titleMl}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 hover:text-inherit cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success toast */}
        {successMessage && (
          <div className="mb-3 p-2 rounded-xl bg-[#2D4A2D] text-white text-xs font-bold flex items-center justify-center gap-1.5 animate-in fade-in">
            <Check className="w-3.5 h-3.5 text-[#8A9A5B]" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Create new playlist toggle */}
        {isCreatingNew ? (
          <form onSubmit={handleCreateAndAdd} className="mb-3 p-3 rounded-xl bg-black/10 dark:bg-white/5 border border-inherit space-y-2">
            <label className="block text-xs font-bold">
              {isEnglish ? 'New Playlist Name' : 'പുതിയ പ്ലേലിസ്റ്റിന്റെ പേര്'}
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder={isEnglish ? 'e.g. Favorite Salawat' : 'ഉദാ: പ്രിയപ്പെട്ട സ്വലാത്തുകൾ'}
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg text-xs border outline-hidden ${
                isNightMode ? 'bg-[#101911] border-[#253D27] text-white' : 'bg-white border-[#E5E0D5] text-[#2C3627]'
              }`}
            />
            <div className="flex gap-1.5 pt-1">
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 rounded-lg bg-[#2D4A2D] text-white text-xs font-bold cursor-pointer"
              >
                {isEnglish ? 'Create & Add' : 'നിർമ്മിച്ച് ചേർക്കുക'}
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingNew(false)}
                className="py-1.5 px-3 rounded-lg text-xs hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                {isEnglish ? 'Cancel' : 'റദ്ദാക്കുക'}
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsCreatingNew(true)}
            className="mb-3 w-full py-2 px-3 rounded-xl border border-dashed border-[#8A9A5B] hover:bg-[#8A9A5B]/10 text-xs font-bold text-[#8A9A5B] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>{isEnglish ? 'Create New Playlist' : 'പുതിയ പ്ലേലിസ്റ്റ് നിർമ്മിക്കുക'}</span>
          </button>
        )}

        {/* Existing Playlists Checklist */}
        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
          {playlists.length === 0 ? (
            <p className="text-xs text-center py-6 opacity-60">
              {isEnglish ? 'No existing playlists. Create one above!' : 'പ്ലേലിസ്റ്റുകൾ ഒന്നും ലഭ്യമല്ല. മുകളിൽ പുതിയത് നിർമ്മിക്കൂ!'}
            </p>
          ) : (
            playlists.map(pl => {
              const isIncluded = pl.songIds.includes(song.id);
              return (
                <div
                  key={pl.id}
                  onClick={() => handleToggleSongInPlaylist(pl)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isIncluded
                      ? 'bg-[#2D4A2D]/15 border-[#2D4A2D] dark:border-[#D4AF37]'
                      : (isNightMode ? 'bg-[#101911] border-[#253D27] hover:bg-[#152216]' : 'bg-white border-[#E5E0D5] hover:bg-[#F4F1E9]')
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div 
                      className="w-3.5 h-3.5 rounded-full shrink-0" 
                      style={{ backgroundColor: pl.coverColor || '#D4AF37' }} 
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{pl.name}</p>
                      <p className="text-[10px] opacity-70">{pl.songIds.length} {isEnglish ? 'songs' : 'ഗാനങ്ങൾ'}</p>
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                    isIncluded ? 'bg-[#2D4A2D] border-[#2D4A2D] text-white' : 'border-gray-400 opacity-60'
                  }`}>
                    {isIncluded && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t border-inherit flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs font-bold cursor-pointer"
          >
            {isEnglish ? 'Done' : 'പൂർത്തിയായി'}
          </button>
        </div>

      </div>
    </div>
  );
};
