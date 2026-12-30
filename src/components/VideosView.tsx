import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Film, Link2, Play, Plus, Trash2, Upload } from 'lucide-react';
import type { AppData, PromoVideo, VideoSourceType } from '../types';
import {
  UNIT_COLOR_THEMES,
  createId,
  formatDateTR,
  formatDurationSeconds,
  formatFileSize,
  parseEmbedVideoUrl,
  todayISO,
} from '../utils/formatters';
import {
  captureVideoThumbnail,
  deleteVideoBlob,
  getVideoBlob,
  readVideoDuration,
  saveVideoBlob,
} from '../utils/videoStore';
import { Modal } from './Modal';

interface VideosViewProps {
  data: AppData;
  selectedVideoId: string | null;
  onSelectVideoId: (id: string | null) => void;
  onSaveVideo: (video: PromoVideo) => void;
  onDeleteVideo: (videoId: string) => void;
  onOpenProject: (projectId: string) => void;
}

const DEFAULT_THUMBS = [
  '/src/assets/images/video_digital_ops_1798574147671.jpg',
  '/src/assets/images/video_quality_process_1798574146505.jpg',
  '/src/assets/images/video_smart_logistics_1798574146926.jpg',
  '/src/assets/images/video_field_training_1798574148163.jpg',
  '/src/assets/images/video_sustainable_energy_1798574147345.jpg',
];

export function VideosView({
  data,
  selectedVideoId,
  onSelectVideoId,
  onSaveVideo,
  onDeleteVideo,
  onOpenProject,
}: VideosViewProps) {
  const [unitFilter, setUnitFilter] = useState('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sourceMode, setSourceMode] = useState<'local' | 'url'>('local');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState(data.units[0]?.id || '');
  const [projectId, setProjectId] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [durationLabel, setDurationLabel] = useState('03:00');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [localUrl, setLocalUrl] = useState<string | null>(null);

  const unitById = useMemo(
    () => new Map(data.units.map((u) => [u.id, u])),
    [data.units]
  );
  const projectById = useMemo(
    () => new Map(data.projects.map((p) => [p.id, p])),
    [data.projects]
  );

  const activeVideo = selectedVideoId
    ? data.videos.find((v) => v.id === selectedVideoId) || null
    : null;

  useEffect(() => {
    let revoke: string | null = null;
    setLocalUrl(null);
    if (activeVideo?.sourceType === 'local' && activeVideo.localFileKey) {
      getVideoBlob(activeVideo.localFileKey).then((blob) => {
        if (blob) {
          revoke = URL.createObjectURL(blob);
          setLocalUrl(revoke);
        }
      });
    }
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [activeVideo]);

  const filtered = data.videos.filter(
    (v) => unitFilter === 'all' || v.unitId === unitFilter
  );

  const handleFile = async (file: File | null) => {
    setError(null);
    if (!file) return setSelectedFile(null);
    if (!file.type.startsWith('video/')) {
      setError('Lütfen bir video dosyası seçin.');
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) setTitle(file.name.replace(/\.[^/.]+$/, ''));
    const sec = await readVideoDuration(file);
    if (sec > 0) setDurationLabel(formatDurationSeconds(sec));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError('Başlık zorunludur.');
    if (sourceMode === 'local' && !selectedFile) return setError('Video dosyası seçin.');
    if (sourceMode === 'url' && !externalUrl.trim()) return setError('Video bağlantısı girin.');

    setSaving(true);
    try {
      const id = createId('vid');
      let sourceType: VideoSourceType = 'url';
      let localFileKey: string | undefined;
      let thumbnailUrl = DEFAULT_THUMBS[data.videos.length % DEFAULT_THUMBS.length];
      let fileName: string | undefined;
      let fileSizeBytes: number | undefined;

      if (sourceMode === 'local' && selectedFile) {
        sourceType = 'local';
        localFileKey = `blob-${id}`;
        fileName = selectedFile.name;
        fileSizeBytes = selectedFile.size;
        await saveVideoBlob(localFileKey, selectedFile);
        const cap = await captureVideoThumbnail(selectedFile);
        if (cap) thumbnailUrl = cap;
      }

      onSaveVideo({
        id,
        title: title.trim(),
        description: description.trim(),
        unitId,
        projectId: projectId || null,
        recordedDate: todayISO(),
        durationLabel,
        sourceType,
        externalUrl: sourceMode === 'url' ? externalUrl.trim() : undefined,
        localFileKey,
        fileName,
        fileSizeBytes,
        thumbnailUrl,
      });
      setUploadOpen(false);
    } catch {
      setError('Video kaydedilemedi. Dosya boyutu çok büyük olabilir.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v: PromoVideo) => {
    if (v.sourceType === 'local' && v.localFileKey) {
      await deleteVideoBlob(v.localFileKey).catch(() => {});
    }
    onDeleteVideo(v.id);
    onSelectVideoId(null);
  };

  const parsedExternal = activeVideo?.externalUrl
    ? parseEmbedVideoUrl(activeVideo.externalUrl)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-indigo-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Tanıtım Videoları
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            B birimlerinin A Birimine sunduğu proje tanıtım videolarının arşivi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTitle('');
            setDescription('');
            setUnitId(data.units[0]?.id || '');
            setProjectId('');
            setExternalUrl('');
            setSelectedFile(null);
            setError(null);
            setUploadOpen(true);
          }}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-violet-700 px-3.5 text-xs font-medium text-white hover:bg-violet-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Video Yükle
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 w-fit">
        <button
          type="button"
          onClick={() => setUnitFilter('all')}
          className={`rounded px-3 py-1 text-xs font-medium ${
            unitFilter === 'all' ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Tümü
        </button>
        {data.units.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => setUnitFilter(u.id)}
            className={`rounded px-3 py-1 text-xs font-medium ${
              unitFilter === u.id ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {u.code}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Film className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm text-slate-600">Video kaydı yok.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((video) => {
            const unit = unitById.get(video.unitId);
            const theme = unit ? UNIT_COLOR_THEMES[unit.colorKey] : UNIT_COLOR_THEMES.indigo;
            const proj = video.projectId ? projectById.get(video.projectId) : undefined;
            return (
              <article
                key={video.id}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => onSelectVideoId(video.id)}
                  className="group relative block aspect-video w-full overflow-hidden bg-slate-900"
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-indigo-900 shadow">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  </span>
                  <span className="absolute bottom-2 right-2.5 font-mono text-xs font-medium text-white tabular-nums">
                    {video.durationLabel}
                  </span>
                </button>
                <div className="p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span
                      className={`inline-flex h-4 items-center rounded px-1.5 font-mono text-[10px] font-semibold ${theme.badgeBg}`}
                    >
                      {unit?.code}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatDateTR(video.recordedDate)}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-sm font-semibold text-slate-900">
                    <button
                      type="button"
                      onClick={() => onSelectVideoId(video.id)}
                      className="text-left hover:text-indigo-700"
                    >
                      {video.title}
                    </button>
                  </h2>
                  {proj && (
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj.id)}
                      className="mt-1.5 truncate text-xs font-medium text-indigo-700 hover:underline"
                    >
                      {proj.code} · {proj.title}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Player Modal */}
      <Modal
        open={!!activeVideo}
        onClose={() => onSelectVideoId(null)}
        title={activeVideo?.title || ''}
        size="xl"
        footer={
          activeVideo && (
            <div className="flex w-full items-center justify-between">
              <button
                type="button"
                onClick={() => handleDelete(activeVideo)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Sil
              </button>
              <div className="flex items-center gap-2">
                {localUrl && (
                  <a
                    href={localUrl}
                    download={activeVideo.fileName || 'video.mp4'}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-xs font-medium"
                  >
                    <Download className="h-3.5 w-3.5" />
                    İndir
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onSelectVideoId(null)}
                  className="h-8 rounded bg-slate-900 px-3 text-xs font-medium text-white"
                >
                  Kapat
                </button>
              </div>
            </div>
          )
        }
      >
        {activeVideo && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg bg-black">
              {activeVideo.sourceType === 'local' && localUrl ? (
                <video src={localUrl} controls className="aspect-video w-full" />
              ) : activeVideo.sourceType === 'url' && parsedExternal ? (
                parsedExternal.kind === 'iframe' ? (
                  <iframe
                    src={parsedExternal.src}
                    title={activeVideo.title}
                    className="aspect-video w-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <video src={parsedExternal.src} controls className="aspect-video w-full" />
                )
              ) : (
                <div className="relative aspect-video w-full">
                  <img
                    src={activeVideo.thumbnailUrl}
                    alt={activeVideo.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-75"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 p-6 text-center text-white">
                    <p className="text-sm font-semibold">Örnek Arşiv Görseli</p>
                    <p className="mt-1 text-xs text-slate-200">
                      Gerçek videoyu oynatmak için “Video Yükle” ile dosya yükleyebilir veya bağlantı ekleyebilirsiniz.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-sm text-slate-700">{activeVideo.description}</p>
            {activeVideo.fileSizeBytes && (
              <p className="font-mono text-xs text-slate-500">
                Boyut: {formatFileSize(activeVideo.fileSizeBytes)}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Video Yükle / Bağlantı Ekle"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              form="vid-form"
              disabled={saving}
              className="h-9 rounded-md bg-violet-700 px-4 text-xs font-medium text-white hover:bg-violet-800 disabled:opacity-60"
            >
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </>
        }
      >
        <form id="vid-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSourceMode('local')}
              className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium ${
                sourceMode === 'local' ? 'bg-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Dosya Yükle
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('url')}
              className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium ${
                sourceMode === 'url' ? 'bg-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" /> Bağlantı (URL)
            </button>
          </div>

          {sourceMode === 'local' ? (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-600 hover:border-violet-500"
              >
                {selectedFile
                  ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                  : 'Bilgisayardan video dosyası seç (.mp4, .webm, .mov)'}
              </button>
            </div>
          ) : (
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="YouTube / Vimeo / doğrudan .mp4 adresi"
              className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
          )}

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video başlığı *"
            className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm"
            >
              {data.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm"
            >
              <option value="">Proje seç (opsiyonel)</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Kısa açıklama"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </form>
      </Modal>
    </div>
  );
}
