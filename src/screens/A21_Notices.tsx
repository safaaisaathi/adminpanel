import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Send,
  Camera,
  CheckCircle2,
  Users,
  MapPin,
  Clock,
  Check
} from 'lucide-react';
import { NoticeTargetType } from '../types';

export const A21_Notices: React.FC = () => {
  const { notices, sendNotice, wards, cleanlinessDrives, addCleanlinessDrive } = useApp();

  const [activeTab, setActiveTab] = useState<'notices' | 'drives'>('notices');
  const [targetType, setTargetType] = useState<NoticeTargetType>('all');
  const [selectedWards, setSelectedWards] = useState<string[]>(['B25', 'B26']);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState(
    'Beat B23 (Dediyasan GIDC, Ward 10) added to RT-MHS-03 morning ring. Please start at Modhera Char Rasta (B20) at 07:30 AM.'
  );
  const [when, setWhen] = useState('Send now');
  const [language, setLanguage] = useState('Gujarati and English');
  const [photoUrl, setPhotoUrl] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Cleanliness Drive form state
  const [driveTitle, setDriveTitle] = useState('');
  const [driveVenue, setDriveVenue] = useState('');
  const [driveDate, setDriveDate] = useState('Next Sunday • 07:30 AM');
  const [driveDesc, setDriveDesc] = useState('');

  const handleSendNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    sendNotice({
      title: title || 'District Announcement',
      targetType,
      wardIds: targetType === 'ward' ? selectedWards : [],
      message: message.trim(),
      createdBy: 'R. Shah',
      when,
      language,
      photoUrl
    });

    setTitle('');
    setMessage('');
    setToastMessage('Notice dispatched to targeted devices');
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div className="space-y-6 pb-16 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-[#111A14] text-white px-5 py-3 shadow-2xl flex items-center gap-2 text-xs font-bold animate-slide-up">
          <Check size={16} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tab Switcher: Broadcast Notices | Cleanliness Drives */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('notices')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
            activeTab === 'notices'
              ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
              : 'bg-white dark:bg-[#16221B] text-[#566259] border border-[#E5EAE3] dark:border-[#2A3B31]'
          }`}
        >
          Broadcast Notices ({notices.length})
        </button>
        <button
          onClick={() => setActiveTab('drives')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
            activeTab === 'drives'
              ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
              : 'bg-white dark:bg-[#16221B] text-[#566259] border border-[#E5EAE3] dark:border-[#2A3B31]'
          }`}
        >
          Cleanliness Drives ({cleanlinessDrives.length})
        </button>
      </div>

      {activeTab === 'drives' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-4">
              Schedule Mehsana Cleanliness Drive
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!driveTitle.trim()) return;
                addCleanlinessDrive({
                  badgeEn: 'Civic Drive',
                  badgeGu: 'સ્વચ્છતા અભિયાન',
                  titleEn: driveTitle.trim(),
                  titleGu: driveTitle.trim(),
                  descEn: driveDesc.trim() || 'Community shramdaan & zero-waste awareness.',
                  descGu: driveDesc.trim() || 'સામુદાયિક શ્રમદાન અને સ્વચ્છતા જાગૃતિ.',
                  dateLabel: driveDate,
                  wardIds: ['B1', 'B2'],
                  venue: driveVenue.trim() || 'Toranwali Chowk, Mehsana',
                  pledgeCount: 1,
                });
                setDriveTitle('');
                setDriveVenue('');
                setDriveDesc('');
                setToastMessage('Cleanliness drive published to Citizen App');
                setTimeout(() => setToastMessage(null), 3500);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                placeholder="Drive title (e.g., Modhera Road Zero-Plastic Shramdaan)"
                value={driveTitle}
                onChange={(e) => setDriveTitle(e.target.value)}
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs font-medium outline-none"
              />
              <input
                type="text"
                placeholder="Venue (e.g., Toranwali Chowk)"
                value={driveVenue}
                onChange={(e) => setDriveVenue(e.target.value)}
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs font-medium outline-none"
              />
              <input
                type="text"
                placeholder="Date & Time"
                value={driveDate}
                onChange={(e) => setDriveDate(e.target.value)}
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs font-medium outline-none"
              />
              <textarea
                rows={3}
                placeholder="Drive description..."
                value={driveDesc}
                onChange={(e) => setDriveDesc(e.target.value)}
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] p-3 text-xs font-medium outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-[#1B7A3F] text-white px-5 py-2.5 text-xs font-bold shadow hover:opacity-95"
              >
                Publish Cleanliness Drive
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {cleanlinessDrives.map((drv) => (
              <div
                key={drv.id}
                className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#EAF4EA] text-[#1B7A3F] px-3 py-1 text-[11px] font-extrabold">
                    {drv.badgeEn}
                  </span>
                  <span className="text-xs font-bold text-[#566259]">{drv.dateLabel}</span>
                </div>
                <h4 className="mt-2.5 text-base font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                  {drv.titleEn}
                </h4>
                <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-1">{drv.descEn}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between text-xs font-bold pt-3 border-t border-[#E5EAE3] dark:border-[#2A3B31]">
                  <span>Venue: {drv.venue} · Wards: {drv.wardIds.join(', ')}</span>
                  <span className="text-[#1B7A3F]">{drv.pledgeCount} Citizen Pledges</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
      /* Main Grid: Left New Notice Form, Right Sent Notices List (Canvas A21) */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
        {/* Left Column: New Notice Form (Canvas A21) */}
        <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
          <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-4">
            New notice
          </h3>

          <form onSubmit={handleSendNotice} className="space-y-4">
            {/* Send To Target Chips */}
            <div>
              <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-2">
                Send to
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTargetType('all')}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    targetType === 'all'
                      ? 'bg-[#EAF2E8] text-[#1B7A3F] border border-[#1B7A3F]'
                      : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259] border border-[#E5EAE3] dark:border-[#2A3B31]'
                  }`}
                >
                  {targetType === 'all' && '✓ '}All drivers
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('ward')}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    targetType === 'ward'
                      ? 'bg-[#EAF2E8] text-[#1B7A3F] border border-[#1B7A3F]'
                      : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259] border border-[#E5EAE3] dark:border-[#2A3B31]'
                  }`}
                >
                  {targetType === 'ward' && '✓ '}Beat drivers
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('citizens')}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    targetType === 'citizens'
                      ? 'bg-[#EAF2E8] text-[#1B7A3F] border border-[#1B7A3F]'
                      : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259] border border-[#E5EAE3] dark:border-[#2A3B31]'
                  }`}
                >
                  {targetType === 'citizens' && '✓ '}Citizens of a ward
                </button>
              </div>
            </div>

            {/* Wards Selector */}
            <div>
              <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                Beats
              </label>
              <input
                type="text"
                value="Beat 5, Beat 6"
                readOnly
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none"
              />
            </div>

            {/* Message Box */}
            <div>
              <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type notice message..."
                className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] p-4 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none focus:border-[#1B7A3F]"
              />
            </div>

            {/* When & Language */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                  When
                </label>
                <input
                  type="text"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                  Language
                </label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none"
                />
              </div>
            </div>

            {/* Attach Photo Tile */}
            <div
              onClick={() => {
                const url = prompt('Enter photo URL to attach:', 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400');
                if (url) setPhotoUrl(url);
              }}
              className="border-2 border-dashed border-[#DCE5D9] dark:border-[#2A3B31] rounded-2xl p-4 text-center cursor-pointer hover:bg-[#F8FAF7] dark:hover:bg-[#111A14] transition-colors"
            >
              <Camera size={18} className="text-[#1B7A3F] mx-auto mb-1" />
              <span className="text-xs font-bold text-[#14201A] dark:text-[#EAF2E6]">
                {photoUrl ? 'Photo attached' : 'Attach a photo (optional)'}
              </span>
            </div>

            {/* Send Notice Button (Canvas A21) */}
            <div className="pt-2">
              <button
                type="submit"
                className="rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:hover:bg-white dark:text-[#0E1612] px-6 py-2.5 text-xs font-bold shadow flex items-center gap-2 active:scale-95"
              >
                <Send size={14} />
                <span>Send notice</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Sent Notices Cards (Canvas A21) */}
        <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
          <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-4">
            Sent
          </h3>

          <div className="space-y-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className="p-4 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] space-y-1.5"
              >
                <div className="font-bold text-xs text-[#14201A] dark:text-[#EAF2E6]">
                  {n.title || 'Notice Broadcast'}
                </div>
                <p className="text-[11px] text-[#566259] dark:text-[#9DB0A2] leading-relaxed">
                  {n.message}
                </p>
                <div className="pt-1 flex items-center gap-1.5 text-[10px] font-bold text-[#1B7A3F] dark:text-[#6DB36F]">
                  <CheckCircle2 size={13} />
                  <span>Delivered to {n.deliveredCount || 5} of {n.totalTarget || 5}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
