import React, { useState, useEffect } from 'react';
import { Song, UserPlaylist } from '../types';
import { 
  ListMusic, 
  Plus, 
  Trash2, 
  Play, 
  Pause, 
  X, 
  Check, 
  Music, 
  FolderPlus, 
  Sparkles,
  ChevronRight,
  FolderOpen
} from 'lucide-react';
import { 
  subscribeToUserPlaylists, 
  saveUserPlaylistCloud, 
  deleteUserPlaylistCloud 
} from '../services/firebase';

interface PlaylistManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  allSongs: Song[];
  currentSong: Song | null;
  isPlaying: boolean;
  onPlayPlaylist: (playlist: UserPlaylist, startIndex?: number) => void;
  onTogglePlay: () => void;
  isEnglish: boolean;
  isNightMode: boolean;
}

const PLAYLIST_COLORS = ['#2D4A2D', '#D4AF37', '#8A9A5B', '#1E331E', '#3D5A80', '#9B2226'];

export const PlaylistManagerModal: React.FC<PlaylistManagerModalProps> = ({
  isOpen,
  onClose,
  allSongs,
  currentSong,
  isPlaying,
  onPlayPlaylist,
  onTogglePlay,
  isEnglish,
  isNightMode
}) => {
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [selectedColor, setSelectedColor] = useState(PLAYLIST_COLORS[0]);

  // Load playlists from cloud and local storage
  useEffect(() => {
    if (!isOpen) return;

    const unsub = subscribeToUserPlaylists((cloudList) => {
      if (cloudList && cloudList.length > 0) {
        setPlaylists(cloudList);
        if (!selectedPlaylistId && cloudList[0]) {
          setSelectedPlaylistId(cloudList[0].id);
        }
      } else {
        // Initialize with local default playlist if empty
        const localSaved = localStorage.getItem('madh_user_playlists');
        if (localSaved) {
          const list: UserPlaylist[] = JSON.parse(localSaved);
          setPlaylists(list);
          if (!selectedPlaylistId && list[0]) {
            setSelectedPlaylistId(list[0].id);
          }
        }
      }
    });

    return () => unsub();
  }, [isOpen]);

  if (!isOpen) return null;

  const activePlaylist = playlists.find(p => p.id === selectedPlaylistId) || playlists[0] || null;

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;

    const newPl: UserPlaylist = {
      id: `pl_${Date.now()}`,
      name: newPlaylistName.trim(),
      description: newPlaylistDesc.trim() || undefined,
      createdAt: Date.now(),
      songIds: [],
      coverColor: selectedColor
    };

    const updated = [newPl, ...playlists];
    setPlaylists(updated);
    setSelectedPlaylistId(newPl.id);
    setIsCreatingNew(false);
    setNewPlaylistName('');
    setNewPlaylistDesc('');

    // Save to Firestore and LocalStorage
    try {
      localStorage.setItem('madh_user_playlists', JSON.stringify(updated));
      await saveUserPlaylistCloud(newPl);
    } catch (err) {
      console.error('Failed to save playlist:', err);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    if (!window.confirm(isEnglish ? 'Are you sure you want to delete this playlist?' : 'ഈ പ്ലേലിസ്റ്റ് ഒഴിവാക്കണമെന്ന് ഉറപ്പാണോ?')) {
      return;
    }

    const updated = playlists.filter(p => p.id !== playlistId);
    setPlaylists(updated);
    if (selectedPlaylistId === playlistId) {
      setSelectedPlaylistId(updated[0]?.id || null);
    }

    try {
      localStorage.setItem('madh_user_playlists', JSON.stringify(updated));
      await deleteUserPlaylistCloud(playlistId);
    } catch (err) {
      console.error('Failed to delete playlist:', err);
    }
  };

  const handleRemoveSongFromPlaylist = async (songId: string) => {
    if (!activePlaylist) return;

    const updatedPl: UserPlaylist = {
      ...activePlaylist,
      songIds: activePlaylist.songIds.filter(id => id !== songId)
    };

    const updatedList = playlists.map(p => p.id === activePlaylist.id ? updatedPl : p);
    setPlaylists(updatedList);

    try {
      localStorage.setItem('madh_user_playlists', JSON.stringify(updatedList));
      await saveUserPlaylistCloud(updatedPl);
    } catch (err) {
      console.error(err);
    }
  };

  const playlistSongs = activePlaylist 
    ? activePlaylist.songIds.map(id => allSongs.find(s => s.id === id)).filter((s): s is Song => Boolean(s))
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div 
        id="playlist-manager-modal"
        className={`relative w-full max-w-3xl rounded-2xl border shadow-2xl p-4 sm:p-6 transition-all my-6 max-h-[90vh] flex flex-col ${
          isNightMode 
            ? 'bg-[#152216] border-[#253D27] text-[#E8ECE6]' 
            : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
        }`}
      >
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-inherit shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#2D4A2D] text-[#D4AF37] flex items-center justify-center shadow-xs">
              <ListMusic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#2D4A2D] dark:text-[#D4AF37]">
                {isEnglish ? 'My Custom Playlists' : 'എന്റെ സ്വന്തം പ്ലേലിസ്റ്റുകൾ'}
              </h3>
              <p className="text-[11px] opacity-75">
                {isEnglish ? 'Create & organize your personal collection of Madh songs' : 'ഇഷ്ടപ്പെട്ട മദ്ഹ് ഗാനങ്ങൾ ക്രമീകരിച്ച് പ്രത്യേക പ്ലേലിസ്റ്റുകൾ നിർമ്മിക്കാം'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 hover:text-inherit cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Left sidebar playlists + Right song list */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
          
          {/* Left Column: Playlist selector & Create button */}
          <div className={`p-3 rounded-xl border flex flex-col justify-between overflow-y-auto ${
            isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-[#F4F1E9] border-[#E5E0D5]'
          }`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-inherit">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8A9A5B]">
                  {isEnglish ? 'Playlists' : 'പ്ലേലിസ്റ്റുകൾ'} ({playlists.length})
                </span>

                <button
                  id="btn-create-new-playlist-toggle"
                  onClick={() => setIsCreatingNew(!isCreatingNew)}
                  className="p-1 rounded-lg bg-[#2D4A2D] text-white hover:bg-[#1E331E] transition-all cursor-pointer"
                  title="പുതിയ പ്ലേലിസ്റ്റ്"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Create new playlist form */}
              {isCreatingNew && (
                <form onSubmit={handleCreatePlaylist} className="p-2.5 rounded-lg bg-black/10 dark:bg-white/5 border border-inherit space-y-2 animate-in fade-in">
                  <input
                    type="text"
                    required
                    placeholder={isEnglish ? 'Playlist Name...' : 'പ്ലേലിസ്റ്റിന്റെ പേര്...'}
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border outline-hidden ${
                      isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-white border-[#E5E0D5] text-[#2C3627]'
                    }`}
                  />
                  <input
                    type="text"
                    placeholder={isEnglish ? 'Description (optional)...' : 'വിവരണം (ഓപ്ഷണൽ)...'}
                    value={newPlaylistDesc}
                    onChange={(e) => setNewPlaylistDesc(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border outline-hidden ${
                      isNightMode ? 'bg-[#152216] border-[#253D27] text-white' : 'bg-white border-[#E5E0D5] text-[#2C3627]'
                    }`}
                  />
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-1 px-2 rounded-md bg-[#2D4A2D] text-white text-xs font-bold hover:bg-[#1E331E] cursor-pointer"
                    >
                      {isEnglish ? 'Save' : 'സേവ്'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingNew(false)}
                      className="py-1 px-2 rounded-md text-xs hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {isEnglish ? 'Cancel' : 'റദ്ദാക്കുക'}
                    </button>
                  </div>
                </form>
              )}

              {/* Playlists List */}
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {playlists.length === 0 ? (
                  <p className="text-xs opacity-60 text-center py-4">
                    {isEnglish ? 'No playlists created yet.' : 'പ്ലേലിസ്റ്റുകൾ ഒന്നും ഉണ്ടാക്കിയിട്ടില്ല.'}
                  </p>
                ) : (
                  playlists.map(pl => {
                    const isSelected = pl.id === activePlaylist?.id;
                    return (
                      <div
                        key={pl.id}
                        onClick={() => setSelectedPlaylistId(pl.id)}
                        className={`p-2 rounded-lg border transition-all flex items-center justify-between gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#2D4A2D] border-[#2D4A2D] text-white shadow-xs'
                            : (isNightMode 
                                ? 'bg-[#152216] border-[#253D27] hover:bg-[#1E331E]' 
                                : 'bg-white border-[#E5E0D5] hover:bg-[#F4F1E9]')
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div 
                            className="w-3 h-3 rounded-full shrink-0" 
                            style={{ backgroundColor: pl.coverColor || '#D4AF37' }} 
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{pl.name}</p>
                            <p className="text-[10px] opacity-75">{pl.songIds.length} {isEnglish ? 'songs' : 'ഗാനങ്ങൾ'}</p>
                          </div>
                        </div>

                        {isSelected && (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <button
              onClick={() => setIsCreatingNew(true)}
              className="mt-3 w-full py-2 px-3 rounded-xl border border-dashed border-[#8A9A5B] hover:bg-[#8A9A5B]/10 text-xs font-bold text-[#8A9A5B] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'New Playlist' : 'പുതിയ പ്ലേലിസ്റ്റ്'}</span>
            </button>
          </div>

          {/* Right Column: Songs in Selected Playlist */}
          <div className="md:col-span-2 flex flex-col justify-between overflow-hidden">
            {activePlaylist ? (
              <div className="h-full flex flex-col">
                
                {/* Playlist Banner & Controls */}
                <div className={`p-3 rounded-xl border mb-3 flex items-center justify-between gap-3 ${
                  isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs'
                }`}>
                  <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-extrabold text-[#2D4A2D] dark:text-[#D4AF37] truncate">
                      {activePlaylist.name}
                    </h4>
                    {activePlaylist.description && (
                      <p className="text-[11px] opacity-75 truncate">{activePlaylist.description}</p>
                    )}
                    <span className="text-[10px] text-[#8A9A5B] font-semibold">
                      {playlistSongs.length} {isEnglish ? 'songs included' : 'ഗാനങ്ങൾ അടങ്ങിയിരിക്കുന്നു'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {playlistSongs.length > 0 && (
                      <button
                        id="btn-play-whole-playlist"
                        onClick={() => onPlayPlaylist(activePlaylist, 0)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2D4A2D] hover:bg-[#1E331E] text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{isEnglish ? 'Play All' : 'എല്ലാം കേൾക്കൂ'}</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleDeletePlaylist(activePlaylist.id)}
                      className="p-1.5 rounded-full hover:bg-red-500/15 text-red-500 cursor-pointer"
                      title="പ്ലേലിസ്റ്റ് ഡിലീറ്റ് ചെയ്യുക"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Song list in playlist */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {playlistSongs.length === 0 ? (
                    <div className="py-12 text-center space-y-2 opacity-70">
                      <FolderOpen className="w-10 h-10 mx-auto text-[#8A9A5B]" />
                      <p className="text-xs font-medium">
                        {isEnglish 
                          ? 'This playlist has no songs yet. Add songs using the "Add to Playlist" button on any song card.' 
                          : 'ഈ പ്ലേലിസ്റ്റിൽ ഗാനങ്ങൾ ഒന്നും ചേർത്തിട്ടില്ല. പ്രധാന ലിസ്റ്റിലെ ഏതൊരു പാട്ടിന് താഴെയും ഉള്ള ബട്ടൺ വഴി ഇവിടെ ചേർക്കാം.'}
                      </p>
                    </div>
                  ) : (
                    playlistSongs.map((song, idx) => {
                      const isThisPlaying = isPlaying && currentSong?.id === song.id;
                      return (
                        <div
                          key={song.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                            isNightMode 
                              ? 'bg-[#101911] border-[#253D27] hover:border-[#8A9A5B]/50' 
                              : 'bg-white border-[#E5E0D5] hover:border-[#8A9A5B]/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              onClick={() => onPlayPlaylist(activePlaylist, idx)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                                isThisPlaying ? 'bg-[#2D4A2D] text-white ring-2 ring-[#8A9A5B]' : 'bg-[#F4F1E9] text-[#2D4A2D] hover:bg-[#2D4A2D] hover:text-white'
                              }`}
                            >
                              {isThisPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current translate-x-0.5" />}
                            </button>

                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate text-[#2D4A2D] dark:text-[#D4AF37]">
                                {isEnglish ? song.titleEn : song.titleMl}
                              </p>
                              <p className="text-[10px] opacity-70 truncate">
                                {isEnglish ? song.munshidEn : song.munshid} • {song.durationFormatted}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => handleRemoveSongFromPlaylist(song.id)}
                            className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                            title="പ്ലേലിസ്റ്റിൽ നിന്ന് നീക്കം ചെയ്യുക"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-8 opacity-60 text-center text-xs">
                {isEnglish ? 'Select or create a playlist to view its contents.' : 'ഒരു പ്ലേലിസ്റ്റ് തിരഞ്ഞെടുക്കുകയോ പുതിയത് നിർമ്മിക്കുകയോ ചെയ്യുക.'}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
