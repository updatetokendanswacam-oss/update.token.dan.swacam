import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Share2, MessageSquare, Calendar, RefreshCw } from 'lucide-react';
import { UpdateCategory } from '../types';
import { getRealTimeWIBDateString } from './AddCategoryModal';

interface WhatsAppModalProps {
  category: UpdateCategory;
  onClose: () => void;
  initialFilter?: 'all' | 'unchecked' | 'checked';
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  category,
  onClose,
  initialFilter = 'all',
}) => {
  const isNeteco = category.type === 'neteco_unmon' || category.title.toLowerCase().includes('neteco');
  const [copied, setCopied] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unchecked' | 'checked'>(initialFilter);
  const [userHasCustomPeriod, setUserHasCustomPeriod] = useState(false);

  const [periodInput, setPeriodInput] = useState<string>(() => {
    if (isNeteco) {
      return getRealTimeWIBDateString();
    }
    return category.period && category.period.trim() !== ''
      ? category.period.trim()
      : getRealTimeWIBDateString();
  });

  // Ticking WIB calendar day for NETECO UNMON category: automatically tracks real-time WIB date when day changes (without jam/time)
  useEffect(() => {
    if (!isNeteco || userHasCustomPeriod) return;
    const timer = setInterval(() => {
      setPeriodInput(getRealTimeWIBDateString());
    }, 1000);
    return () => clearInterval(timer);
  }, [isNeteco, userHasCustomPeriod]);

  const totalSites = category.sites.length;
  const checkedSites = category.sites.filter((s) => s.checked).length;
  const uncheckedSites = totalSites - checkedSites;
  const percentage =
    totalSites > 0
      ? ((checkedSites / totalSites) * 100).toFixed(2).replace('.', ',')
      : '0,00';

  const buildWhatsAppText = () => {
    const isStandby = category.type === 'standby_team' || category.title.toLowerCase().includes('standby') || category.title.toLowerCase().includes('jadwal');
    const isTwoSectionToken =
      category.id === 'cat-token-btsh' ||
      category.id === 'cat-token-depotel' ||
      category.id === 'cat-token-manual' ||
      category.id === 'cat-swacam-depotel' ||
      category.id === 'cat-neteco-naru' ||
      category.id === 'cat-neteco-unmon' ||
      category.title.toLowerCase().includes('btsh') ||
      category.title.toLowerCase().includes('swfm') ||
      category.title.toLowerCase().includes('manual') ||
      category.title.toLowerCase().includes('swacam') ||
      category.title.toLowerCase().includes('naru') ||
      category.title.toLowerCase().includes('neteco') ||
      category.type === 'token' ||
      category.type === 'token_manual' ||
      category.type === 'swacam' ||
      category.type === 'neteco_unmon';

    const titleLine = category.title ? category.title.trim() : 'Update List – DEPOTEL';
    const periodLine = periodInput.trim() || getRealTimeWIBDateString();

    if (isTwoSectionToken) {
      const splitIdx = Math.ceil(category.sites.length / 2);
      const percentageVal = totalSites > 0 ? ((checkedSites / totalSites) * 100).toFixed(2).replace('.', ',') : '0,00';

      const titleStr = category.title.trim();
      const periodStr = category.period ? category.period.trim() : 'Bulan Desember 2026';

      let text = `${titleStr}\n${periodStr}\nJumlah Tiket Site : ${totalSites} Site\n✅ Sudah Tercentang : ${checkedSites} Site\n❌ Belum Tercentang : ${uncheckedSites} Site\n📊 Submitted : ${percentageVal}%\n=================================\n\nTO JAKARTA TIMUR 1\n\n`;

      const allSites = category.sites;
      const list1 = allSites.filter((site) => {
        if (filterMode === 'unchecked' && site.checked) return false;
        if (filterMode === 'checked' && !site.checked) return false;
        if (site.section) return site.section === 'TO JAKARTA TIMUR 1';
        return allSites.indexOf(site) < splitIdx;
      });

      const list2 = allSites.filter((site) => {
        if (filterMode === 'unchecked' && site.checked) return false;
        if (filterMode === 'checked' && !site.checked) return false;
        if (site.section) return site.section === 'TO JAKARTA TIMUR 2';
        return allSites.indexOf(site) >= splitIdx;
      });

      list1.forEach((site) => {
        const icon = site.checked ? '✅' : '❌';
        const cleanSiteName = site.siteName ? site.siteName.trim() : '';
        const cleanSiteId = site.siteId ? site.siteId.trim().toUpperCase() : '';
        let nameDisplay = '-';
        if (cleanSiteId && cleanSiteName) {
          if (cleanSiteName.toUpperCase().startsWith(cleanSiteId) || cleanSiteName.toUpperCase().includes(cleanSiteId)) {
            nameDisplay = cleanSiteName;
          } else {
            nameDisplay = `${cleanSiteId}_${cleanSiteName}`;
          }
        } else if (cleanSiteName) {
          nameDisplay = cleanSiteName;
        } else if (cleanSiteId) {
          nameDisplay = cleanSiteId;
        }

        const meterStr = site.meterId && site.meterId.trim() !== '' && site.meterId.trim() !== '-' ? site.meterId.trim() : '';
        if (meterStr) {
          text += `${icon}${meterStr} | ${nameDisplay}\n`;
        } else {
          text += `${icon}${nameDisplay}\n`;
        }

        if (site.tokens && site.tokens.length > 0) {
          const tokensFormatted = site.tokens
            .map((t) => t.trim().replace(/^#\s*/, ''))
            .filter((t) => t.length > 0)
            .join('\n');
          if (tokensFormatted) {
            text += `${tokensFormatted}\n`;
          }
        }
      });

      text += `\nTO JAKARTA TIMUR 2\n\n`;

      list2.forEach((site) => {
        const icon = site.checked ? '✅' : '❌';
        const cleanSiteName = site.siteName ? site.siteName.trim() : '';
        const cleanSiteId = site.siteId ? site.siteId.trim().toUpperCase() : '';
        let nameDisplay = '-';
        if (cleanSiteId && cleanSiteName) {
          if (cleanSiteName.toUpperCase().startsWith(cleanSiteId) || cleanSiteName.toUpperCase().includes(cleanSiteId)) {
            nameDisplay = cleanSiteName;
          } else {
            nameDisplay = `${cleanSiteId}_${cleanSiteName}`;
          }
        } else if (cleanSiteName) {
          nameDisplay = cleanSiteName;
        } else if (cleanSiteId) {
          nameDisplay = cleanSiteId;
        }

        const meterStr = site.meterId && site.meterId.trim() !== '' && site.meterId.trim() !== '-' ? site.meterId.trim() : '';
        if (meterStr) {
          text += `${icon}${meterStr} | ${nameDisplay}\n`;
        } else {
          text += `${icon}${nameDisplay}\n`;
        }

        if (site.tokens && site.tokens.length > 0) {
          const tokensFormatted = site.tokens
            .map((t) => t.trim().replace(/^#\s*/, ''))
            .filter((t) => t.length > 0)
            .join('\n');
          if (tokensFormatted) {
            text += `${tokensFormatted}\n`;
          }
        }
      });

      return text.trim();
    }

    if (isStandby) {
      // Group by siteId (e.g. JAKTIM 1, JAKTIM 2)
      const groups: { [key: string]: typeof category.sites } = {};
      const targetSites = category.sites.filter((site) => {
        if (filterMode === 'unchecked') return !site.checked;
        if (filterMode === 'checked') return site.checked;
        return true;
      });

      targetSites.forEach((site) => {
        const groupKey = site.siteId || 'JAKTIM 1';
        if (!groups[groupKey]) groups[groupKey] = [];
        groups[groupKey].push(site);
      });

      let text = `${titleLine}\n______________________\n\n*NOP SOUTHERN* \n\n`;

      Object.keys(groups).forEach((groupKey) => {
        text += `TO ${groupKey.toUpperCase()} :\n\n`;
        groups[groupKey].forEach((site, index) => {
          let colorIcon = '🟢';
          if (site.statusColor === 'off') {
            colorIcon = '🔴';
          } else if (site.statusColor === 'ijin_sakit') {
            colorIcon = '🟡';
          } else if (site.statusColor === 'standby') {
            colorIcon = '🟢';
          } else if (!site.checked) {
            colorIcon = '🔴';
          }

          const cleanName = site.siteName
            .replace(/^[🔴🟡🟢]\s*/, '')
            .replace(/☆.*$/, '')
            .trim();

          const phone = site.meterId || '';
          text += `${index + 1}. ${colorIcon}${cleanName}☆${phone}\n`;
          if (site.tokens && site.tokens.length > 0) {
            const tokensFormatted = site.tokens
              .map((t) => t.trim().replace(/^#\s*/, ''))
              .filter((t) => t.length > 0)
              .join('\n');
            if (tokensFormatted) {
              text += `${tokensFormatted}\n`;
            }
          }
        });
        text += '\n';
      });

      text += `_______________________\n\nKeterangan :\n🔴 : off\n🟡 : ijin/sakit\n🟢 : standby`;
      return text;
    }

    let header = '';
    if (isNeteco) {
      const percentageInt = totalSites > 0 ? Math.round((checkedSites / totalSites) * 100) : 0;
      header = `${titleLine}\n${periodLine}\nJumlah Site NETECO : ${totalSites}\n✅ Sudah Tercentang : ${checkedSites}\n❌ Belum Tercentang : ${uncheckedSites}\n📊 Submitted NETECO : ${percentageInt}%\n==============================\n`;
    } else {
      header = `${titleLine}\n${periodLine}\nJumlah Tiket Site : ${totalSites} Site\n✅ Sudah Tercentang : ${checkedSites} Site\n❌ Belum Tercentang : ${uncheckedSites} Site\n📊 Submitted : ${percentage}%\n=================================\n`;
    }

    if (filterMode === 'unchecked') {
      header += `❌ LIST DAFTAR BELUM TERCENTANG (${uncheckedSites}):\n`;
    } else if (filterMode === 'checked') {
      header += `✅ LIST DAFTAR SUDAH TERCENTANG (${checkedSites}):\n`;
    }

    const filteredSitesList = category.sites.filter((site) => {
      if (filterMode === 'unchecked') return !site.checked;
      if (filterMode === 'checked') return site.checked;
      return true;
    });

    const listLines = filteredSitesList.map((site) => {
      const icon = site.checked ? '✅' : '❌';
      const cleanSiteName = site.siteName ? site.siteName.trim() : '';
      const cleanSiteId = site.siteId ? site.siteId.trim().toUpperCase() : '';

      let nameDisplay = '-';
      if (cleanSiteId && cleanSiteName) {
        if (cleanSiteName.toUpperCase().includes(cleanSiteId)) {
          nameDisplay = cleanSiteName;
        } else {
          nameDisplay = `${cleanSiteId}_${cleanSiteName}`;
        }
      } else if (cleanSiteName) {
        nameDisplay = cleanSiteName;
      } else if (cleanSiteId) {
        nameDisplay = cleanSiteId;
      }

      if (isNeteco) {
        let line = `${icon}${nameDisplay}`;
        if (site.tokens && site.tokens.length > 0) {
          const tokensFormatted = site.tokens
            .map((t) => t.trim().replace(/^#\s*/, ''))
            .filter((t) => t.length > 0)
            .join('\n');
          if (tokensFormatted) {
            line += `\n${tokensFormatted}`;
          }
        }
        return line;
      }

      const meterStr = site.meterId && site.meterId.trim() !== '' && site.meterId.trim() !== '-' ? site.meterId.trim() : '';

      let line = '';
      if (meterStr) {
        line = `${icon} ${meterStr} | ${nameDisplay}`;
      } else {
        line = `${icon}${nameDisplay}`;
      }

      if (site.tokens && site.tokens.length > 0) {
        const tokensFormatted = site.tokens
          .map((t) => t.trim().replace(/^#\s*/, ''))
          .filter((t) => t.length > 0)
          .join('\n');
        if (tokensFormatted) {
          line += `\n${tokensFormatted}`;
        }
      }
      return line;
    });

    return `${header}\n${listLines.join('\n')}`;
  };

  const whatsappText = buildWhatsAppText();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleOpenWhatsApp = () => {
    const encoded = encodeURIComponent(whatsappText);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 text-slate-800 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1e2238]">Update List ke WhatsApp</h3>
              <p className="text-xs text-slate-500">Format resmi pesan update DEPOTEL secara real-time</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Opsi List WA: Semua / Belum Tercentang / Sudah Tercentang */}
        <div className="mt-3 flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`flex-1 min-w-[110px] py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer text-center ${
              filterMode === 'all'
                ? 'bg-[#1e2238] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua List ({totalSites})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('unchecked')}
            className={`flex-1 min-w-[140px] py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer text-center ${
              filterMode === 'unchecked'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-rose-50'
            }`}
          >
            ❌ Belum Tercentang ({uncheckedSites})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('checked')}
            className={`flex-1 min-w-[140px] py-1.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer text-center ${
              filterMode === 'checked'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-emerald-50'
            }`}
          >
            ✅ Sudah Tercentang ({checkedSites})
          </button>
        </div>

        {/* Date / Period Setting (Real-Time WIB & Manual) */}
        <div className="mt-2.5 p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-slate-700 shrink-0">Hari/Tanggal:</span>
            <input
              type="text"
              value={periodInput}
              onChange={(e) => {
                setUserHasCustomPeriod(true);
                setPeriodInput(e.target.value);
              }}
              placeholder="Contoh: Hari Selasa - 10 November 2026"
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setUserHasCustomPeriod(false);
              setPeriodInput(getRealTimeWIBDateString());
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer shrink-0"
            title="Suntikkan Tanggal WIB Real-Time Kalender"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Real-Time WIB</span>
          </button>
        </div>

        {/* Text Preview */}
        <div className="my-3 flex-1 overflow-y-auto">
          <pre className="p-4 rounded-2xl bg-slate-900 text-emerald-300 text-xs sm:text-sm font-mono whitespace-pre-wrap leading-relaxed select-all border border-slate-800">
            {whatsappText}
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500 font-medium">
            Total {totalSites} Site • {checkedSites} Selesai • {uncheckedSites} Belum
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Tersalin!' : 'Salin Teks'}</span>
            </button>

            <button
              onClick={handleOpenWhatsApp}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Buka WhatsApp & Kirim</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

