import React, { useMemo, useState } from 'react';
import { Check, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import type {
  AppData,
  Project,
  ProjectStatus,
  ProjectType,
} from '../types';
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_TEXT_COLOR,
  PROJECT_TYPE_LABELS,
  UNIT_COLOR_THEMES,
  createId,
  formatDateTR,
  todayISO,
} from '../utils/formatters';
import { Drawer, Modal } from './Modal';

interface ProjectsViewProps {
  data: AppData;
  initialUnitFilter: string;
  selectedProjectId: string | null;
  onSelectProjectId: (id: string | null) => void;
  onSaveProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenVideo: (videoId: string) => void;
}

export function ProjectsView({
  data,
  initialUnitFilter,
  selectedProjectId,
  onSelectProjectId,
  onSaveProject,
  onDeleteProject,
  onOpenVideo,
}: ProjectsViewProps) {
  const [unitFilter, setUnitFilter] = useState(initialUnitFilter || 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ProjectType>('proje');
  const [status, setStatus] = useState<ProjectStatus>('devam_ediyor');
  const [unitId, setUnitId] = useState(data.units[0]?.id || '');
  const [managerId, setManagerId] = useState(data.people[0]?.id || '');
  const [targetDate, setTargetDate] = useState(todayISO());

  const [newMilestone, setNewMilestone] = useState('');
  const [updateText, setUpdateText] = useState('');
  const [updatePct, setUpdatePct] = useState(0);

  React.useEffect(() => {
    if (initialUnitFilter) setUnitFilter(initialUnitFilter);
  }, [initialUnitFilter]);

  const unitById = useMemo(
    () => new Map(data.units.map((u) => [u.id, u])),
    [data.units]
  );
  const personById = useMemo(
    () => new Map(data.people.map((p) => [p.id, p])),
    [data.people]
  );

  const selectedProject = selectedProjectId
    ? data.projects.find((p) => p.id === selectedProjectId) || null
    : null;

  React.useEffect(() => {
    if (selectedProject) setUpdatePct(selectedProject.progress);
  }, [selectedProject]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return data.projects.filter((p) => {
      if (unitFilter !== 'all' && p.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${unitById.get(p.unitId)?.name || ''}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.projects, unitFilter, statusFilter, search, unitById]);

  const openNew = () => {
    const first = data.units[0];
    setEditing(null);
    setCode(`${first?.code || 'B1'}-P${String(data.projects.length + 1).padStart(2, '0')}`);
    setTitle('');
    setDescription('');
    setType('proje');
    setStatus('devam_ediyor');
    setUnitId(first?.id || '');
    setManagerId(data.people.find((p) => p.unitId === first?.id)?.id || data.people[0]?.id || '');
    setTargetDate(todayISO());
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setCode(p.code);
    setTitle(p.title);
    setDescription(p.description);
    setType(p.type);
    setStatus(p.status);
    setUnitId(p.unitId);
    setManagerId(p.managerId);
    setTargetDate(p.targetDate);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload: Project = {
      id: editing?.id || createId('prj'),
      code: code.trim().toLocaleUpperCase('tr-TR') || 'PRJ',
      title: title.trim(),
      description: description.trim(),
      type,
      status,
      unitId,
      managerId,
      targetDate,
      progress: editing
        ? status === 'tamamlandi'
          ? 100
          : editing.progress
        : status === 'tamamlandi'
          ? 100
          : 0,
      milestones: editing?.milestones || [],
      updates: editing?.updates || [],
    };
    onSaveProject(payload);
    setModalOpen(false);
    if (!editing) onSelectProjectId(payload.id);
  };

  const toggleMilestone = (project: Project, msId: string) => {
    const next = project.milestones.map((m) =>
      m.id === msId ? { ...m, completed: !m.completed } : m
    );
    const pct = next.length
      ? Math.round((next.filter((m) => m.completed).length / next.length) * 100)
      : project.progress;
    onSaveProject({
      ...project,
      milestones: next,
      progress: pct,
      status: pct === 100 ? 'tamamlandi' : project.status === 'tamamlandi' ? 'devam_ediyor' : project.status,
    });
  };

  const addMilestone = (e: React.FormEvent, project: Project) => {
    e.preventDefault();
    if (!newMilestone.trim()) return;
    const next = [
      ...project.milestones,
      { id: createId('ms'), title: newMilestone.trim(), dueDate: project.targetDate, completed: false },
    ];
    onSaveProject({
      ...project,
      milestones: next,
      progress: Math.round((next.filter((m) => m.completed).length / next.length) * 100),
    });
    setNewMilestone('');
  };

  const addUpdate = (e: React.FormEvent, project: Project) => {
    e.preventDefault();
    if (!updateText.trim()) return;
    const pct = Math.max(0, Math.min(100, Number(updatePct)));
    onSaveProject({
      ...project,
      progress: pct,
      status: pct === 100 ? 'tamamlandi' : project.status,
      updates: [
        {
          id: createId('u'),
          date: todayISO(),
          authorId: project.managerId,
          summary: updateText.trim(),
          resultingPercent: pct,
        },
        ...project.updates,
      ],
    });
    setUpdateText('');
  };

  const linkedVideos = selectedProject
    ? data.videos.filter((v) => v.projectId === selectedProject.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-indigo-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Projeler
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            B birimlerinin yürüttüğü ve A Birimine sunduğu çalışmaların basit durum ve ilerleme takibi.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-indigo-700 px-3.5 text-xs font-medium text-white hover:bg-indigo-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Yeni Proje Ekle
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Birim filtresi"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">Tüm B Birimleri</option>
            {data.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} — {u.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5">
            {(['all', 'devam_ediyor', 'sunuldu', 'tamamlandi', 'gecikmede'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-indigo-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'all' ? 'Tümü' : PROJECT_STATUS_LABELS[st]}
                </button>
              )
            )}
          </div>
        </div>

        <div className="relative sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Proje ara..."
            className="h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Simple Project Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Birim / Proje</th>
                <th className="px-4 py-3">Tür</th>
                <th className="px-4 py-3">Sorumlu</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3 text-right">Tarih</th>
                <th className="px-5 py-3 text-right">İlerleme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                    Kayıtlı proje bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const unit = unitById.get(p.unitId);
                  const theme = unit
                    ? UNIT_COLOR_THEMES[unit.colorKey]
                    : UNIT_COLOR_THEMES.indigo;
                  const manager = personById.get(p.managerId);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectProjectId(p.id)}
                      className="cursor-pointer hover:bg-indigo-50/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-5 items-center rounded px-1.5 font-mono text-[10px] font-semibold ${theme.badgeBg}`}
                          >
                            {unit?.code}
                          </span>
                          <span className="font-medium text-slate-900">
                            {p.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {PROJECT_TYPE_LABELS[p.type]}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {manager?.fullName || '—'}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-xs font-medium whitespace-nowrap ${
                          PROJECT_STATUS_TEXT_COLOR[p.status]
                        }`}
                      >
                        {PROJECT_STATUS_LABELS[p.status]}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTR(p.targetDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full ${
                                p.status === 'tamamlandi'
                                  ? 'bg-emerald-600'
                                  : p.status === 'gecikmede'
                                    ? 'bg-rose-600'
                                    : theme.bar
                              }`}
                              style={{ width: `${p.progress}%` }}
                            />
                          </div>
                          <span className="w-9 font-mono text-xs font-semibold tabular-nums">
                            %{p.progress}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Drawer */}
      <Drawer
        open={!!selectedProject}
        onClose={() => onSelectProjectId(null)}
        kicker={
          selectedProject
            ? `${selectedProject.code} · ${unitById.get(selectedProject.unitId)?.name || ''} · ${PROJECT_TYPE_LABELS[selectedProject.type]}`
            : ''
        }
        title={selectedProject?.title || ''}
        headerActions={
          selectedProject && (
            <button
              type="button"
              onClick={() => openEdit(selectedProject)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Düzenle
            </button>
          )
        }
      >
        {selectedProject && (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-slate-700">
              {selectedProject.description || 'Açıklama girilmemiş.'}
            </p>

            <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-slate-500">Durum</p>
                <select
                  value={selectedProject.status}
                  onChange={(e) =>
                    onSaveProject({
                      ...selectedProject,
                      status: e.target.value as ProjectStatus,
                      progress:
                        e.target.value === 'tamamlandi'
                          ? 100
                          : selectedProject.progress,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium"
                >
                  {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {PROJECT_STATUS_LABELS[st]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <p className="text-slate-500">İlerleme</p>
                <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums">
                  %{selectedProject.progress}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Hedef Tarih</p>
                <p className="mt-1.5 font-mono text-xs font-medium tabular-nums">
                  {formatDateTR(selectedProject.targetDate)}
                </p>
              </div>
            </div>

            {/* Milestones */}
            <section>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Aşamalar
              </h3>
              <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {selectedProject.milestones.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-500">
                    Henüz aşama eklenmedi.
                  </p>
                ) : (
                  selectedProject.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => toggleMilestone(selectedProject, ms.id)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          ms.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {ms.completed && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={
                          ms.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                        }
                      >
                        {ms.title}
                      </span>
                    </button>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => addMilestone(e, selectedProject)}
                className="mt-2 flex gap-2"
              >
                <input
                  type="text"
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  placeholder="Yeni aşama ekle..."
                  className="h-9 flex-1 rounded-md border border-slate-300 px-3 text-xs"
                />
                <button
                  type="submit"
                  className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Ekle
                </button>
              </form>
            </section>

            {/* Quick Progress Note */}
            <section>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Gelişme Notu
              </h3>
              <form
                onSubmit={(e) => addUpdate(e, selectedProject)}
                className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
              >
                <textarea
                  rows={2}
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="Güncel gelişme notunu yazın..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                    %{updatePct}
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={updatePct}
                      onChange={(e) => setUpdatePct(Number(e.target.value))}
                      className="w-28 accent-indigo-700"
                    />
                  </label>
                  <button
                    type="submit"
                    className="h-8 rounded-md bg-indigo-700 px-3 text-xs font-medium text-white hover:bg-indigo-800"
                  >
                    Kaydet
                  </button>
                </div>
              </form>

              <div className="mt-3 space-y-2">
                {selectedProject.updates.map((u) => (
                  <div key={u.id} className="rounded-md border border-slate-200 p-3 text-xs">
                    <div className="flex justify-between text-slate-500 tabular-nums">
                      <span className="font-medium text-slate-700">
                        {personById.get(u.authorId)?.fullName || 'Yetkili'}
                      </span>
                      <span className="font-mono">
                        {formatDateTR(u.date)} · %{u.resultingPercent}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{u.summary}</p>
                  </div>
                ))}
              </div>
            </section>

            {linkedVideos.length > 0 && (
              <section className="border-t border-slate-200 pt-4">
                <h4 className="text-xs font-semibold text-slate-700">
                  Bağlı Tanıtım Videoları
                </h4>
                <div className="mt-2 space-y-2">
                  {linkedVideos.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        onSelectProjectId(null);
                        onOpenVideo(v.id);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md border border-slate-200 p-2 text-left hover:bg-slate-50"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded bg-violet-700 text-white">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                      <span className="truncate text-xs font-medium text-slate-800">
                        {v.title}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(selectedProject.id);
                  onSelectProjectId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Projeyi sil
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Projeyi Düzenle' : 'Yeni Proje Ekle'}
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
              form="prj-form"
              className="h-9 rounded-md bg-indigo-700 px-4 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Kaydet
            </button>
          </>
        }
      >
        <form id="prj-form" onSubmit={handleSave} className="space-y-4">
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
          <div>
            <label className="block text-xs font-medium text-slate-700">Açıklama</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">B Birimi</label>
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
            <div>
              <label className="block text-xs font-medium text-slate-700">Sorumlu</label>
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm"
              >
                {data.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Tür</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ProjectType)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm"
              >
                <option value="proje">Proje</option>
                <option value="gelistirme">Geliştirme</option>
                <option value="iyilestirme">İyileştirme</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Durum</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm"
              >
                {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {PROJECT_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Hedef Tarih</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-xs"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
