import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { HierarchyView } from './components/HierarchyView';
import { MeetingsView } from './components/MeetingsView';
import { OverviewView } from './components/OverviewView';
import { ProjectsView } from './components/ProjectsView';
import { Sidebar } from './components/Sidebar';
import { VideosView } from './components/VideosView';
import { SEED_DATA } from './data/seedData';
import type {
  ActiveView,
  AppData,
  Meeting,
  Person,
  Project,
  PromoVideo,
  Unit,
} from './types';

const STORAGE_KEY = 'koordine_app_data_v3';

const VIEW_TITLES: Record<ActiveView, string> = {
  overview: 'Genel Bakış',
  hierarchy: 'A / B Şeması',
  projects: 'Projeler',
  videos: 'Tanıtım Videoları',
  meetings: 'Toplantılar',
};

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DATA;
    const parsed = JSON.parse(raw) as AppData;
    if (
      Array.isArray(parsed.units) &&
      Array.isArray(parsed.people) &&
      Array.isArray(parsed.projects) &&
      Array.isArray(parsed.videos) &&
      Array.isArray(parsed.meetings)
    ) {
      return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  return SEED_DATA;
}

export default function App() {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projectUnitFilter, setProjectUnitFilter] = useState<string>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(
    data.meetings[0]?.id || null
  );
  const [meetingDraftUnitId, setMeetingDraftUnitId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota exceeded
    }
  }, [data]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2400);
  };

  const handleSaveUnit = (unit: Unit) => {
    setData((prev) => ({
      ...prev,
      units: prev.units.some((u) => u.id === unit.id)
        ? prev.units.map((u) => (u.id === unit.id ? unit : u))
        : [...prev.units, unit],
    }));
    showToast('Birim kaydedildi.');
  };

  const handleDeleteUnit = (unitId: string) => {
    setData((prev) => ({
      ...prev,
      units: prev.units.filter((u) => u.id !== unitId),
    }));
    showToast('Birim silindi.');
  };

  const handleSavePerson = (person: Person) => {
    setData((prev) => ({
      ...prev,
      people: prev.people.some((p) => p.id === person.id)
        ? prev.people.map((p) => (p.id === person.id ? person : p))
        : [...prev.people, person],
    }));
    showToast('Kişi kaydedildi.');
  };

  const handleDeletePerson = (personId: string) => {
    setData((prev) => ({
      ...prev,
      people: prev.people.filter((p) => p.id !== personId),
      units: prev.units.map((u) =>
        u.coordinatorId === personId ? { ...u, coordinatorId: null } : u
      ),
    }));
    showToast('Kişi çıkarıldı.');
  };

  const handleSaveProject = (project: Project) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.some((p) => p.id === project.id)
        ? prev.projects.map((p) => (p.id === project.id ? project : p))
        : [project, ...prev.projects],
    }));
  };

  const handleDeleteProject = (projectId: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
    }));
    showToast('Proje silindi.');
  };

  const handleSaveVideo = (video: PromoVideo) => {
    setData((prev) => ({
      ...prev,
      videos: prev.videos.some((v) => v.id === video.id)
        ? prev.videos.map((v) => (v.id === video.id ? video : v))
        : [video, ...prev.videos],
    }));
  };

  const handleDeleteVideo = (videoId: string) => {
    setData((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== videoId),
    }));
    showToast('Video silindi.');
  };

  const handleSaveMeeting = (meeting: Meeting) => {
    setData((prev) => ({
      ...prev,
      meetings: prev.meetings.some((m) => m.id === meeting.id)
        ? prev.meetings.map((m) => (m.id === meeting.id ? meeting : m))
        : [meeting, ...prev.meetings],
    }));
  };

  const handleDeleteMeeting = (meetingId: string) => {
    setData((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== meetingId),
    }));
    showToast('Toplantı silindi.');
  };

  const topLead = data.people.find((p) => p.role === 'a1_genel_koordinator');

  return (
    <div className="min-h-screen bg-[#F3F5FB] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'projects') setProjectUnitFilter('all');
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        topLead={topLead}
        counts={{
          units: data.units.length,
          projects: data.projects.length,
          videos: data.videos.length,
          meetings: data.meetings.length,
        }}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-indigo-100 bg-white/95 px-4 backdrop-blur sm:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menüyü aç"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-indigo-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate font-display text-sm font-semibold text-slate-900">
              {VIEW_TITLES[activeView]}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('meetings')}
            className="h-8 rounded-md bg-indigo-700 px-3.5 text-xs font-medium text-white hover:bg-indigo-800 whitespace-nowrap"
          >
            Tutanak Gir
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-8 sm:py-7">
          {activeView === 'overview' && (
            <OverviewView
              data={data}
              onNavigate={setActiveView}
              onOpenProject={(proj) => {
                setSelectedProjectId(proj.id);
                setActiveView('projects');
              }}
              onOpenMeeting={(mtg) => {
                setSelectedMeetingId(mtg.id);
                setActiveView('meetings');
              }}
              onFilterUnitProjects={(unitId) => {
                setProjectUnitFilter(unitId);
                setActiveView('projects');
              }}
              onQuickWeeklyMeeting={(unitId) => {
                setMeetingDraftUnitId(unitId);
                setActiveView('meetings');
              }}
              onImportData={(next) => {
                setData(next);
                showToast('Yedek yüklendi.');
              }}
              onResetData={() => {
                setData(SEED_DATA);
                setSelectedProjectId(null);
                setSelectedVideoId(null);
                setSelectedMeetingId(SEED_DATA.meetings[0]?.id || null);
                showToast('Örnek veriler yüklendi.');
              }}
            />
          )}

          {activeView === 'hierarchy' && (
            <HierarchyView
              data={data}
              onSaveUnit={handleSaveUnit}
              onDeleteUnit={handleDeleteUnit}
              onSavePerson={handleSavePerson}
              onDeletePerson={handleDeletePerson}
              onQuickWeeklyMeeting={(unitId) => {
                setMeetingDraftUnitId(unitId);
                setActiveView('meetings');
              }}
              onOpenUnitProjects={(unitId) => {
                setProjectUnitFilter(unitId);
                setActiveView('projects');
              }}
            />
          )}

          {activeView === 'projects' && (
            <ProjectsView
              data={data}
              initialUnitFilter={projectUnitFilter}
              selectedProjectId={selectedProjectId}
              onSelectProjectId={setSelectedProjectId}
              onSaveProject={handleSaveProject}
              onDeleteProject={handleDeleteProject}
              onOpenVideo={(vid) => {
                setSelectedVideoId(vid);
                setActiveView('videos');
              }}
            />
          )}

          {activeView === 'videos' && (
            <VideosView
              data={data}
              selectedVideoId={selectedVideoId}
              onSelectVideoId={setSelectedVideoId}
              onSaveVideo={handleSaveVideo}
              onDeleteVideo={handleDeleteVideo}
              onOpenProject={(pid) => {
                setSelectedProjectId(pid);
                setActiveView('projects');
              }}
            />
          )}

          {activeView === 'meetings' && (
            <MeetingsView
              data={data}
              selectedMeetingId={selectedMeetingId}
              onSelectMeetingId={setSelectedMeetingId}
              onSaveMeeting={handleSaveMeeting}
              onDeleteMeeting={handleDeleteMeeting}
              draftUnitId={meetingDraftUnitId}
              onConsumeDraftUnitId={() => setMeetingDraftUnitId(null)}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-md bg-indigo-950 px-4 py-2 text-xs font-medium text-white shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
