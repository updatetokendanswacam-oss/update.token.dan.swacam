import React, { useState, useEffect, useRef } from 'react';
import { X, PlusCircle, Building2, Hash, Search, Database, Check, Sparkles } from 'lucide-react';
import { SiteItem } from '../types';
import {
  getMasterSiteDatabase,
  searchMasterSites,
  extractPureSiteName,
  DatabaseSite,
} from '../utils/siteDatabaseService';

const DEPOTEL_METER_MAP: Record<string, string> = {
  'COC143': '541300722052',
  'EPE078': '547104799792',
  'EPE100': '544104486916',
  'EPE105': '544104493058',
  'EPE107': '547104958661',
  'EPE119': '544205145232',
  'EPE121': '544104549801',
  'EPE122': '541301866778',
  'EPE130': '547104987172',
  'EPE149': '544205151888',
  'EPE158': '544205151195',
  'EPE162': '547104989288',
  'EPE153': '544205132920',
  'JKT640': '544204835266',
  'EPE066': '543602512320',
  'EPE101': '547402040765',
  'EPE104': '547402097726',
  'EPE108': '543105914221',
  'EPE111': '514485849567',
  'EPE118': '547402151453',
  'EPE123': '547202531409',
  'EPE124': '547202543826',
  'EPE125': '547402131207',
  'EPE127': '547402134366',
  'EPE132': '547402145270',
  'EPE133': '547402159954',
  'EPE134': '547402150841',
  'EPE135': '547202522340',
  'EPE141': '547402176096',
  'EPE156': '547402134118',
  'JSX938': '547401249697'
};

interface AddSiteModalProps {
  onClose: () => void;
  onAddSite: (newSite: Omit<SiteItem, 'id'>, targetSection?: 'TO JAKARTA TIMUR 1' | 'TO JAKARTA TIMUR 2') => void;
  isTwoSection?: boolean;
}

const INITIAL_VISIBLE_SUGGESTIONS = 80;
const LOAD_MORE_STEP = 80;

export const AddSiteModal: React.FC<AddSiteModalProps> = ({
  onClose,
  onAddSite,
  isTwoSection = false,
}) => {
  const [meterId, setMeterId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [siteName, setSiteName] = useState('');
  const [targetSection, setTargetSection] = useState<'TO JAKARTA TIMUR 1' | 'TO JAKARTA TIMUR 2'>('TO JAKARTA TIMUR 1');
  const [errorMessage, setErrorMessage] = useState('');

  const [masterDatabase, setMasterDatabase] = useState<DatabaseSite[]>([]);
  const [isLoadingDatabase, setIsLoadingDatabase] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<DatabaseSite[]>([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_SUGGESTIONS);

  const suggestionsRef = useRef<HTMLDivElement | null>(null);

  // Load master site database from Google Sheet
  useEffect(() => {
    let isMounted = true;
    getMasterSiteDatabase()
      .then((data) => {
        if (isMounted) {
          setMasterDatabase(data);
          setIsLoadingDatabase(false);
        }
      })
      .catch((err) => {
        console.warn('Error loading master site DB:', err);
        if (isMounted) setIsLoadingDatabase(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // If master database finishes loading after user already started typing Site ID, sync suggestions & exact match
  useEffect(() => {
    if (masterDatabase.length === 0 || !siteId.trim()) return;
    const normalizedVal = siteId.trim().toUpperCase();
    if (DEPOTEL_METER_MAP[normalizedVal]) {
      setMeterId(DEPOTEL_METER_MAP[normalizedVal]);
    }
    const exactMatch = masterDatabase.find(
      (item) => item.siteId.toUpperCase() === normalizedVal
    );
    if (exactMatch && !siteName.trim()) {
      setSiteName(extractPureSiteName(exactMatch.siteId, exactMatch.siteName));
    }
  }, [masterDatabase]);

  // Update suggestions whenever Site ID is typed; show all matching sites and auto-fill pure Site Name on exact Site ID match
  const handleSiteIdChange = (val: string) => {
    setSiteId(val);
    setVisibleCount(INITIAL_VISIBLE_SUGGESTIONS);

    const normalizedVal = val.trim().toUpperCase();
    if (DEPOTEL_METER_MAP[normalizedVal]) {
      setMeterId(DEPOTEL_METER_MAP[normalizedVal]);
    }

    if (masterDatabase.length > 0) {
      const results = searchMasterSites(masterDatabase, val);
      setSuggestions(results);
      setShowSuggestions(results.length > 0);

      if (normalizedVal) {
        const exactMatch = masterDatabase.find(
          (item) => item.siteId.toUpperCase() === normalizedVal
        );
        if (exactMatch) {
          setSiteName(extractPureSiteName(exactMatch.siteId, exactMatch.siteName));
        }
      }
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectSite = (item: DatabaseSite) => {
    const formattedId = item.siteId.trim().toUpperCase();
    const pureSiteName = extractPureSiteName(formattedId, item.siteName);

    setSiteId(formattedId);
    setSiteName(pureSiteName);
    if (DEPOTEL_METER_MAP[formattedId]) {
      setMeterId(DEPOTEL_METER_MAP[formattedId]);
    }
    setShowSuggestions(false);
  };

  const handleSuggestionsScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      if (visibleCount < suggestions.length) {
        setVisibleCount((prev) => Math.min(prev + LOAD_MORE_STEP, suggestions.length));
      }
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName.trim() && !siteId.trim()) {
      setErrorMessage('Nama Site atau Site ID wajib diisi');
      return;
    }

    const trimmedId = siteId.trim().toUpperCase();
    const trimmedName = siteName.trim();
    const extractedCode = trimmedName.match(/^([A-Z0-9_-]{3,12})/i)?.[1]?.toUpperCase();
    const cleanSiteId = trimmedId || extractedCode || 'SITE';
    const cleanSiteName = trimmedName
      ? extractPureSiteName(cleanSiteId, trimmedName)
      : cleanSiteId;

    onAddSite({
      meterId: meterId.trim(),
      siteId: cleanSiteId,
      siteName: cleanSiteName,
      checked: false,
      tokens: [],
      photos: [],
    }, isTwoSection ? targetSection : undefined);
    onClose();
  };

  const visibleSuggestions = suggestions.slice(0, visibleCount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 text-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1e2238]">Tambah Site Baru</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Database className="w-3 h-3 text-emerald-600" />
                <p className="text-[11px] font-semibold text-emerald-700">
                  {isLoadingDatabase
                    ? 'Memuat Master DB Site...'
                    : `Terhubung Master DB (${masterDatabase.length.toLocaleString('id-ID')} Site)`}
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-blue-600" />
                <span>No. ID Pelanggan / Meter</span>
              </span>
              <span className="text-[11px] font-semibold text-slate-400 font-sans uppercase">
                (Opsional - Boleh Kosong)
              </span>
            </label>
            <input
              type="text"
              value={meterId}
              onChange={(e) => setMeterId(e.target.value)}
              placeholder="Contoh: 547402150841 atau biarkan kosong"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600 transition placeholder:font-sans placeholder:text-slate-400"
            />
          </div>

          {/* Input SITE ID dengan Autocomplete dari Master Database */}
          <div className="relative" ref={suggestionsRef}>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Site ID</span>
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 font-sans flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>Ketik untuk cari master DB</span>
              </span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={siteId}
                onChange={(e) => handleSiteIdChange(e.target.value)}
                onFocus={() => {
                  if (masterDatabase.length > 0) {
                    const results = searchMasterSites(masterDatabase, siteId);
                    setSuggestions(results);
                    setVisibleCount(INITIAL_VISIBLE_SUGGESTIONS);
                    setShowSuggestions(results.length > 0);
                  }
                }}
                placeholder="Ketik Site ID (contoh: BKS598, JKT781, EPE...)"
                className="w-full px-3.5 py-2.5 pl-9 rounded-xl border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-blue-600 transition placeholder:font-sans placeholder:text-slate-400"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Suggestions Dropdown Box */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                onScroll={handleSuggestionsScroll}
                className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl border border-blue-200 shadow-2xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-100 animate-in fade-in"
              >
                <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between sticky top-0 border-b border-slate-100 z-10">
                  <span>Hasil Master Database ({suggestions.length.toLocaleString('id-ID')} site):</span>
                  <span className="text-emerald-700">Master DB Site</span>
                </div>

                {visibleSuggestions.map((item, idx) => (
                  <div
                    key={`${item.siteId}-${idx}`}
                    onClick={() => handleSelectSite(item)}
                    className="p-2.5 hover:bg-blue-50/80 transition cursor-pointer flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono font-bold text-xs shrink-0">
                          {item.siteId}
                        </span>
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {item.siteName}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {item.subdistrict ? `${item.subdistrict}, ` : ''}
                        {item.village ? item.village : ''}
                        {item.siteOwner ? ` • ${item.siteOwner}` : ''}
                      </p>
                    </div>
                    <Check className="w-4 h-4 text-blue-600 shrink-0 opacity-0 group-hover:opacity-100" />
                  </div>
                ))}

                {visibleCount < suggestions.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => Math.min(prev + LOAD_MORE_STEP, suggestions.length))}
                    className="w-full py-2 text-center text-xs font-bold text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                  >
                    Tampilkan lebih banyak ({visibleCount.toLocaleString('id-ID')} / {suggestions.length.toLocaleString('id-ID')} site)
                  </button>
                )}
              </div>
            )}
          </div>

          {isTwoSection && (
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Pilih Bagian TO (Section)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTargetSection('TO JAKARTA TIMUR 1')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    targetSection === 'TO JAKARTA TIMUR 1'
                      ? 'bg-[#1e2238] text-white border-[#1e2238] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  TO JAKARTA TIMUR 1
                </button>
                <button
                  type="button"
                  onClick={() => setTargetSection('TO JAKARTA TIMUR 2')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    targetSection === 'TO JAKARTA TIMUR 2'
                      ? 'bg-[#1e2238] text-white border-[#1e2238] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  TO JAKARTA TIMUR 2
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Nama Site / Keterangan Lengkap
            </label>
            <textarea
              rows={3}
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="Contoh: JATIBENING atau TanahKoja1TBG-MACRO"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-600 transition"
              required
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1e2238] hover:bg-[#2b304f] text-white text-xs font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tambahkan Site</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


