import React, { useState } from 'react';
import { Calendar, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AppData, OrgRole, Person, Unit, UnitColorKey } from '../types';
import {
  ROLE_LABELS,
  UNIT_COLOR_THEMES,
  createId,
  daysSinceISO,
  formatDateTR,
  isTopUnitRole,
} from '../utils/formatters';
import { Modal } from './Modal';

interface HierarchyViewProps {
  data: AppData;
  onSaveUnit: (unit: Unit) => void;
  onDeleteUnit: (unitId: string) => void;
  onSavePerson: (person: Person) => void;
  onDeletePerson: (personId: string) => void;
  onQuickWeeklyMeeting: (unitId: string) => void;
  onOpenUnitProjects: (unitId: string) => void;
}

const COLOR_OPTIONS: UnitColorKey[] = [
  'indigo',
  'teal',
  'amber',
  'violet',
  'rose',
  'sky',
];

export function HierarchyView({
  data,
  onSaveUnit,
  onDeleteUnit,
  onSavePerson,
  onDeletePerson,
  onQuickWeeklyMeeting,
  onOpenUnitProjects,
}: HierarchyViewProps) {
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);

  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<OrgRole>('b_alt_proje_sorumlusu');
  const [unitId, setUnitId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [unitName, setUnitName] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [subUnitName, setSubUnitName] = useState('');
  const [unitColorKey, setUnitColorKey] = useState<UnitColorKey>('indigo');
  const [weeklyMeetingDay, setWeeklyMeetingDay] = useState('Salı');
  const [unitNote, setUnitNote] = useState('');

  const topPeople = data.people
    .filter((p) => isTopUnitRole(p.role))
    .sort((a, b) => a.code.localeCompare(b.code));
  const a1 = data.people.find((p) => p.role === 'a1_genel_koordinator');

  const openNewPerson = (defaultRole: OrgRole, defaultUnitId = '') => {
    const unit = defaultUnitId ? data.units.find((u) => u.id === defaultUnitId) : undefined;
    const count = defaultUnitId
      ? data.people.filter((p) => p.unitId === defaultUnitId).length
      : topPeople.length;
    setEditingPerson(null);
    setCode(
      isTopUnitRole(defaultRole)
        ? `A${count + 1}`
        : `${unit?.code || 'B'}-${count + 1}`
    );
    setFullName('');
    setRole(defaultRole);
    setUnitId(isTopUnitRole(defaultRole) ? '' : defaultUnitId || data.units[0]?.id || '');
    setEmail('');
    setPhone('');
    setPersonModalOpen(true);
  };

  const openEditPerson = (person: Person) => {
    setEditingPerson(person);
    setCode(person.code);
    setFullName(person.fullName);
    setRole(person.role);
    setUnitId(person.unitId || '');
    setEmail(person.email);
    setPhone(person.phone);
    setPersonModalOpen(true);
  };

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const isTop = isTopUnitRole(role);
    onSavePerson({
      id: editingPerson?.id || createId('p'),
      code: code.trim().toLocaleUpperCase('tr-TR') || (isTop ? 'A' : 'B'),
      fullName: fullName.trim(),
      title: ROLE_LABELS[role],
      role,
      unitId: isTop ? null : unitId || null,
      reportsToId: role === 'a1_genel_koordinator' ? null : a1?.id || null,
      email: email.trim(),
      phone: phone.trim(),
    });
    setPersonModalOpen(false);
  };

  const openNewUnit = () => {
    const n = data.units.length + 1;
    setEditingUnit(null);
    setUnitName(`B${n} Birimi`);
    setUnitCode(`B${n}`);
    setSubUnitName(`B${n} Alt Proje Yönetim Birimi`);
    setUnitColorKey(COLOR_OPTIONS[data.units.length % COLOR_OPTIONS.length]);
    setWeeklyMeetingDay('Salı');
    setUnitNote('Bağımsız birim · Projelerini A Birimine sunar');
    setUnitModalOpen(true);
  };

  const openEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    setUnitName(unit.name);
    setUnitCode(unit.code);
    setSubUnitName(unit.subUnitName);
    setUnitColorKey(unit.colorKey);
    setWeeklyMeetingDay(unit.weeklyMeetingDay);
    setUnitNote(unit.note);
    setUnitModalOpen(true);
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    const cleanCode = unitCode.trim().toLocaleUpperCase('tr-TR') || 'B';
    onSaveUnit({
      id: editingUnit?.id || createId('unit-b'),
      name: unitName.trim(),
      code: cleanCode,
      subUnitName: subUnitName.trim() || `${cleanCode} Alt Proje Yönetim Birimi`,
      colorKey: unitColorKey,
      weeklyMeetingDay,
      note: unitNote.trim(),
      coordinatorId: editingUnit?.coordinatorId || null,
    });
    setUnitModalOpen(false);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 border-b border-indigo-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            A / B Organizasyon Şeması
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            B birimleri birbirinden bağımsız organizasyonlardır; yalnızca hiyerarşik olarak A Birimine bağlıdır ve projelerini A Birimine sunarlar.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewUnit}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-indigo-700 px-3.5 text-xs font-medium text-white hover:bg-indigo-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          B Birimi Ekle
        </button>
      </div>

      {/* A Birimi Top Box */}
      <div className="flex flex-col items-center">
        <section className="w-full max-w-4xl overflow-hidden rounded-lg border border-indigo-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#1E1B4B] via-indigo-800 to-blue-700 px-6 py-4 text-white">
            <div>
              <h2 className="font-display text-lg font-bold">{data.topUnitName}</h2>
              <p className="text-xs text-indigo-100">
                Aylık yaklaşık 1 kez B birimleriyle koordinasyon toplantısı yapılır
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewPerson('a3_islem_personeli')}
              className="inline-flex h-8 items-center gap-1 rounded bg-white/15 px-3 text-xs font-medium text-white hover:bg-white/25"
            >
              <Plus className="h-3.5 w-3.5" />
              Kişi Ekle
            </button>
          </div>
          <div className="grid grid-cols-1 divide-y divide-indigo-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {topPeople.map((person) => {
              const badgeColor =
                person.role === 'a1_genel_koordinator'
                  ? 'bg-indigo-700 text-white'
                  : person.role === 'a2_proje_sorumlusu'
                    ? 'bg-teal-600 text-white'
                    : 'bg-sky-600 text-white';
              return (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 p-4 hover:bg-indigo-50/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${badgeColor}`}
                    >
                      {person.code}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {person.fullName}
                      </p>
                      <p className="truncate text-xs text-indigo-700">
                        {ROLE_LABELS[person.role]}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditPerson(person)}
                    aria-label="Düzenle"
                    className="rounded p-1.5 text-slate-400 hover:bg-white hover:text-indigo-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col items-center py-1" aria-hidden="true">
          <div className="h-6 w-0.5 bg-indigo-400" />
          <div className="rounded border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800">
            A Birimine Sunum ve Raporlama Sorumluluğu
          </div>
          <div className="h-5 w-0.5 bg-indigo-300" />
        </div>
      </div>

      {/* B Units Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {data.units.map((unit) => {
          const theme = UNIT_COLOR_THEMES[unit.colorKey] || UNIT_COLOR_THEMES.indigo;
          const members = data.people
            .filter((p) => p.unitId === unit.id)
            .sort((a, b) => a.code.localeCompare(b.code));
          const projectCount = data.projects.filter((p) => p.unitId === unit.id).length;
          const lastWeekly = [...data.meetings]
            .filter((m) => m.unitId === unit.id && m.cadence === 'haftalik')
            .sort((a, b) => b.date.localeCompare(a.date))[0];
          const daysAgo = lastWeekly ? daysSinceISO(lastWeekly.date) : 999;
          const ok = daysAgo <= 7;

          return (
            <section
              key={unit.id}
              className={`flex flex-col overflow-hidden rounded-lg border border-slate-200 border-t-4 ${theme.topBorder} bg-white`}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 items-center rounded px-2 font-mono text-xs font-semibold ${theme.badgeBg}`}
                    >
                      {unit.code}
                    </span>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {unit.name}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {unit.note || 'Bağımsız birim'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditUnit(unit)}
                    aria-label="Birimi düzenle"
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {data.units.length > 1 && projectCount === 0 && (
                    <button
                      type="button"
                      onClick={() => onDeleteUnit(unit.id)}
                      aria-label="Birimi sil"
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className={`flex-1 space-y-3 px-5 py-4 ${theme.softBg}`}>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${theme.text}`}>
                    {unit.subUnitName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenUnitProjects(unit.id)}
                    className="font-medium text-slate-600 hover:text-indigo-700 tabular-nums"
                  >
                    {projectCount} proje →
                  </button>
                </div>

                <div className="divide-y divide-slate-100 rounded-md border border-slate-200/80 bg-white">
                  {members.length === 0 ? (
                    <p className="px-3.5 py-3 text-xs text-slate-500">
                      Henüz kişi eklenmedi.
                    </p>
                  ) : (
                    members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex h-7 min-w-[2.6rem] shrink-0 items-center justify-center rounded px-1.5 font-mono text-[11px] font-semibold ${theme.avatarBg}`}
                          >
                            {member.code}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {member.fullName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {ROLE_LABELS[member.role]}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPerson(member)}
                            aria-label="Düzenle"
                            className="rounded p-1 text-slate-400 hover:bg-slate-50 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePerson(member.id)}
                            aria-label="Sil"
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openNewPerson('b_alt_proje_sorumlusu', unit.id)}
                  className={`inline-flex items-center gap-1 text-xs font-medium hover:underline ${theme.text}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Alt birime kişi ekle
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Haftalık ({unit.weeklyMeetingDay}) ·{' '}
                  <strong className={ok ? 'text-emerald-700' : 'text-rose-700'}>
                    {ok ? 'Uyumlu' : 'Gecikti'}
                  </strong>
                  {lastWeekly ? ` (${formatDateTR(lastWeekly.date)})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onQuickWeeklyMeeting(unit.id)}
                  className="font-medium text-indigo-700 hover:underline"
                >
                  Toplantı gir
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Person Modal */}
      <Modal
        open={personModalOpen}
        onClose={() => setPersonModalOpen(false)}
        title={editingPerson ? 'Kişiyi Düzenle' : 'Kişi Ekle'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPersonModalOpen(false)}
              className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              form="person-form"
              className="h-9 rounded-md bg-indigo-700 px-4 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Kaydet
            </button>
          </>
        }
      >
        <form id="person-form" onSubmit={handleSavePerson} className="space-y-4">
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
              <label className="block text-xs font-medium text-slate-700">Ad Soyad *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Rol</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as OrgRole)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm"
              >
                {(Object.keys(ROLE_LABELS) as OrgRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            {!isTopUnitRole(role) && (
              <div>
                <label className="block text-xs font-medium text-slate-700">Birim</label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm"
                >
                  {data.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">E-posta</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Telefon</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Unit Modal */}
      <Modal
        open={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        title={editingUnit ? 'B Birimini Düzenle' : 'Yeni B Birimi Ekle'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUnitModalOpen(false)}
              className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              form="unit-form"
              className="h-9 rounded-md bg-indigo-700 px-4 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Kaydet
            </button>
          </>
        }
      >
        <form id="unit-form" onSubmit={handleSaveUnit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700">Birim Adı *</label>
              <input
                type="text"
                required
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Kod</label>
              <input
                type="text"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Alt Proje Yönetim Birimi Adı
            </label>
            <input
              type="text"
              value={subUnitName}
              onChange={(e) => setSubUnitName(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Haftalık Toplantı Günü
              </label>
              <select
                value={weeklyMeetingDay}
                onChange={(e) => setWeeklyMeetingDay(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm"
              >
                {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Renk</label>
              <div className="mt-2 flex items-center gap-2">
                {COLOR_OPTIONS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-label={UNIT_COLOR_THEMES[k].name}
                    onClick={() => setUnitColorKey(k)}
                    className={`h-6 w-6 rounded ${UNIT_COLOR_THEMES[k].bar} ${
                      unitColorKey === k ? 'ring-2 ring-offset-2 ring-slate-900' : 'opacity-70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Kısa Not</label>
            <input
              type="text"
              value={unitNote}
              onChange={(e) => setUnitNote(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
