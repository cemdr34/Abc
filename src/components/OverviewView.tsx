import { useRef, useState } from 'react';
import { CalendarCheck2, Download, RotateCcw, Upload } from 'lucide-react';
import type { ActiveView, AppData, Meeting, Project } from '../types';
import {
  APPROVAL_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_TEXT_COLOR,
  UNIT_COLOR_THEMES,
  daysSinceISO,
  formatDateTR,
} from '../utils/formatters';

interface OverviewViewProps {
  data: AppData;
  onNavigate: (view: ActiveView) => void;
  onOpenProject: (project: Project) => void;
  onOpenMeeting: (meeting: Meeting) => void;
  onFilterUnitProjects: (unitId: string) => void;
  onQuickWeeklyMeeting: (unitId: string) => void;
  onImportData: (next: AppData) => void;
  onResetData: () => void;
}

export function OverviewView({
  data,
  onNavigate,
  onOpenProject,
  onOpenMeeting,
  onFilterUnitProjects,
  onQuickWeeklyMeeting,
  onImportData,
  onResetData,
}: OverviewViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  const unitById = new Map(data.units.map((u) => [u.id, u]));
  const avgProgress =
    data.projects.length > 0
      ? Math.round(
          data.projects.reduce((s, p) => s + p.progress, 0) / data.projects.length
        )
      : 0;
  const submittedCount = data.projects.filter((p) => p.status === 'sunuldu').length;
  const delayedCount = data.projects.filter((p) => p.status === 'gecikmede').length;

  const lastMonthly = [...data.meetings]
    .filter((m) => m.cadence === 'aylik')
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `koordine-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Yedek indirildi.');
  };

  const handleImport = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (Array.isArray(parsed.units) && Array.isArray(parsed.projects)) {
          onImportData(parsed);
          setBackupMsg('Yedek geri yüklendi.');
        } else {
          setBackupMsg('Geçersiz dosya.');
        }
      } catch {
        setBackupMsg('Dosya okunamadı.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="border-b border-indigo-100 pb-5">
        <p className="text-xs font-medium text-indigo-700">{data.topUnitName}</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-900">
          Genel Özet
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Bağımsız B birimlerinin A Birimine sunduğu projeler, videolar ve toplantı düzeni.
        </p>
      </div>

      {/* 4 Crisp Summary Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5">
          <p className="text-xs text-slate-500">Bağlı B Birimi</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-indigo-950 tabular-nums">
            {data.units.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-teal-600 bg-white p-5">
          <p className="text-xs text-slate-500">Toplam Proje</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-teal-800 tabular-nums">
            {data.projects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Ort. %{avgProgress}
            {submittedCount > 0 ? ` · ${submittedCount} sunuldu` : ''}
            {delayedCount > 0 ? ` · ${delayedCount} gecikti` : ''}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-violet-600 bg-white p-5">
          <p className="text-xs text-slate-500">Tanıtım Videosu</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-violet-900 tabular-nums">
            {data.videos.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-amber-500 bg-white p-5">
          <p className="text-xs text-slate-500">Son Aylık A Toplantısı</p>
          <p className="mt-2 font-mono text-base font-semibold text-amber-800 tabular-nums">
            {lastMonthly ? formatDateTR(lastMonthly.date) : 'Kayıt yok'}
          </p>
        </div>
      </div>

      {/* B Units Simple Overview Grid */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            B Birimleri ve Haftalık Toplantı Durumu
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('hierarchy')}
            className="text-xs font-medium text-indigo-700 hover:underline"
          >
            Şemayı aç
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.units.map((unit) => {
            const theme = UNIT_COLOR_THEMES[unit.colorKey] || UNIT_COLOR_THEMES.indigo;
            const unitProjects = data.projects.filter((p) => p.unitId === unit.id);
            const unitAvg =
              unitProjects.length > 0
                ? Math.round(
                    unitProjects.reduce((s, p) => s + p.progress, 0) /
                      unitProjects.length
                  )
                : 0;
            const lastWeekly = [...data.meetings]
              .filter((m) => m.unitId === unit.id && m.cadence === 'haftalik')
              .sort((a, b) => b.date.localeCompare(a.date))[0];
            const daysAgo = lastWeekly ? daysSinceISO(lastWeekly.date) : 999;
            const ok = daysAgo <= 7;

            return (
              <div
                key={unit.id}
                className={`flex flex-col rounded-lg border border-slate-200 border-t-4 ${theme.topBorder} bg-white p-5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-6 items-center rounded px-2 font-mono text-xs font-semibold ${theme.badgeBg}`}
                  >
                    {unit.code}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      ok ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {ok ? 'Uyumlu' : 'Gecikti'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onFilterUnitProjects(unit.id)}
                  className="mt-3 text-left font-display text-base font-semibold text-slate-900 hover:text-indigo-700"
                >
                  {unit.name}
                </button>
                <p className="mt-0.5 text-xs text-slate-500">
                  {unitProjects.length} proje · %{unitAvg} ort.
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full ${theme.bar}`}
                    style={{ width: `${unitAvg}%` }}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                    <CalendarCheck2 className="h-3.5 w-3.5" />
                    {lastWeekly ? formatDateTR(lastWeekly.date) : 'Yok'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onQuickWeeklyMeeting(unit.id)}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    Toplantı gir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two clean lists: Recent Projects & Recent Meetings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Son Projeler
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-indigo-700 hover:underline"
            >
              Tümü
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {data.projects.slice(0, 5).map((project) => {
              const unit = unitById.get(project.unitId);
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-indigo-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {project.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <span className="font-mono">{unit?.code}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={PROJECT_STATUS_TEXT_COLOR[project.status]}>
                        {PROJECT_STATUS_LABELS[project.status]}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums shrink-0">
                    %{project.progress}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Son Toplantı Tutanakları
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('meetings')}
              className="text-xs font-medium text-indigo-700 hover:underline"
            >
              Tümü
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {[...data.meetings]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 5)
              .map((meeting) => (
                <button
                  key={meeting.id}
                  type="button"
                  onClick={() => onOpenMeeting(meeting)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-indigo-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {meeting.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {meeting.cadence === 'aylik' ? 'Aylık (A)' : 'Haftalık (B)'}
                      <span aria-hidden="true"> · </span>
                      {formatDateTR(meeting.date)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      meeting.approvalStatus === 'onaylandi'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {APPROVAL_STATUS_LABELS[meeting.approvalStatus]}
                  </span>
                </button>
              ))}
          </div>
        </section>
      </div>

      {/* Compact Backup Strip */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-600">
          Kayıtlar tarayıcıda saklanır.
          {backupMsg && (
            <span className="ml-2 font-medium text-indigo-700">{backupMsg}</span>
          )}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              handleImport(e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Yedekle
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Geri Yükle
          </button>
          <button
            type="button"
            onClick={() => {
              onResetData();
              setBackupMsg('Örnek veriler yüklendi.');
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-200 px-2.5 text-xs font-medium text-slate-500 hover:text-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sıfırla
          </button>
        </div>
      </div>
    </div>
  );
}
