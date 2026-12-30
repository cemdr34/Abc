import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import type {
  ActionItemStatus,
  AppData,
  AttendanceStatus,
  Meeting,
  MeetingCadence,
} from '../types';
import {
  APPROVAL_STATUS_LABELS,
  ATTENDANCE_STATUS_COLORS,
  ATTENDANCE_STATUS_LABELS,
  MEETING_CADENCE_LABELS,
  ROLE_LABELS,
  UNIT_COLOR_THEMES,
  createId,
  formatDateTR,
  todayISO,
} from '../utils/formatters';
import { Modal } from './Modal';

interface MeetingsViewProps {
  data: AppData;
  selectedMeetingId: string | null;
  onSelectMeetingId: (id: string | null) => void;
  onSaveMeeting: (meeting: Meeting) => void;
  onDeleteMeeting: (meetingId: string) => void;
  draftUnitId: string | null;
  onConsumeDraftUnitId: () => void;
}

export function MeetingsView({
  data,
  selectedMeetingId,
  onSelectMeetingId,
  onSaveMeeting,
  onDeleteMeeting,
  draftUnitId,
  onConsumeDraftUnitId,
}: MeetingsViewProps) {
  const [filter, setFilter] = useState<'all' | MeetingCadence>('all');
  const [tab, setTab] = useState<'rapor' | 'katilim' | 'karar'>('rapor');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [cadence, setCadence] = useState<MeetingCadence>('haftalik');
  const [unitId, setUnitId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('10:00');
  const [location, setLocation] = useState('Toplantı Salonu');
  const [agenda, setAgenda] = useState('');
  const [outcomeSummary, setOutcomeSummary] = useState('');

  const [actionTitle, setActionTitle] = useState('');
  const [actionOwnerId, setActionOwnerId] = useState(data.people[0]?.id || '');
  const [actionDue, setActionDue] = useState(todayISO());

  const personById = useMemo(
    () => new Map(data.people.map((p) => [p.id, p])),
    [data.people]
  );
  const unitById = useMemo(
    () => new Map(data.units.map((u) => [u.id, u])),
    [data.units]
  );

  const openNew = (presetCadence: MeetingCadence, presetUnitId = '') => {
    const unit = presetUnitId ? unitById.get(presetUnitId) : data.units[0];
    setEditing(null);
    setCadence(presetCadence);
    setUnitId(presetCadence === 'aylik' ? '' : unit?.id || '');
    setCode(
      presetCadence === 'aylik'
        ? `A-2027-${String(data.meetings.length + 1).padStart(2, '0')}`
        : `${unit?.code || 'B'}-H${String(data.meetings.length + 1).padStart(2, '0')}`
    );
    setTitle(
      presetCadence === 'aylik'
        ? 'A Birimi Aylık Koordinasyon Toplantısı'
        : `${unit?.code || 'B'} Haftalık Birim Toplantısı`
    );
    setDate(todayISO());
    setStartTime('10:00');
    setLocation(presetCadence === 'aylik' ? 'A Birimi Salonu' : `${unit?.code || 'Birim'} Odası`);
    setAgenda('');
    setOutcomeSummary('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (draftUnitId) {
      openNew('haftalik', draftUnitId);
      onConsumeDraftUnitId();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftUnitId]);

  const list = data.meetings
    .filter((m) => filter === 'all' || m.cadence === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const active =
    (selectedMeetingId && data.meetings.find((m) => m.id === selectedMeetingId)) ||
    list[0] ||
    null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const chairId =
      cadence === 'aylik'
        ? data.people.find((p) => p.role === 'a1_genel_koordinator')?.id || data.people[0]?.id || ''
        : data.people.find((p) => p.unitId === unitId)?.id || data.people[0]?.id || '';
    const recorderId =
      data.people.find((p) => p.role === 'a3_islem_personeli')?.id || chairId;
    const defaultAttendance =
      cadence === 'haftalik' && unitId
        ? data.people
            .filter((p) => p.unitId === unitId)
            .map((p) => ({ personId: p.id, status: 'katildi' as AttendanceStatus }))
        : data.people.map((p) => ({
            personId: p.id,
            status: 'katildi' as AttendanceStatus,
          }));

    const payload: Meeting = {
      id: editing?.id || createId('mtg'),
      code: code.trim().toLocaleUpperCase('tr-TR') || 'TPL',
      title: title.trim(),
      cadence,
      unitId: cadence === 'aylik' ? null : unitId || null,
      date,
      startTime,
      location: location.trim(),
      chairId: editing?.chairId || chairId,
      recorderId: editing?.recorderId || recorderId,
      approvalStatus: editing?.approvalStatus || 'taslak',
      agenda: agenda.trim(),
      outcomeSummary: outcomeSummary.trim(),
      attendance: editing?.attendance || defaultAttendance,
      actionItems: editing?.actionItems || [],
    };
    onSaveMeeting(payload);
    onSelectMeetingId(payload.id);
    setModalOpen(false);
  };

  const setAttendance = (meeting: Meeting, personId: string, status: AttendanceStatus) => {
    const exists = meeting.attendance.some((a) => a.personId === personId);
    onSaveMeeting({
      ...meeting,
      attendance: exists
        ? meeting.attendance.map((a) => (a.personId === personId ? { ...a, status } : a))
        : [...meeting.attendance, { personId, status }],
    });
  };

  const addAction = (e: React.FormEvent, meeting: Meeting) => {
    e.preventDefault();
    if (!actionTitle.trim()) return;
    onSaveMeeting({
      ...meeting,
      actionItems: [
        ...meeting.actionItems,
        {
          id: createId('act'),
          title: actionTitle.trim(),
          ownerId: actionOwnerId,
          dueDate: actionDue,
          status: 'acik',
        },
      ],
    });
    setActionTitle('');
  };

  const toggleAction = (meeting: Meeting, id: string, status: ActionItemStatus) => {
    onSaveMeeting({
      ...meeting,
      actionItems: meeting.actionItems.map((a) => (a.id === id ? { ...a, status } : a)),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-indigo-100 pb-5 sm:flex-row sm:items-end sm:justify-between no-print">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Toplantılar ve Tutanaklar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            B birimleri haftada en az 1 kez, A Birimi ise ayda yaklaşık 1 kez koordinasyon toplantısı yapar.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openNew('aylik')}
            className="h-9 rounded-md border border-indigo-200 bg-indigo-50 px-3 text-xs font-medium text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
          >
            + Aylık (A)
          </button>
          <button
            type="button"
            onClick={() => openNew('haftalik')}
            className="inline-flex h-9 items-center gap-1 rounded-md bg-indigo-700 px-3.5 text-xs font-medium text-white hover:bg-indigo-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Haftalık (B)
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 w-fit no-print">
        {(['all', 'aylik', 'haftalik'] as const).map((cd) => (
          <button
            key={cd}
            type="button"
            onClick={() => setFilter(cd)}
            className={`rounded px-3 py-1 text-xs font-medium ${
              filter === cd ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {cd === 'all' ? 'Tümü' : MEETING_CADENCE_LABELS[cd]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-4 no-print">
          <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
            {list.map((m) => {
              const selected = active?.id === m.id;
              const u = m.unitId ? unitById.get(m.unitId) : undefined;
              const theme = u ? UNIT_COLOR_THEMES[u.colorKey] : UNIT_COLOR_THEMES.indigo;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMeetingId(m.id)}
                  className={`block w-full px-4 py-3.5 text-left ${
                    selected ? 'bg-indigo-50/75' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono font-semibold ${theme.text}`}>
                      {m.code}
                    </span>
                    <span
                      className={
                        m.approvalStatus === 'onaylandi'
                          ? 'text-emerald-700 font-medium'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {APPROVAL_STATUS_LABELS[m.approvalStatus]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {m.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {formatDateTR(m.date)} · {m.cadence === 'aylik' ? 'Aylık (A)' : 'Haftalık (B)'}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-8">
          {!active ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              Toplantı seçin.
            </div>
          ) : (() => {
            const u = active.unitId ? unitById.get(active.unitId) : undefined;
            const topBorder = u
              ? UNIT_COLOR_THEMES[u.colorKey].topBorder
              : 'border-t-indigo-700';
            const present = active.attendance.filter(
              (a) => a.status === 'katildi' || a.status === 'cevrimici'
            ).length;

            return (
              <div
                className={`rounded-lg border border-slate-200 border-t-4 ${topBorder} bg-white print-area`}
              >
                <div className="border-b border-slate-200 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-indigo-700">
                          {active.code}
                        </span>{' '}
                        · {MEETING_CADENCE_LABELS[active.cadence]} ·{' '}
                        {formatDateTR(active.date)} · {active.startTime}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                        {active.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 no-print">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveMeeting({
                            ...active,
                            approvalStatus:
                              active.approvalStatus === 'onaylandi' ? 'taslak' : 'onaylandi',
                          })
                        }
                        className={`inline-flex h-8 items-center gap-1 rounded border px-2.5 text-xs font-medium ${
                          active.approvalStatus === 'onaylandi'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {active.approvalStatus === 'onaylandi' ? 'Onaylandı' : 'Onayla'}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex h-8 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Yazdır
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(active);
                          setCode(active.code);
                          setTitle(active.title);
                          setCadence(active.cadence);
                          setUnitId(active.unitId || '');
                          setDate(active.date);
                          setStartTime(active.startTime);
                          setLocation(active.location);
                          setAgenda(active.agenda);
                          setOutcomeSummary(active.outcomeSummary);
                          setModalOpen(true);
                        }}
                        aria-label="Düzenle"
                        className="flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white text-slate-600"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex border-b border-slate-200 px-5 no-print">
                  {(
                    [
                      { id: 'rapor', label: 'Sonuç Raporu' },
                      { id: 'katilim', label: `Katılım (${present}/${active.attendance.length})` },
                      { id: 'karar', label: `Kararlar (${active.actionItems.length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`border-b-2 px-3.5 py-2.5 text-xs font-medium ${
                        tab === t.id
                          ? 'border-indigo-700 text-indigo-700'
                          : 'border-transparent text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-5 space-y-5">
                  <div className={tab === 'rapor' ? 'space-y-4' : 'hidden print:block space-y-4'}>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-700">Gündem</h3>
                      <p className="mt-1.5 whitespace-pre-line rounded-md bg-slate-50 p-3.5 text-sm text-slate-700">
                        {active.agenda || '—'}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-700">Sonuç Raporu</h3>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {active.outcomeSummary || '—'}
                      </p>
                    </div>
                  </div>

                  <div className={tab === 'katilim' ? 'block' : 'hidden print:block'}>
                    <div className="overflow-x-auto rounded-md border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                            <th className="px-3.5 py-2">Kişi</th>
                            <th className="px-3.5 py-2">Görev</th>
                            <th className="px-3.5 py-2">Durum</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.people.map((person) => {
                            const entry = active.attendance.find(
                              (a) => a.personId === person.id
                            );
                            const st = entry?.status || 'katilmadi';
                            return (
                              <tr key={person.id}>
                                <td className="px-3.5 py-2 font-medium text-slate-900">
                                  <span className="mr-1.5 font-mono text-[11px] text-indigo-700">
                                    {person.code}
                                  </span>
                                  {person.fullName}
                                </td>
                                <td className="px-3.5 py-2 text-slate-500">
                                  {ROLE_LABELS[person.role]}
                                </td>
                                <td className="px-3.5 py-2">
                                  <span className={`print-only font-medium ${ATTENDANCE_STATUS_COLORS[st]}`}>
                                    {ATTENDANCE_STATUS_LABELS[st]}
                                  </span>
                                  <div className="flex flex-wrap gap-1 no-print">
                                    {(['katildi', 'cevrimici', 'mazeretli', 'katilmadi'] as AttendanceStatus[]).map(
                                      (opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() => setAttendance(active, person.id, opt)}
                                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                                            st === opt
                                              ? opt === 'katildi'
                                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                                : opt === 'cevrimici'
                                                  ? 'border-indigo-700 bg-indigo-700 text-white'
                                                  : opt === 'mazeretli'
                                                    ? 'border-amber-500 bg-amber-500 text-white'
                                                    : 'border-rose-600 bg-rose-600 text-white'
                                              : 'border-slate-200 bg-white text-slate-600'
                                          }`}
                                        >
                                          {ATTENDANCE_STATUS_LABELS[opt]}
                                        </button>
                                      )
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className={tab === 'karar' ? 'space-y-3' : 'hidden print:block space-y-3'}>
                    <div className="divide-y divide-slate-100 rounded-md border border-slate-200">
                      {active.actionItems.length === 0 ? (
                        <p className="p-4 text-center text-xs text-slate-500">
                          Henüz karar eklenmedi.
                        </p>
                      ) : (
                        active.actionItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                toggleAction(
                                  active,
                                  item.id,
                                  item.status === 'tamamlandi' ? 'acik' : 'tamamlandi'
                                )
                              }
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  item.status === 'tamamlandi'
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {item.status === 'tamamlandi' && <Check className="h-3 w-3" />}
                              </span>
                              <span
                                className={
                                  item.status === 'tamamlandi'
                                    ? 'text-slate-400 line-through'
                                    : 'text-slate-900 font-medium'
                                }
                              >
                                {item.title}
                              </span>
                            </button>
                            <span className="text-slate-500 tabular-nums shrink-0">
                              {personById.get(item.ownerId)?.code} · {formatDateTR(item.dueDate)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={(e) => addAction(e, active)}
                      className="grid grid-cols-1 gap-2 sm:grid-cols-4 no-print"
                    >
                      <input
                        type="text"
                        value={actionTitle}
                        onChange={(e) => setActionTitle(e.target.value)}
                        placeholder="Yeni karar..."
                        className="h-9 rounded-md border border-slate-300 px-3 text-xs sm:col-span-2"
                      />
                      <select
                        value={actionOwnerId}
                        onChange={(e) => setActionOwnerId(e.target.value)}
                        className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs"
                      >
                        {data.people.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} · {p.fullName}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={actionDue}
                          onChange={(e) => setActionDue(e.target.value)}
                          className="h-9 min-w-0 flex-1 rounded-md border border-slate-300 px-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="h-9 rounded-md bg-indigo-700 px-3 text-xs font-medium text-white shrink-0"
                        >
                          Ekle
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="border-t border-slate-100 pt-3 no-print">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMeeting(active.id);
                        onSelectMeetingId(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Tutanağı sil
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      </div>

      {/* Create/Edit Meeting Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Tutanağı Düzenle' : 'Yeni Toplantı Tutanağı'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              form="mtg-form"
              className="h-9 rounded-md bg-indigo-700 px-4 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Kaydet
            </button>
          </>
        }
      >
        <form id="mtg-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Kod</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700">Başlık *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Periyot</label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as MeetingCadence)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="haftalik">Haftalık (B Birimi)</option>
                <option value="aylik">Aylık (A Birimi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Birim</label>
              <select
                value={unitId}
                disabled={cadence === 'aylik'}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm disabled:bg-slate-100"
              >
                <option value="">A Birimi (Tümü)</option>
                {data.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 rounded-md border border-slate-300 px-2 text-xs"
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-9 rounded-md border border-slate-300 px-2 text-xs"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Yer"
              className="h-9 rounded-md border border-slate-300 px-2.5 text-xs"
            />
          </div>
          <textarea
            rows={2}
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="Gündem..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={outcomeSummary}
            onChange={(e) => setOutcomeSummary(e.target.value)}
            placeholder="Sonuç raporu..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </form>
      </Modal>
    </div>
  );
}
