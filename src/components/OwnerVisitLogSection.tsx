import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Clock,
  Globe,
  Laptop,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import {
  deleteSiteVisit,
  fetchRecentSiteVisits,
  formatVisitDateIST,
  formatVisitTimeIST,
  getISTDateKey,
  isVerifiedOwnerUser,
  SiteVisitRecord,
  VisitDeviceType,
} from '../services/visitTrackingService';

interface OwnerVisitLogSectionProps {
  user: User | null;
}

type VisitFilterMode = 'all' | 'visitors' | 'vercel';

function DeviceBadge({ type }: { type: VisitDeviceType }) {
  if (type === 'mobile') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-ui-hi text-[#57534E]">
        <Smartphone className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
        <span>मोबाइल</span>
      </span>
    );
  }
  if (type === 'tablet') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-ui-hi text-[#57534E]">
        <Tablet className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
        <span>टैबलेट</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-ui-hi text-[#57534E]">
      <Laptop className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
      <span>डेस्कटॉप</span>
    </span>
  );
}

export const OwnerVisitLogSection: React.FC<OwnerVisitLogSectionProps> = ({ user }) => {
  const isOwner = isVerifiedOwnerUser(user);
  const [visits, setVisits] = useState<SiteVisitRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [filterMode, setFilterMode] = useState<VisitFilterMode>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadVisits = useCallback(async () => {
    if (!isOwner) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await fetchRecentSiteVisits(150);
      setVisits(items);
    } catch {
      setErrorMsg('विज़िट लॉग लोड करने में समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    void loadVisits();
  }, [loadVisits]);

  const todayISTKey = getISTDateKey(Date.now());

  const stats = useMemo(() => {
    const visitorVisits = visits.filter((v) => v.visitorRole === 'visitor');
    const todayVisits = visits.filter((v) => getISTDateKey(v.visitedAtMs) === todayISTKey);
    const vercelVisits = visits.filter((v) =>
      v.host.toLowerCase().includes('vercel')
    );
    const latestVisit = visitorVisits[0] || visits[0] || null;
    return {
      total: visits.length,
      visitorsOnly: visitorVisits.length,
      today: todayVisits.length,
      vercel: vercelVisits.length,
      latestVisit,
    };
  }, [visits, todayISTKey]);

  const visibleVisits = useMemo(() => {
    if (filterMode === 'visitors') {
      return visits.filter((v) => v.visitorRole === 'visitor');
    }
    if (filterMode === 'vercel') {
      return visits.filter((v) => v.host.toLowerCase().includes('vercel'));
    }
    return visits;
  }, [visits, filterMode]);

  if (!isOwner) {
    return null;
  }

  const handleDelete = async (visitId: string) => {
    setDeletingId(visitId);
    setErrorMsg('');
    try {
      await deleteSiteVisit(visitId);
      setVisits((prev) => prev.filter((item) => item.id !== visitId));
    } catch {
      setErrorMsg('यह विज़िट प्रविष्टि हटाई नहीं जा सकी।');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-label="वेबसाइट विज़िट लॉग"
      className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDD3C2] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-ui-hi font-medium text-[#9A3412]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>केवल आपके लिए निजी लॉग</span>
          </div>
          <h2 className="font-display-hi text-2xl text-[#1C1917]">
            वेबसाइट विज़िट लॉग (समय व दिनांक)
          </h2>
          <p className="text-xs font-ui-hi text-[#78716C] leading-relaxed max-w-2xl">
            यह लॉग Vercel और प्रिव्यू दोनों लिंक खुलने पर समय (IST) व डिवाइस रिकॉर्ड करता है। आगंतुकों को साइट पर कोई ट्रैकर नहीं दिखता।
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadVisits()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-ui-hi font-medium bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] hover:border-[#9A3412] rounded-lg transition-colors disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#9A3412] ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{loading ? 'ताज़ा हो रहा है…' : 'लॉग ताज़ा करें'}</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl p-4">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">कुल विज़िट</p>
          <p className="font-display-hi text-2xl text-[#1C1917] tabular-nums">
            {stats.total}
          </p>
          <p className="text-[11px] font-ui-hi text-[#78716C] mt-0.5 tabular-nums">
            आगंतुक: {stats.visitorsOnly}
          </p>
        </div>

        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl p-4">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">आज (IST)</p>
          <p className="font-display-hi text-2xl text-[#1C1917] tabular-nums">
            {stats.today}
          </p>
        </div>

        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl p-4">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">Vercel लिंक पर</p>
          <p className="font-display-hi text-2xl text-[#9A3412] tabular-nums">
            {stats.vercel}
          </p>
        </div>

        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl p-4">
          <p className="text-xs font-ui-hi text-[#78716C] mb-1">आखिरी आगमन</p>
          {stats.latestVisit ? (
            <div>
              <p className="text-sm font-ui-hi font-medium text-[#1C1917] tabular-nums">
                {formatVisitTimeIST(stats.latestVisit.visitedAtMs)}
              </p>
              <p className="text-[11px] font-ui-hi text-[#78716C] mt-0.5 tabular-nums">
                {formatVisitDateIST(stats.latestVisit.visitedAtMs)}
              </p>
            </div>
          ) : (
            <p className="text-sm font-ui-hi text-[#78716C]">अभी कोई नहीं</p>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`px-3 py-1.5 text-xs font-ui-hi rounded-lg transition-colors ${
            filterMode === 'all'
              ? 'bg-[#1C1917] text-[#FBF7F0]'
              : 'bg-[#FBF7F0] text-[#57534E] border border-[#DDD3C2] hover:border-[#9A3412]'
          }`}
        >
          सभी ({visits.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('visitors')}
          className={`px-3 py-1.5 text-xs font-ui-hi rounded-lg transition-colors ${
            filterMode === 'visitors'
              ? 'bg-[#9A3412] text-[#FBF7F0]'
              : 'bg-[#FBF7F0] text-[#57534E] border border-[#DDD3C2] hover:border-[#9A3412]'
          }`}
        >
          केवल आगंतुक ({stats.visitorsOnly})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('vercel')}
          className={`px-3 py-1.5 text-xs font-ui-hi rounded-lg transition-colors ${
            filterMode === 'vercel'
              ? 'bg-[#9A3412] text-[#FBF7F0]'
              : 'bg-[#FBF7F0] text-[#57534E] border border-[#DDD3C2] hover:border-[#9A3412]'
          }`}
        >
          केवल Vercel ({stats.vercel})
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs font-ui-hi text-[#9A3412]">{errorMsg}</p>
      )}

      {/* Chronological Visits List */}
      {visibleVisits.length === 0 ? (
        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl py-10 px-4 text-center">
          <p className="text-sm font-ui-hi text-[#78716C]">
            {loading
              ? 'विज़िट रिकॉर्ड लोड हो रहे हैं…'
              : 'इस फ़िल्टर में अभी कोई वेबसाइट विज़िट दर्ज नहीं है।'}
          </p>
        </div>
      ) : (
        <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl divide-y divide-[#DDD3C2] max-h-[380px] overflow-y-auto">
          {visibleVisits.map((visit) => {
            const isVercel = visit.host.toLowerCase().includes('vercel');
            return (
              <div
                key={visit.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-ui-hi font-medium text-[#1C1917] tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                      <span>{formatVisitDateIST(visit.visitedAtMs)}</span>
                      <span className="text-[#78716C]">·</span>
                      <span>{formatVisitTimeIST(visit.visitedAtMs)}</span>
                    </span>

                    <span
                      className={`px-2 py-0.5 text-[11px] font-ui-hi font-medium rounded-md ${
                        visit.visitorRole === 'visitor'
                          ? 'bg-[#EFE6D6] text-[#9A3412] border border-[#DFC9AE]'
                          : 'bg-[#E7E5E4] text-[#57534E]'
                      }`}
                    >
                      {visit.visitorRole === 'visitor' ? 'आगंतुक' : 'आप स्वयं'}
                    </span>

                    {isVercel && (
                      <span className="px-2 py-0.5 text-[11px] font-ui-hi font-medium rounded-md bg-[#1C1917] text-[#FBF7F0]">
                        Vercel
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-ui-hi text-[#78716C]">
                    <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                      <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{visit.host}</span>
                    </span>
                    <DeviceBadge type={visit.deviceType} />
                    <span className="truncate max-w-[200px]" title={visit.entryPath}>
                      पृष्ठ: {visit.entryPath}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(visit.id)}
                  disabled={deletingId === visit.id}
                  title="यह विज़िट लॉग हटाएँ"
                  aria-label="यह विज़िट लॉग हटाएँ"
                  className="p-1.5 text-[#78716C] hover:text-[#9A3412] disabled:opacity-40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] font-ui-hi text-[#78716C] leading-relaxed">
        सुझाव: यदि आप सीधे अपने Vercel डोमेन पर Google से प्रवेश करके यह लॉग देखना चाहते हैं, तो Firebase Console → Authentication → Settings → Authorized domains में अपना Vercel डोमेन जोड़ लें (अन्यथा आप यहाँ से भी Vercel के सभी विज़िट लाइव देख सकते हैं)।
      </p>
    </section>
  );
};
