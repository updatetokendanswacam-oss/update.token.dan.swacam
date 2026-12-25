import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Edit2,
  Plus,
  Check,
  X,
  Search,
  Layers,
  TrendingUp,
  Camera,
  Trash2,
  CornerDownLeft,
  Eye,
  PlusSquare,
  ChevronDown,
  Calendar,
  RefreshCw,
  Clock
} from 'lucide-react';
import { UpdateCategory, SiteItem, User } from '../types';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { getOptimizedPhotoUrl } from '../utils/photoCache';
import { getRealTimeWIBDateString, getRealTimeWIBDateTimeString } from './AddCategoryModal';

interface SiteItemCardProps {
  site: SiteItem;
  isAdmin: boolean;
  isSwacam: boolean;
  isStandbyTeam?: boolean;
  showCamera: boolean;
  onToggleCheck: (siteId: string) => void;
  onEditSite: (site: SiteItem) => void;
  onDeleteSite: (siteId: string) => void;
  onAddToken: (siteId: string, token: string) => void;
  onRemoveToken: (siteId: string, tokenIndex: number) => void;
  onOpenCamera: (site: SiteItem) => void;
  onViewPhoto: (site: SiteItem, photoIndex: number) => void;
  onUpdateStatusColor?: (siteId: string, statusColor: 'off' | 'ijin_sakit' | 'standby') => void;
}

const SiteItemCard: React.FC<SiteItemCardProps> = React.memo(({
  site,
  isAdmin,
  isSwacam,
  isStandbyTeam,
  showCamera,
  onToggleCheck,
  onEditSite,
  onDeleteSite,
  onAddToken,
  onRemoveToken,
  onOpenCamera,
  onViewPhoto,
  onUpdateStatusColor,
}) => {
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [tokenInputText, setTokenInputText] = useState('');

  const hasTokens = site.tokens && site.tokens.length > 0;

  const handleTokenSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = tokenInputText.trim().replace(/^#\s*/, '');
    if (clean) {
      onAddToken(site.id, clean);
      setTokenInputText('');
      setIsInputOpen(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow transition-shadow">
      {/* Header Row: Circular toggle, Site identifiers, Edit/Delete icons */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Circle Check/Cross Icon */}
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleCheck(site.id)}
            title={site.checked ? 'Klik untuk tandai Belum (✕)' : 'Klik untuk tandai Sudah (✓)'}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer shrink-0 ${
              site.checked
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100 ring-2 ring-emerald-500/20'
                : 'bg-red-50/80 border border-red-100 text-red-500 hover:bg-red-100'
            }`}
          >
            {site.checked ? (
              <Check className="w-5 h-5 stroke-[3]" />
            ) : (
              <X className="w-4 h-4 stroke-[3]" />
            )}
          </button>

          {/* Site Information */}
          <div className="min-w-0 flex-1">
            {/* Meter ID & Site ID Tag & Checked By */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm sm:text-base font-bold text-slate-800">
                {site.meterId || '-'}
              </span>
              {site.siteId && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold font-mono">
                  {site.siteId}
                </span>
              )}
              {site.checked && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1">
                  ✓ {site.checkedBy || site.updatedBy || 'Petugas'}
                </span>
              )}
            </div>

            {/* Site Name */}
            <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-700 break-words leading-snug whitespace-pre-wrap">
              {site.siteName}
            </p>

            {/* Status Color Selector Buttons (Hanya untuk Standby Team) */}
            {isStandbyTeam && (
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onUpdateStatusColor?.(site.id, 'off')}
                  title="Tandai Status OFF (🔴)"
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    site.statusColor === 'off' || (!site.checked && site.statusColor !== 'ijin_sakit')
                      ? 'bg-rose-100 text-rose-700 border border-rose-300 ring-2 ring-rose-400/40'
                      : 'bg-slate-100 text-slate-600 hover:bg-rose-50 border border-slate-200'
                  }`}
                >
                  <span>🔴</span>
                  <span>off</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatusColor?.(site.id, 'ijin_sakit')}
                  title="Tandai Status Ijin / Sakit (🟡)"
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    site.statusColor === 'ijin_sakit'
                      ? 'bg-amber-100 text-amber-800 border border-amber-300 ring-2 ring-amber-400/40'
                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 border border-slate-200'
                  }`}
                >
                  <span>🟡</span>
                  <span>ijin/sakit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatusColor?.(site.id, 'standby')}
                  title="Tandai Status Standby (🟢)"
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    site.statusColor === 'standby' || site.checked
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 ring-2 ring-emerald-400/40'
                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 border border-slate-200'
                  }`}
                >
                  <span>🟢</span>
                  <span>standby</span>
                </button>
              </div>
            )}

            {/* Token display / Tambah catatan area */}
            {!isSwacam && (
              <div className="mt-2">
                {/* Clean token numbers */}
                {hasTokens && (
                  <div className="space-y-1 mb-2">
                    {site.tokens!.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs sm:text-sm font-mono font-semibold text-emerald-700 bg-emerald-50/60 px-2.5 py-1 rounded-lg border border-emerald-100"
                      >
                        <span>{t.replace(/^#\s*/, '')}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveToken(site.id, idx);
                          }}
                          title="Hapus nomor token ini"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-100/70 transition cursor-pointer"
                          aria-label="Hapus nomor token"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* "Tambah catatan" button or input form */}
                {isInputOpen ? (
                  <form
                    onSubmit={handleTokenSubmit}
                    className="flex items-center gap-2 mt-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={tokenInputText}
                      onChange={(e) => setTokenInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleTokenSubmit();
                        }
                      }}
                      placeholder="Masukkan nomor token..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-blue-500 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none shadow-xs"
                    />
                    <button
                      type="submit"
                      title="Simpan nomor token"
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1e2238] hover:bg-[#2b304f] text-white text-xs font-bold transition cursor-pointer"
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                      <span>Return</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsInputOpen(false);
                        setTokenInputText('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium cursor-pointer"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsInputOpen(true)}
                    className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition font-medium cursor-pointer"
                  >
                    <PlusSquare className="w-3.5 h-3.5" />
                    <span>Tambah catatan</span>
                  </button>
                )}
              </div>
            )}

            {/* Camera / Photos Section (for Swacam & Manual Token) */}
            {showCamera && (
              <div className="mt-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    Dokumentasi Foto ({site.photos?.length || 0} foto):
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCamera(site)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Foto</span>
                  </button>
                </div>

                {/* Thumbnails */}
                {site.photos && site.photos.length > 0 && (
                  <div className="flex items-center gap-2 mt-2 overflow-x-auto pb-1">
                    {site.photos.map((photo, pIdx) => {
                      const photoUrl = getOptimizedPhotoUrl(photo) || photo.dataUrl || photo.storageUrl || (photo as any).url || '';
                      return (
                        <div
                          key={photo.id || pIdx}
                          onClick={() => onViewPhoto(site, pIdx)}
                          className="relative group shrink-0 w-20 h-14 rounded-lg overflow-hidden border border-slate-200 cursor-pointer bg-slate-100 flex items-center justify-center"
                        >
                          <img
                            src={photoUrl || undefined}
                            alt="Foto Meter"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              if (photo.dataUrl && e.currentTarget.src !== photo.dataUrl) {
                                e.currentTarget.src = photo.dataUrl;
                              } else if (photo.storageUrl && e.currentTarget.src !== photo.storageUrl) {
                                e.currentTarget.src = photo.storageUrl;
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                            <Eye className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Edit & Delete Icons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditSite(site);
            }}
            title="Edit data site"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Edit site"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSite(site.id);
            }}
            title={`Hapus site ${site.siteId || site.siteName}`}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-95 transition cursor-pointer"
            aria-label="Hapus site"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}, (prev, next) => {
  return (
    prev.site.id === next.site.id &&
    prev.site.checked === next.site.checked &&
    prev.site.checkedBy === next.site.checkedBy &&
    prev.site.statusColor === next.site.statusColor &&
    prev.site.siteName === next.site.siteName &&
    prev.site.siteId === next.site.siteId &&
    prev.site.meterId === next.site.meterId &&
    prev.site.updatedAt === next.site.updatedAt &&
    prev.site.tokens === next.site.tokens &&
    prev.site.photos === next.site.photos &&
    prev.isAdmin === next.isAdmin &&
    prev.isSwacam === next.isSwacam &&
    prev.isStandbyTeam === next.isStandbyTeam &&
    prev.showCamera === next.showCamera
  );
});

function formatCalendarPickerDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      const options: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      };
      const formatted = new Intl.DateTimeFormat('id-ID', options).format(d);
      return `Hari ${formatted.replace(',', ' -')}`;
    }
  } catch {}
  return dateStr;
}

interface CategoryDetailViewProps {
  category: UpdateCategory;
  currentUser: User | null;
  onBackToOverview: () => void;
  onOpenWhatsApp: (filter?: 'all' | 'unchecked' | 'checked') => void;
  onEditCategoryTitle: () => void;
  onUpdateCategoryPeriod?: (categoryId: string, newPeriod: string) => Promise<void> | void;
  onAddNewSite: () => void;
  onToggleCheck: (siteId: string) => void;
  onEditSite: (site: SiteItem) => void;
  onDeleteSite: (siteId: string) => void;
  onAddToken: (siteId: string, token: string) => void;
  onRemoveToken: (siteId: string, tokenIndex: number) => void;
  onOpenCamera: (site: SiteItem) => void;
  onViewPhoto: (site: SiteItem, photoIndex: number) => void;
  onUpdateStatusColor?: (siteId: string, statusColor: 'off' | 'ijin_sakit' | 'standby') => void;
}

export const CategoryDetailView: React.FC<CategoryDetailViewProps> = React.memo(({
  category,
  currentUser,
  onBackToOverview,
  onOpenWhatsApp,
  onEditCategoryTitle,
  onUpdateCategoryPeriod,
  onAddNewSite,
  onToggleCheck,
  onEditSite,
  onDeleteSite,
  onAddToken,
  onRemoveToken,
  onOpenCamera,
  onViewPhoto,
  onUpdateStatusColor,
}) => {
  const { syncState } = useSyncStatus();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unchecked' | 'checked'>('all');
  const [displayLimit, setDisplayLimit] = useState(35);

  const [isEditingPeriod, setIsEditingPeriod] = useState(false);
  const [periodInput, setPeriodInput] = useState(category.period || '');

  React.useEffect(() => {
    setPeriodInput(category.period || '');
  }, [category.period]);

  const handleSavePeriod = () => {
    const clean = periodInput.trim();
    if (clean && onUpdateCategoryPeriod) {
      onUpdateCategoryPeriod(category.id, clean);
    }
    setIsEditingPeriod(false);
  };

  const totalSites = category.sites.length;
  const checkedSites = useMemo(
    () => category.sites.filter((s) => s.checked).length,
    [category.sites]
  );
  const uncheckedSites = totalSites - checkedSites;
  const percentage = useMemo(
    () => (totalSites > 0 ? ((checkedSites / totalSites) * 100).toFixed(2).replace('.', ',') : '0,00'),
    [totalSites, checkedSites]
  );

  const isSwacam = category.type === 'swacam';
  const isTokenManual = category.type === 'token_manual';
  const isNeteco = category.type === 'neteco_unmon' || category.title.toLowerCase().includes('neteco');

  // Real-time ticking WIB clock for NETECO UNMON category
  const [liveWibTime, setLiveWibTime] = useState(() => getRealTimeWIBDateTimeString());

  useEffect(() => {
    if (!isNeteco) return;
    const timer = setInterval(() => {
      setLiveWibTime(getRealTimeWIBDateTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, [isNeteco]);
  const isStandbyTeam = category.type === 'standby_team' || category.title.toLowerCase().includes('standby') || category.title.toLowerCase().includes('jadwal');
  const isCustom = category.type === 'custom';
  const badgeText = category.customTypeName
    ? category.customTypeName.toUpperCase()
    : isStandbyTeam
    ? 'JADWAL STANDBY TEAM MBP'
    : isNeteco
    ? 'LIST NETECO UNMON'
    : isSwacam
    ? 'SWACAM / CATAT METER'
    : isTokenManual
    ? 'TOKEN LISTRIK MANUAL'
    : isCustom
    ? 'KATEGORI KUSTOM'
    : 'TOKEN LISTRIK';
  const isAdmin = currentUser?.role === 'admin';

  // Filtered sites with memoization
  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return category.sites.filter((site) => {
      const matchesSearch =
        !q ||
        site.meterId.toLowerCase().includes(q) ||
        site.siteId.toLowerCase().includes(q) ||
        site.siteName.toLowerCase().includes(q) ||
        (site.tokens && site.tokens.some((t) => t.toLowerCase().includes(q)));

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'checked'
          ? site.checked
          : !site.checked;

      return matchesSearch && matchesStatus;
    });
  }, [category.sites, searchQuery, statusFilter]);

  // Sliced items for smooth progressive rendering
  const visibleSites = useMemo(() => {
    return filteredSites.slice(0, displayLimit);
  }, [filteredSites, displayLimit]);

  const hasMore = filteredSites.length > displayLimit;

  const handleLoadMore = useCallback(() => {
    setDisplayLimit((prev) => prev + 35);
  }, []);

  const handleShowAll = useCallback(() => {
    setDisplayLimit(filteredSites.length);
  }, [filteredSites.length]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 animate-in fade-in">
      {/* Top Back Link */}
      <button
        onClick={onBackToOverview}
        className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition active:scale-95 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Semua periode</span>
      </button>

      {/* Header Info */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-block px-3 py-1 rounded-lg bg-[#eeeffa] text-[#494c7e] text-[11px] font-bold tracking-wider uppercase">
            {badgeText}
          </span>
          {syncState === 'live' && (
            <span
              title="Sinkronisasi Real-Time Firestore Aktif"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>LIVE</span>
            </span>
          )}
          {syncState === 'connecting' && (
            <span
              title="Menghubungkan ke Database..."
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
              <span>CONNECTING</span>
            </span>
          )}
          {syncState === 'offline' && (
            <span
              title="Mode Offline — Data tersimpan lokal"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>OFFLINE</span>
            </span>
          )}
          {!isAdmin && (
            <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              ✓ Izin Akses: Ceklis, Silang & Share WA
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#1e2238] tracking-tight">
          {category.title}
        </h1>
        {isNeteco ? (
          /* Calendar Day & Date Box (KHUSUS LIST NETECO UNMON EASTERN JABO) */
          <div className="mt-2.5 p-3.5 bg-white border border-emerald-200/90 rounded-2xl shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div
              className="flex items-center gap-3 min-w-0 flex-1"
            >
              {/* Icon Kalender Nyata - Klik untuk buka picker */}
              <div className="relative p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 shrink-0 transition cursor-pointer group" title="Buka Kalender untuk Setel Tanggal">
                <Calendar className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
                <input
                  type="date"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title="Klik untuk memilih tanggal dari kalender"
                  onChange={(e) => {
                    if (e.target.value) {
                      const formatted = formatCalendarPickerDate(e.target.value);
                      if (formatted) {
                        setPeriodInput(formatted);
                        if (onUpdateCategoryPeriod) {
                          onUpdateCategoryPeriod(category.id, formatted);
                        }
                      }
                    }
                  }}
                />
              </div>

              {isEditingPeriod ? (
                <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap sm:flex-nowrap" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={periodInput}
                    onChange={(e) => setPeriodInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSavePeriod();
                      }
                    }}
                    placeholder="Contoh: Hari Sabtu - 31 Oktober 2026"
                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border border-blue-500 font-bold text-xs sm:text-sm text-slate-900 bg-blue-50/20 focus:outline-none"
                    autoFocus
                  />

                  {/* Kalender Interaktif (Native Date Picker Button) */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>📅 Kalender</span>
                    </button>
                    <input
                      type="date"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      title="Pilih Tanggal dari Kalender Nyata"
                      onChange={(e) => {
                        if (e.target.value) {
                          const formatted = formatCalendarPickerDate(e.target.value);
                          if (formatted) setPeriodInput(formatted);
                        }
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setPeriodInput(getRealTimeWIBDateString())}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                    title="Suntikkan Tanggal WIB Real-Time Kalender"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Real-Time WIB</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSavePeriod}
                    className="px-3 py-1.5 rounded-xl bg-[#1e2238] hover:bg-[#2b304f] text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingPeriod(false);
                      setPeriodInput(category.period || '');
                    }}
                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                      JAM & WAKTU REAL-TIME (WIB):
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Real-Time WIB / Kalender
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 truncate font-mono">
                    {category.period && !category.period.startsWith('Hari') ? category.period : liveWibTime}
                  </p>
                </div>
              )}
            </div>

            {!isEditingPeriod && (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {/* Kalender Interaktif (Native Date Picker Button) */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                  >
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    <span>📅 Pilih Tanggal</span>
                  </button>
                  <input
                    type="date"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    title="Klik untuk membuka kalender interaktif"
                    onChange={(e) => {
                      if (e.target.value) {
                        const formatted = formatCalendarPickerDate(e.target.value);
                        if (formatted) {
                          setPeriodInput(formatted);
                          if (onUpdateCategoryPeriod) {
                            onUpdateCategoryPeriod(category.id, formatted);
                          }
                        }
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const realTimeStr = getRealTimeWIBDateString();
                    if (onUpdateCategoryPeriod) {
                      onUpdateCategoryPeriod(category.id, realTimeStr);
                    }
                    setPeriodInput(realTimeStr);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  title="Perbarui otomatis ke Tanggal WIB Hari Ini"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Real-Time WIB</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingPeriod(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  title="Ubah hari/tanggal secara manual"
                >
                  <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Setting Manual</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* SISA KATEGORI LAIN (Swacam, Token SWFM, Token Manual): Tampilkan teks biasa */
          <p className="text-sm text-slate-500 font-medium mt-1">{category.period}</p>
        )}

        {/* Legend banner for Standby Team */}
        {isStandbyTeam && (
          <div className="mt-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Keterangan Status:</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold">🔴 off</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">🟡 ijin/sakit</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">🟢 standby</span>
            </div>
          </div>
        )}

        {/* Action Buttons: Kirim WhatsApp (Semua), Edit judul (Admin), + Tambah site (Admin) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {/* Kirim WhatsApp */}
          <button
            type="button"
            onClick={() => onOpenWhatsApp('all')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>Kirim WhatsApp</span>
          </button>

          {/* Edit judul */}
          <button
            type="button"
            onClick={onEditCategoryTitle}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Edit2 className="w-4 h-4 text-slate-500" />
            <span>Edit judul</span>
          </button>

          {/* Admin Only Actions */}
          {isAdmin && (
            <button
              type="button"
              onClick={onAddNewSite}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e2238] hover:bg-[#2b304f] text-white text-sm font-semibold shadow-md transition active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah site</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Metric Cards Grid (2x2) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Card 1: JUMLAH SITE */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5" />
            <span>JUMLAH SITE</span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#1e2238]">
            {totalSites}
          </div>
        </div>

        {/* Card 2: SUDAH TERCENTANG */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
              <span>SUDAH TERCENTANG</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenWhatsApp('checked')}
              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Kirim WA khusus daftar Sudah Tercentang"
            >
              <MessageSquare className="w-3 h-3 text-emerald-600" />
              <span>WA</span>
            </button>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-600">
            {checkedSites}
          </div>
        </div>

        {/* Card 3: BELUM TERCENTANG */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <X className="w-3.5 h-3.5 text-red-500 stroke-[3]" />
              <span>BELUM TERCENTANG</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenWhatsApp('unchecked')}
              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Kirim WA khusus daftar Belum Tercentang"
            >
              <MessageSquare className="w-3 h-3 text-rose-600" />
              <span>WA</span>
            </button>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-red-500">
            {uncheckedSites}
          </div>
        </div>

        {/* Card 4: SUBMITTED */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
            <span>SUBMITTED</span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#1e2238]">
            {percentage}%
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pt-1">
        <button
          onClick={() => {
            setStatusFilter('all');
            setDisplayLimit(35);
          }}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            statusFilter === 'all'
              ? 'bg-[#1e2238] text-white shadow-xs'
              : 'bg-[#f0f2f8] hover:bg-[#e4e7f2] text-slate-600'
          }`}
        >
          Semua
        </button>

        <button
          onClick={() => {
            setStatusFilter('unchecked');
            setDisplayLimit(35);
          }}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            statusFilter === 'unchecked'
              ? 'bg-[#1e2238] text-white shadow-xs'
              : 'bg-[#f0f2f8] hover:bg-[#e4e7f2] text-slate-600'
          }`}
        >
          Belum Tercentang ({uncheckedSites})
        </button>

        <button
          onClick={() => {
            setStatusFilter('checked');
            setDisplayLimit(35);
          }}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            statusFilter === 'checked'
              ? 'bg-[#1e2238] text-white shadow-xs'
              : 'bg-[#f0f2f8] hover:bg-[#e4e7f2] text-slate-600'
          }`}
        >
          Sudah Tercentang ({checkedSites})
        </button>

        {statusFilter === 'unchecked' && (
          <button
            onClick={() => onOpenWhatsApp('unchecked')}
            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            title="Kirim ke WhatsApp khusus list Belum Tercentang"
          >
            <MessageSquare className="w-3.5 h-3.5 text-rose-600" />
            <span>Kirim WA Belum Tercentang ({uncheckedSites})</span>
          </button>
        )}

        {statusFilter === 'checked' && (
          <button
            onClick={() => onOpenWhatsApp('checked')}
            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            title="Kirim ke WhatsApp khusus list Sudah Tercentang"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Kirim WA Sudah Tercentang ({checkedSites})</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setDisplayLimit(35);
          }}
          placeholder="Cari nomor, kode, atau nama..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-slate-200/90 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-xs transition"
        />
      </div>

      {/* Site Cards List */}
      <div className="space-y-3">
        {visibleSites.length > 0 ? (
          <>
            {category.id === 'cat-token-btsh' || category.id === 'cat-token-depotel' || category.id === 'cat-token-manual' || category.id === 'cat-swacam-depotel' || category.id === 'cat-neteco-naru' || category.id === 'cat-neteco-unmon' || category.title.toLowerCase().includes('btsh') || category.title.toLowerCase().includes('swfm') || category.title.toLowerCase().includes('manual') || category.title.toLowerCase().includes('swacam') || category.title.toLowerCase().includes('naru') || category.title.toLowerCase().includes('neteco') || category.type === 'token' || category.type === 'token_manual' || category.type === 'swacam' || category.type === 'neteco_unmon' ? (
              (() => {
                const splitIdx = Math.ceil(category.sites.length / 2);
                const jaktim1 = visibleSites.filter(site => (site.section ? site.section === 'TO JAKARTA TIMUR 1' : category.sites.indexOf(site) < splitIdx));
                const jaktim2 = visibleSites.filter(site => (site.section ? site.section === 'TO JAKARTA TIMUR 2' : category.sites.indexOf(site) >= splitIdx));
                return (
                  <>
                    <div className="py-2.5 px-4 bg-[#1e2238] text-white font-black text-xs sm:text-sm rounded-xl tracking-wider uppercase shadow-xs flex items-center justify-between">
                      <span>TO JAKARTA TIMUR 1</span>
                      <span className="text-xs font-normal text-slate-300">({jaktim1.length} Site)</span>
                    </div>
                    {jaktim1.map((site) => (
                      <SiteItemCard
                        key={site.id}
                        site={site}
                        isAdmin={isAdmin}
                        isSwacam={isSwacam}
                        isStandbyTeam={isStandbyTeam}
                        showCamera={category.allowCamera}
                        onToggleCheck={onToggleCheck}
                        onEditSite={onEditSite}
                        onDeleteSite={onDeleteSite}
                        onAddToken={onAddToken}
                        onRemoveToken={onRemoveToken}
                        onOpenCamera={onOpenCamera}
                        onViewPhoto={onViewPhoto}
                        onUpdateStatusColor={onUpdateStatusColor}
                      />
                    ))}

                    {jaktim2.length > 0 && (
                      <>
                        <div className="mt-5 py-2.5 px-4 bg-[#1e2238] text-white font-black text-xs sm:text-sm rounded-xl tracking-wider uppercase shadow-xs flex items-center justify-between">
                          <span>TO JAKARTA TIMUR 2</span>
                          <span className="text-xs font-normal text-slate-300">({jaktim2.length} Site)</span>
                        </div>
                        {jaktim2.map((site) => (
                          <SiteItemCard
                            key={site.id}
                            site={site}
                            isAdmin={isAdmin}
                            isSwacam={isSwacam}
                            isStandbyTeam={isStandbyTeam}
                            showCamera={category.allowCamera}
                            onToggleCheck={onToggleCheck}
                            onEditSite={onEditSite}
                            onDeleteSite={onDeleteSite}
                            onAddToken={onAddToken}
                            onRemoveToken={onRemoveToken}
                            onOpenCamera={onOpenCamera}
                            onViewPhoto={onViewPhoto}
                            onUpdateStatusColor={onUpdateStatusColor}
                          />
                        ))}
                      </>
                    )}
                  </>
                );
              })()
            ) : (
              visibleSites.map((site) => (
                <SiteItemCard
                  key={site.id}
                  site={site}
                  isAdmin={isAdmin}
                  isSwacam={isSwacam}
                  isStandbyTeam={isStandbyTeam}
                  showCamera={category.allowCamera}
                  onToggleCheck={onToggleCheck}
                  onEditSite={onEditSite}
                  onDeleteSite={onDeleteSite}
                  onAddToken={onAddToken}
                  onRemoveToken={onRemoveToken}
                  onOpenCamera={onOpenCamera}
                  onViewPhoto={onViewPhoto}
                  onUpdateStatusColor={onUpdateStatusColor}
                />
              ))
            )}

            {/* Progressive Loading Controls */}
            {hasMore && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 pb-2">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  <span>Muat 35 Site Lagi (Tampil {visibleSites.length} dari {filteredSites.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleShowAll}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 py-2 px-3 transition cursor-pointer"
                >
                  Tampilkan Semua ({filteredSites.length} site)
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 px-4 rounded-3xl bg-white border border-dashed border-slate-200 text-slate-500 text-sm">
            Tidak ada site yang cocok dengan pencarian / filter.
          </div>
        )}
      </div>
    </div>
  );
});
