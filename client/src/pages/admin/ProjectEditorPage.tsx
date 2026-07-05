import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Save, Eye, Globe, GlobeLock, Plus, Trash2, Upload, Pencil,
  Settings, Palette, GripVertical, Building2, Megaphone, Copy, Check, ExternalLink,
  Images, Download, FileDown, MessageSquare, RefreshCw, CopyPlus, Video, Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { LAYOUT_LABELS, type TimelineEvent, type LayoutStyle, type Category, type MediaFile } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import AdminToast, { type ToastMessage } from '../../components/ui/AdminToast';
import UploadProgressBar from '../../components/ui/UploadProgressBar';
import { downloadAnalyticsReport } from '../../lib/analyticsReport';
import { downloadClientImpactReport } from '../../lib/clientImpactReport';
import { downloadBrochurePdf } from '../../lib/brochureReport';
import { exportSocialReel, downloadSocialReel } from '../../lib/socialReelExport';
import EventHeatmap from '../../components/admin/EventHeatmap';
import { parseSponsors, stringifySponsors, type SponsorSpotlight } from '../../lib/sponsors';
import PublishChecklist from '../../components/admin/PublishChecklist';
import { getPublishChecklist } from '../../lib/publishChecklist';
import type { ClientApprovalStatus } from '../../types';
import styles from './ProjectEditorPage.module.css';

type Tab = 'events' | 'departments' | 'media' | 'feedbacks' | 'settings' | 'marketing' | 'theme';

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ProjectEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('events');
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title_en: '', title_ar: '', description_en: '', description_ar: '',
    year: '', full_date: '', event_color: '#6B3FA0', is_featured: false, tag_ids: [] as string[],
    category_id: '' as string,
    compare_enabled: false,
    compare_before_media_id: '' as string,
    compare_after_media_id: '' as string,
    stat_value: '',
    stat_label_en: '',
    stat_label_ar: '',
    speaker_notes_en: '',
    speaker_notes_ar: '',
    virtual_tour_url: '',
    audio_story_url: '',
  });
  const [deptForm, setDeptForm] = useState({ name_en: '', name_ar: '', color: '#6B3FA0' });
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Category | null>(null);
  const [deptEditForm, setDeptEditForm] = useState({
    name_en: '', name_ar: '', description_en: '', description_ar: '', color: '#6B3FA0',
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [previewEventId, setPreviewEventId] = useState('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ label: string; percent: number } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [reelExporting, setReelExporting] = useState(false);
  const [reelProgress, setReelProgress] = useState(0);
  const [reelOrientation, setReelOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [sponsorDraft, setSponsorDraft] = useState({
    name: '', logo_url: '', tagline_en: '', tagline_ar: '', url: '',
  });

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, type });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 5000);
  };

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.projects.get(id!),
    enabled: !!id,
  });

  const publishMutation = useMutation({
    mutationFn: () => api.projects.publish(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const duplicateProjectMutation = useMutation({
    mutationFn: () => api.projects.duplicate(id!),
    onSuccess: (p) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      showToast('Project duplicated!');
      navigate(`/admin/projects/${p.id}`);
    },
    onError: () => showToast('Failed to duplicate project', 'error'),
  });

  const duplicateEventMutation = useMutation({
    mutationFn: (eventId: string) => api.events.duplicate(id!, eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast('Event duplicated with media!');
    },
    onError: () => showToast('Failed to duplicate event', 'error'),
  });

  const updateMediaMutation = useMutation({
    mutationFn: ({ mediaId, client_downloadable }: { mediaId: string; client_downloadable: boolean }) =>
      api.media.update(mediaId, { client_downloadable }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const unpublishMutation = useMutation({
    mutationFn: () => api.projects.unpublish(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const updateProjectMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.projects.update(id!, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.projects.updateSettings(id!, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const regeneratePreviewMutation = useMutation({
    mutationFn: () => api.projects.regeneratePreviewToken(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast('Preview link regenerated. Old client links no longer work.');
    },
    onError: () => showToast('Failed to regenerate preview link', 'error'),
  });

  const updateThemeMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.projects.updateTheme(id!, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const createEventMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.events.create(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowEventModal(false);
      resetEventForm();
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ eventId, data }: { eventId: string; data: Record<string, unknown> }) =>
      api.events.update(id!, eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setShowEventModal(false);
      setEditingEvent(null);
      resetEventForm();
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: (eventId: string) => api.events.delete(id!, eventId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const uploadMutation = useMutation({
    mutationFn: async ({ file, eventId }: { file: File; eventId?: string }) => {
      setUploadProgress({ label: file.name, percent: 0 });
      return api.media.upload(id!, file, eventId, (percent) => {
        setUploadProgress({ label: file.name, percent });
      });
    },
    onSuccess: (_data, { file }) => {
      setUploadProgress(null);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast(`"${file.name}" uploaded successfully! It is now visible on the preview.`);
    },
    onError: (err: Error, { file }) => {
      setUploadProgress(null);
      showToast(`Failed to upload "${file.name}": ${err.message}`, 'error');
    },
  });

  const uploadCategoryMutation = useMutation({
    mutationFn: async ({ file, categoryId }: { file: File; categoryId: string }) => {
      setUploadProgress({ label: file.name, percent: 0 });
      return api.media.uploadToCategory(id!, categoryId, file, (percent) => {
        setUploadProgress({ label: file.name, percent });
      });
    },
    onSuccess: (_data, { file }) => {
      setUploadProgress(null);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast(`"${file.name}" added to department successfully! Visible on preview.`);
    },
    onError: (err: Error, { file }) => {
      setUploadProgress(null);
      showToast(`Failed to upload "${file.name}": ${err.message}`, 'error');
    },
  });

  const deleteMediaMutation = useMutation({
    mutationFn: (mediaId: string) => api.media.delete(mediaId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const createCategoryMutation = useMutation({
    mutationFn: (data: { name_en: string; name_ar: string; color: string }) =>
      api.categories.create(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setDeptForm({ name_en: '', name_ar: '', color: '#6B3FA0' });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (categoryId: string) => api.categories.delete(id!, categoryId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({ categoryId, data }: { categoryId: string; data: Record<string, unknown> }) =>
      api.categories.update(id!, categoryId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const openEditDept = (cat: Category) => {
    setEditingDept(cat);
    setDeptEditForm({
      name_en: cat.name_en,
      name_ar: cat.name_ar || '',
      description_en: cat.description_en || '',
      description_ar: cat.description_ar || '',
      color: cat.color || '#6B3FA0',
    });
    setShowDeptModal(true);
  };

  const handleSaveDept = () => {
    if (!editingDept) return;
    updateCategoryMutation.mutate(
      { categoryId: editingDept.id, data: deptEditForm },
      {
        onSuccess: () => {
          showToast('Department updated successfully! Changes are visible on preview.');
          setShowDeptModal(false);
          setEditingDept(null);
        },
      }
    );
  };

  const reorderEventsMutation = useMutation({
    mutationFn: (items: { id: string; sort_order: number }[]) => api.events.reorder(id!, items),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const uploadProjectImageMutation = useMutation({
    mutationFn: async ({ file, field }: { file: File; field: 'cover_image_url' | 'company_logo_url' }) => {
      setUploadProgress({ label: file.name, percent: 0 });
      const media = await api.media.upload(id!, file, undefined, (percent) => {
        setUploadProgress({ label: file.name, percent });
      });
      return { field, url: media.file_url, fileName: file.name };
    },
    onSuccess: ({ field, url, fileName }) => {
      setUploadProgress(null);
      updateProjectMutation.mutate(
        { [field]: url },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', id] });
            if (field === 'company_logo_url') {
              showToast('Company logo uploaded successfully! It will appear on the preview page.');
            } else {
              showToast(`Cover image "${fileName}" uploaded successfully!`);
            }
          },
        }
      );
    },
    onError: (err: Error, { file }) => {
      setUploadProgress(null);
      showToast(`Failed to upload "${file.name}": ${err.message}`, 'error');
    },
  });

  const { data: analytics } = useQuery({
    queryKey: ['analytics', id],
    queryFn: () => api.projects.getAnalytics(id!),
    enabled: !!id && activeTab === 'marketing',
  });

  const { data: visitorPhotos = [], refetch: refetchVisitorPhotos } = useQuery({
    queryKey: ['visitor-photos', id],
    queryFn: () => api.projects.getVisitorPhotos(id!),
    enabled: !!id && activeTab === 'marketing',
  });

  const updateVisitorPhotoMutation = useMutation({
    mutationFn: ({ photoId, status }: { photoId: string; status: 'approved' | 'rejected' }) =>
      api.projects.updateVisitorPhoto(id!, photoId, status),
    onSuccess: () => refetchVisitorPhotos(),
  });

  const { data: clientFeedback, refetch: refetchFeedback } = useQuery({
    queryKey: ['feedback', id],
    queryFn: () => api.projects.getFeedback(id!),
    enabled: !!id,
  });

  const deleteFeedbackMutation = useMutation({
    mutationFn: (feedbackId: string) => api.projects.deleteFeedback(id!, feedbackId),
    onSuccess: () => refetchFeedback(),
  });

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleExport = async () => {
    if (!id || !project) return;
    setExporting(true);
    try {
      const bundle = await api.projects.export(id);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.slug}-export.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Project exported successfully!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  const resetEventForm = () => {
    setEventForm({
      title_en: '', title_ar: '', description_en: '', description_ar: '',
      year: '', full_date: '', event_color: '#6B3FA0', is_featured: false, tag_ids: [], category_id: '',
      compare_enabled: false, compare_before_media_id: '', compare_after_media_id: '',
      stat_value: '', stat_label_en: '', stat_label_ar: '',
      speaker_notes_en: '', speaker_notes_ar: '',
      virtual_tour_url: '',
      audio_story_url: '',
    });
  };

  const openEditEvent = (event: TimelineEvent) => {
    setEditingEvent(event);
    setEventForm({
      title_en: event.title_en,
      title_ar: event.title_ar,
      description_en: event.description_en,
      description_ar: event.description_ar,
      year: event.year?.toString() || '',
      full_date: event.full_date || '',
      event_color: event.event_color,
      is_featured: event.is_featured,
      tag_ids: event.tags?.map((t) => t.id) || [],
      category_id: event.category_id || '',
      compare_enabled: event.compare_enabled ?? false,
      compare_before_media_id: event.compare_before_media_id || '',
      compare_after_media_id: event.compare_after_media_id || '',
      stat_value: event.stat_value || '',
      stat_label_en: event.stat_label_en || '',
      stat_label_ar: event.stat_label_ar || '',
      speaker_notes_en: event.speaker_notes_en || '',
      speaker_notes_ar: event.speaker_notes_ar || '',
      virtual_tour_url: event.virtual_tour_url || '',
      audio_story_url: event.audio_story_url || '',
    });
    setShowEventModal(true);
  };

  const handlePublish = () => {
    if (!project) return;
    const { canPublish, items } = getPublishChecklist(project);
    if (!canPublish) {
      const err = items.find((i) => i.level === 'error');
      showToast(err?.message || 'Fix checklist issues before publishing', 'error');
      return;
    }
    if (items.some((i) => i.level === 'warn')) {
      if (!window.confirm('Some checklist warnings remain. Publish anyway?')) return;
    }
    publishMutation.mutate();
  };

  const handleSaveEvent = () => {
    const data = {
      ...eventForm,
      year: eventForm.year ? parseInt(eventForm.year) : null,
      full_date: eventForm.full_date || null,
      category_id: eventForm.category_id || null,
      compare_enabled: eventForm.compare_enabled,
      compare_before_media_id: eventForm.compare_enabled ? eventForm.compare_before_media_id || null : null,
      compare_after_media_id: eventForm.compare_enabled ? eventForm.compare_after_media_id || null : null,
      stat_value: eventForm.stat_value || null,
      stat_label_en: eventForm.stat_label_en || null,
      stat_label_ar: eventForm.stat_label_ar || null,
      speaker_notes_en: eventForm.speaker_notes_en || null,
      speaker_notes_ar: eventForm.speaker_notes_ar || null,
      virtual_tour_url: eventForm.virtual_tour_url || null,
      audio_story_url: eventForm.audio_story_url || null,
    };
    if (editingEvent) {
      updateEventMutation.mutate({ eventId: editingEvent.id, data });
    } else {
      createEventMutation.mutate(data);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, eventId?: string) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      uploadMutation.mutate({ file, eventId });
    });
    e.target.value = '';
  };

  const handleCategoryFileUpload = (e: React.ChangeEvent<HTMLInputElement>, categoryId: string) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      uploadCategoryMutation.mutate({ file, categoryId });
    });
    e.target.value = '';
  };

  const handleProjectImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'cover_image_url' | 'company_logo_url'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadProjectImageMutation.mutate({ file, field });
    e.target.value = '';
  };

  const handleEventReorder = (fromIndex: number, toIndex: number) => {
    if (!project?.events || fromIndex === toIndex) return;
    const sorted = [...project.events].sort((a, b) => a.sort_order - b.sort_order);
    const reordered = [...sorted];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    reorderEventsMutation.mutate(reordered.map((e, i) => ({ id: e.id, sort_order: i })));
  };

  const allMedia = useMemo(() => {
    if (!project) return [];
    const items: { media: MediaFile; source: string }[] = [];
    for (const event of project.events || []) {
      const eventMedia = [
        ...(event.images || []),
        ...(event.videos || []),
        ...(event.documents || []),
        ...(event.audios || []),
      ];
      for (const media of eventMedia) {
        items.push({ media, source: `Event: ${event.title_en || 'Untitled'}` });
      }
    }
    for (const cat of project.categories || []) {
      const catMedia = [...(cat.images || []), ...(cat.videos || [])];
      for (const media of catMedia) {
        items.push({ media, source: `Dept: ${cat.name_en}` });
      }
    }
    return items.sort((a, b) => a.media.original_name.localeCompare(b.media.original_name));
  }, [project?.events, project?.categories]);

  const welcomeVideoOptions = useMemo(() => {
    const opts = [{ value: '', label: '— Select uploaded video —' }];
    for (const { media, source } of allMedia) {
      if (media.media_type === 'video') {
        opts.push({ value: media.file_url, label: `${media.original_name} (${source})` });
      }
    }
    return opts;
  }, [allMedia]);

  const handleSocialReelExport = async (orientation: 'portrait' | 'landscape') => {
    setReelOrientation(orientation);
    setReelExporting(true);
    setReelProgress(0);
    try {
      const blob = await exportSocialReel(project!, project!.settings?.default_language || 'en', {
        accentColor: project!.theme?.accent_color || '#6B3FA0',
        orientation,
        onProgress: setReelProgress,
      });
      downloadSocialReel(blob, project!.slug, orientation);
      showToast(
        orientation === 'portrait'
          ? 'Portrait reel exported — ideal for mobile & Stories.'
          : 'Landscape reel exported — ideal for web & LinkedIn.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reel export failed', 'error');
    } finally {
      setReelExporting(false);
      setReelProgress(0);
    }
  };

  if (isLoading || !project) return <LoadingSpinner />;

  const editingDeptData = editingDept
    ? project.categories?.find((c) => c.id === editingDept.id)
    : null;
  const editingDeptMedia = editingDeptData
    ? [...(editingDeptData.images || []), ...(editingDeptData.videos || [])]
    : [];

  const openPreview = () => {
    const params = new URLSearchParams({ preview: '1' });
    if (project.settings?.preview_token) {
      params.set('token', project.settings.preview_token);
    }
    if (previewEventId !== 'all') params.set('preview_event', previewEventId);
    window.open(`/timeline/${project.slug}?${params.toString()}`, '_blank');
  };

  const previewEventOptions = [
    { value: 'all', label: 'All events' },
    ...(project?.events || [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((e) => ({ value: e.id, label: e.title_en || 'Untitled event' })),
  ];
  const publicUrl = `${window.location.origin}/timeline/${project.slug}`;
  const clientReviewUrl = project.settings?.preview_token
    ? `${publicUrl}?preview=1&token=${project.settings.preview_token}`
    : `${publicUrl}?preview=1`;
  const feedbackUrl = project.settings?.preview_token
    ? `${publicUrl}/feedback?token=${project.settings.preview_token}`
    : '';
  const feedbackQrUrl = feedbackUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(feedbackUrl)}`
    : '';
  const embedCode = `<iframe src="${publicUrl}" width="100%" height="640" style="border:0;border-radius:12px" allowfullscreen loading="lazy" title="${project.title_en}"></iframe>`;
  const carouselEmbedCode = `<iframe src="${window.location.origin}/embed/${project.slug}/carousel" width="100%" height="360" style="border:0;border-radius:12px" loading="lazy" title="${project.title_en} highlights"></iframe>`;
  const reelEmbedCode = `<iframe src="${window.location.origin}/embed/${project.slug}/reel" width="100%" height="420" style="border:0;border-radius:12px" loading="lazy" title="${project.title_en} reel"></iframe>`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(publicUrl)}`;
  const welcomeVideoActive = Boolean(
    project.settings?.welcome_video_enabled && project.settings?.welcome_video_url
  );
  const welcomeVideoPreviewUrl = `${clientReviewUrl}&welcome_video=1`;
  const presenterModeUrl = `${publicUrl}?presenter=1`;
  const displayModeUrl = `${publicUrl}?display=1`;
  const sponsors = parseSponsors(project.settings);

  const saveSponsors = (list: SponsorSpotlight[]) => {
    updateSettingsMutation.mutate({ sponsors_json: stringifySponsors(list) });
  };

  const addSponsor = () => {
    if (!sponsorDraft.name.trim() || !sponsorDraft.logo_url.trim()) {
      showToast('Sponsor name and logo URL are required', 'error');
      return;
    }
    const next: SponsorSpotlight[] = [
      ...sponsors,
      {
        id: crypto.randomUUID(),
        name: sponsorDraft.name.trim(),
        logo_url: sponsorDraft.logo_url.trim(),
        tagline_en: sponsorDraft.tagline_en.trim(),
        tagline_ar: sponsorDraft.tagline_ar.trim(),
        url: sponsorDraft.url.trim() || undefined,
      },
    ];
    saveSponsors(next);
    setSponsorDraft({ name: '', logo_url: '', tagline_en: '', tagline_ar: '', url: '' });
    showToast('Sponsor added');
  };

  const topEvents = analytics
    ? Object.entries(analytics.event_views || {})
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([eventId, count]) => ({
          event: project.events?.find((e) => e.id === eventId),
          count,
        }))
        .filter((item) => item.event)
    : [];

  const sortedEvents = [...(project.events || [])].sort((a, b) => a.sort_order - b.sort_order);

  const layoutOptions = Object.entries(LAYOUT_LABELS).map(([value, label]) => ({ value, label }));
  const departmentOptions = [
    { value: '', label: 'No department' },
    ...(project?.categories?.map((c) => ({ value: c.id, label: c.name_en })) || []),
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button className={styles.backBtn} onClick={() => navigate('/admin')}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1>{project.title_en}</h1>
            <p className={styles.slug}>/timeline/{project.slug}</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.previewControls}>
            <Select
              label="Preview"
              value={previewEventId}
              onChange={(e) => setPreviewEventId(e.target.value)}
              options={previewEventOptions}
            />
          </div>
          <Button
            variant="secondary"
            icon={<Eye size={18} />}
            onClick={openPreview}
          >
            Preview
          </Button>
          {project.status === 'draft' ? (
            <Button icon={<Globe size={18} />} onClick={handlePublish}>
              Publish
            </Button>
          ) : (
            <Button variant="secondary" icon={<GlobeLock size={18} />} onClick={() => unpublishMutation.mutate()}>
              Unpublish
            </Button>
          )}
          {project.status === 'draft' && project.settings?.scheduled_publish_at && (
            <span className={styles.scheduledBadge}>
              Scheduled {new Date(project.settings.scheduled_publish_at).toLocaleString()}
            </span>
          )}
        </div>
      </header>

      <div className={styles.tabs}>
        <button className={activeTab === 'events' ? styles.activeTab : ''} onClick={() => setActiveTab('events')}>
          Events ({project.events?.length || 0})
        </button>
        <button className={activeTab === 'departments' ? styles.activeTab : ''} onClick={() => setActiveTab('departments')}>
          <Building2 size={16} /> Departments ({project.categories?.length || 0})
        </button>
        <button className={activeTab === 'media' ? styles.activeTab : ''} onClick={() => setActiveTab('media')}>
          <Images size={16} /> Media ({allMedia.length})
        </button>
        <button className={activeTab === 'feedbacks' ? styles.activeTab : ''} onClick={() => setActiveTab('feedbacks')}>
          <MessageSquare size={16} /> Feedbacks ({clientFeedback?.length ?? 0})
        </button>
        <button className={activeTab === 'settings' ? styles.activeTab : ''} onClick={() => setActiveTab('settings')}>
          <Settings size={16} /> Settings
        </button>
        <button className={activeTab === 'marketing' ? styles.activeTab : ''} onClick={() => setActiveTab('marketing')}>
          <Megaphone size={16} /> Marketing
        </button>
        <button className={activeTab === 'theme' ? styles.activeTab : ''} onClick={() => setActiveTab('theme')}>
          <Palette size={16} /> Theme
        </button>
      </div>

      {uploadProgress && (
        <UploadProgressBar percent={uploadProgress.percent} label={`Uploading ${uploadProgress.label}`} />
      )}

      {activeTab === 'events' && (
        <div className={styles.eventsSection}>
          <div className={styles.eventsHeader}>
            <h2>Timeline Events</h2>
            <Button icon={<Plus size={18} />} onClick={() => { resetEventForm(); setEditingEvent(null); setShowEventModal(true); }}>
              Add Event
            </Button>
          </div>

          <div className={styles.eventsList}>
            {sortedEvents.map((event, index) => (
              <div
                key={event.id}
                className={`${styles.eventCard} ${dragIndex === index ? styles.eventCardDragging : ''}`}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null) handleEventReorder(dragIndex, index);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
              >
                <div className={styles.eventDrag} title="Drag to reorder"><GripVertical size={16} /></div>
                <div className={styles.eventColor} style={{ background: event.event_color }} />
                <div className={styles.eventInfo} onClick={() => openEditEvent(event)}>
                  <div className={styles.eventMeta}>
                    <span className={styles.eventYear}>{event.year || '—'}</span>
                    {event.is_featured && <span className={styles.featured}>Featured</span>}
                  </div>
                  <h3>{event.title_en}</h3>
                  {event.title_ar && <p className={styles.eventAr} dir="rtl">{event.title_ar}</p>}
                </div>
                <div className={styles.eventMedia}>
                  <label className={styles.uploadBtn}>
                    <Upload size={16} />
                    <input type="file" multiple hidden accept="image/*,video/*,application/pdf,audio/*" onChange={(e) => handleFileUpload(e, event.id)} />
                  </label>
                  <span className={styles.mediaCount}>
                    {(event.images?.length || 0) + (event.videos?.length || 0) + (event.documents?.length || 0) + (event.audios?.length || 0)} media
                  </span>
                </div>
                <button
                  className={styles.deleteEvent}
                  onClick={() => { if (confirm('Delete event?')) deleteEventMutation.mutate(event.id); }}
                >
                  <Trash2 size={16} />
                </button>
                <button
                  className={styles.copyEventLink}
                  title="Duplicate event"
                  onClick={() => duplicateEventMutation.mutate(event.id)}
                >
                  <CopyPlus size={14} />
                </button>
                <button
                  className={styles.copyEventLink}
                  title="Copy event link"
                  onClick={() => copyToClipboard(`${publicUrl}?event=${event.id}`, `event-${event.id}`)}
                >
                  {copiedField === `event-${event.id}` ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            ))}
            {sortedEvents.length === 0 && (
              <div className={styles.emptyEvents}>
                <p>No events yet. Add your first timeline event.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className={styles.settingsSection}>
          <h2 className={styles.sectionTitle}>Company Departments</h2>
          <p className={styles.sectionHint}>
            Create departments to group team members and showcase company work with photos and videos.
            Assign events to departments for the Departments view.
          </p>
          <div className={styles.formGrid}>
            <Input label="Department (English)" value={deptForm.name_en}
              onChange={(e) => setDeptForm({ ...deptForm, name_en: e.target.value })} />
            <Input label="Department (Arabic)" value={deptForm.name_ar} dir="rtl"
              onChange={(e) => setDeptForm({ ...deptForm, name_ar: e.target.value })} />
            <div className={styles.colorField}>
              <label>Color</label>
              <input type="color" value={deptForm.color}
                onChange={(e) => setDeptForm({ ...deptForm, color: e.target.value })} />
            </div>
            <div className={`${styles.fieldCell} ${styles.deptActions}`}>
              <Button
                className={styles.btnFull}
                onClick={() => createCategoryMutation.mutate(deptForm)}
                loading={createCategoryMutation.isPending}
                disabled={!deptForm.name_en}
                icon={<Plus size={18} />}
              >
                Add Department
              </Button>
            </div>
          </div>

          {project.categories?.map((cat) => {
            const deptMedia = [...(cat.images || []), ...(cat.videos || [])];
            const eventCount = project.events?.filter((e) => e.category_id === cat.id).length || 0;
            const descPreview = cat.description_en || cat.description_ar;

            return (
              <div key={cat.id} className={styles.deptCard}>
                <div className={styles.deptCardHeader}>
                  <div className={styles.eventColor} style={{ background: cat.color, height: 'auto', alignSelf: 'stretch' }} />
                  <div className={styles.eventInfo}>
                    <h3>{cat.name_en}</h3>
                    {cat.name_ar && <p className={`${styles.eventAr} font-ar`} dir="rtl">{cat.name_ar}</p>}
                    {descPreview && (
                      <p className={styles.deptPreview}>
                        {(cat.description_en || cat.description_ar || '').slice(0, 120)}
                        {(cat.description_en || cat.description_ar || '').length > 120 ? '…' : ''}
                      </p>
                    )}
                    <span className={styles.mediaCount}>
                      {eventCount} events · {deptMedia.length} photos/videos
                    </span>
                  </div>
                  <div className={styles.deptCardActions}>
                    <button
                      type="button"
                      className={styles.copyEventLink}
                      title="Copy department link"
                      onClick={() =>
                        copyToClipboard(
                          `${publicUrl}?view=departments&dept=${cat.id}`,
                          `dept-${cat.id}`
                        )
                      }
                    >
                      {copiedField === `dept-${cat.id}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    <button
                      type="button"
                      className={styles.editDeptBtn}
                      onClick={() => openEditDept(cat)}
                      title="Edit department"
                    >
                      <Pencil size={16} />
                      <span>Edit Department</span>
                    </button>
                    <button
                      className={styles.deleteEvent}
                      onClick={() => { if (confirm('Delete department?')) deleteCategoryMutation.mutate(cat.id); }}
                      aria-label="Delete department"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {(!project.categories || project.categories.length === 0) && (
            <div className={styles.emptyEvents}>
              <p>No departments yet. Add departments like Engineering, Design, HR, etc.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'media' && (
        <div className={styles.settingsSection}>
          <h2 className={styles.sectionTitle}>Media Library</h2>
          <p className={styles.sectionHint}>
            All photos, videos, documents, and audio files across events and departments.
          </p>
          {allMedia.length === 0 ? (
            <div className={styles.emptyEvents}>
              <p>No media uploaded yet. Add files from the Events or Departments tabs.</p>
            </div>
          ) : (
            <div className={styles.mediaGrid}>
              {allMedia.map(({ media, source }) => (
                <div key={media.id} className={styles.mediaThumb}>
                  {media.media_type === 'image' ? (
                    <img src={resolveMediaUrl(media.thumbnail_url || media.file_url)} alt={media.original_name} />
                  ) : (
                    <span className={styles.mediaType}>{media.media_type}</span>
                  )}
                  <span className={styles.mediaType} title={source}>
                    {media.original_name.length > 18
                      ? `${media.original_name.slice(0, 16)}…`
                      : media.original_name}
                  </span>
                  <button
                    type="button"
                    className={styles.deleteMedia}
                    aria-label="Delete media"
                    onClick={() => {
                      if (confirm(`Delete "${media.original_name}"?`)) {
                        deleteMediaMutation.mutate(media.id, {
                          onSuccess: () => showToast('Media deleted.'),
                        });
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className={styles.settingsSection}>
          <div className={styles.formGrid}>
            <Input label="Title (English)" defaultValue={project.title_en}
              onBlur={(e) => updateProjectMutation.mutate({ title_en: e.target.value })} />
            <Input label="Title (Arabic)" defaultValue={project.title_ar} dir="rtl"
              onBlur={(e) => updateProjectMutation.mutate({ title_ar: e.target.value })} />
            <Input label="Company Name" defaultValue={project.company_name}
              onBlur={(e) => updateProjectMutation.mutate({ company_name: e.target.value })} />
            <Input label="URL Slug" defaultValue={project.slug}
              onBlur={(e) => updateProjectMutation.mutate({ slug: e.target.value })} />
            <Select label="Layout Style" options={layoutOptions} value={project.layout_style}
              onChange={(e) => updateProjectMutation.mutate({ layout_style: e.target.value as LayoutStyle })} />
            <Textarea label="Description (English)" defaultValue={project.description_en}
              onBlur={(e) => updateProjectMutation.mutate({ description_en: e.target.value })} />
            <Textarea label="Description (Arabic)" defaultValue={project.description_ar} dir="rtl"
              onBlur={(e) => updateProjectMutation.mutate({ description_ar: e.target.value })} />
          </div>

          <h3 className={styles.sectionTitle}>Company Branding</h3>
          <p className={styles.sectionHint}>
            Upload your company logo — it appears on the preview page. Cover image is used for splash and social sharing.
          </p>
          <div className={styles.brandingGrid}>
            <div className={styles.brandingCard}>
              <label className={styles.brandingLabel}>Company Logo</label>
              <div className={styles.brandingPreview}>
                {project.company_logo_url ? (
                  <img src={resolveMediaUrl(project.company_logo_url)} alt="Company logo" />
                ) : (
                  <span className={styles.brandingPlaceholder}>No logo uploaded</span>
                )}
              </div>
              <label className={styles.uploadLabel}>
                <Upload size={16} /> Upload Logo
                <input type="file" hidden accept="image/*" onChange={(e) => handleProjectImageUpload(e, 'company_logo_url')} />
              </label>
              {project.company_logo_url && (
                <>
                  <p className={styles.uploadSuccessNote}>Logo active on preview page</p>
                  <button
                    type="button"
                    className={styles.removeBrandBtn}
                    onClick={() => updateProjectMutation.mutate({ company_logo_url: null })}
                  >
                    Remove Logo
                  </button>
                </>
              )}
            </div>
            <div className={styles.brandingCard}>
              <label className={styles.brandingLabel}>Cover Image</label>
              <div className={styles.brandingPreview}>
                {project.cover_image_url ? (
                  <img src={resolveMediaUrl(project.cover_image_url)} alt="Cover" />
                ) : (
                  <span className={styles.brandingPlaceholder}>No cover uploaded</span>
                )}
              </div>
              <label className={styles.uploadLabel}>
                <Upload size={16} /> Upload Cover
                <input type="file" hidden accept="image/*,video/*" onChange={(e) => handleProjectImageUpload(e, 'cover_image_url')} />
              </label>
              {project.cover_image_url && (
                <button
                  type="button"
                  className={styles.removeBrandBtn}
                  onClick={() => updateProjectMutation.mutate({ cover_image_url: null })}
                >
                  Remove Cover
                </button>
              )}
            </div>
          </div>

          <h3 className={styles.sectionTitle}>Presentation Settings</h3>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={project.settings?.autoplay_enabled}
                onChange={(e) => updateSettingsMutation.mutate({ autoplay_enabled: e.target.checked })} />
              Enable Autoplay
            </label>
            <Input label="Autoplay Interval (ms)" type="number" defaultValue={project.settings?.autoplay_interval_ms}
              onBlur={(e) => updateSettingsMutation.mutate({ autoplay_interval_ms: parseInt(e.target.value) })} />
            <Select label="Default Language" options={[{ value: 'en', label: 'English' }, { value: 'ar', label: 'Arabic' }]}
              value={project.settings?.default_language || 'en'}
              onChange={(e) => updateSettingsMutation.mutate({ default_language: e.target.value })} />
            <label className={styles.checkbox}>
              <input type="checkbox" checked={project.settings?.show_shutter_branding ?? true}
                onChange={(e) => updateSettingsMutation.mutate({ show_shutter_branding: e.target.checked })} />
              Show Shutter Studio Branding
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.featured_carousel_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ featured_carousel_enabled: e.target.checked })}
              />
              Show Featured Events carousel
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.highlights_reel_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ highlights_reel_enabled: e.target.checked })}
              />
              Show Work Highlights reel
            </label>
          </div>

          <h3 className={styles.sectionTitle}>Pre-publish Checklist</h3>
          <PublishChecklist project={project} />

          <h3 className={styles.sectionTitle}>Scheduled Publish</h3>
          <p className={styles.sectionHint}>
            Set a date and time to publish automatically. The timeline goes live when someone visits the public URL after that time.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.datetimeLabel}>
              Publish at
              <input
                type="datetime-local"
                className={styles.datetimeInput}
                value={toDatetimeLocalValue(project.settings?.scheduled_publish_at)}
                disabled={project.status === 'published'}
                onChange={(e) => {
                  const v = e.target.value;
                  updateSettingsMutation.mutate({
                    scheduled_publish_at: v ? new Date(v).toISOString() : null,
                  });
                }}
              />
            </label>
            {project.settings?.scheduled_publish_at && project.status === 'draft' && (
              <p className={styles.sectionHint}>
                Will publish on {new Date(project.settings.scheduled_publish_at).toLocaleString()}
              </p>
            )}
          </div>

          <h3 className={styles.sectionTitle}>Backup</h3>
          <p className={styles.sectionHint}>
            Export this project as JSON for backup or migration. Use Import on the dashboard to restore.
          </p>
          <div className={styles.backupActions}>
            <Button
              variant="secondary"
              icon={<Download size={18} />}
              onClick={handleExport}
              loading={exporting}
            >
              Export Project
            </Button>
            <Button
              variant="secondary"
              icon={<CopyPlus size={18} />}
              onClick={() => {
                if (window.confirm('Duplicate this entire project with all events and media?')) {
                  duplicateProjectMutation.mutate();
                }
              }}
              loading={duplicateProjectMutation.isPending}
            >
              Duplicate Project
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'marketing' && (
        <div className={styles.settingsSection}>
          <h2 className={styles.sectionTitle}>Share &amp; Embed</h2>
          <p className={styles.sectionHint}>
            Share your timeline on websites, social media, exhibitions, and print materials.
          </p>

          <div className={styles.shareGrid}>
            <div className={styles.shareBox}>
              <label>Public URL</label>
              <div className={styles.copyRow}>
                <input readOnly value={publicUrl} className={styles.copyInput} />
                <button type="button" className={styles.copyBtn} onClick={() => copyToClipboard(publicUrl, 'url')}>
                  {copiedField === 'url' ? <Check size={16} /> : <Copy size={16} />}
                </button>
                <a href={publicUrl} target="_blank" rel="noreferrer" className={styles.copyBtn} aria-label="Open timeline">
                  <ExternalLink size={16} />
                </a>
              </div>
            </div>

            <div className={styles.shareBox}>
              <label>Client Review Status</label>
              <p className={styles.sectionHint}>
                Shown to clients on the preview link so they know where review stands.
              </p>
              <Select
                label="Approval status"
                options={[
                  { value: '', label: 'Not set' },
                  { value: 'awaiting', label: 'Awaiting feedback' },
                  { value: 'changes_requested', label: 'Changes requested' },
                  { value: 'approved', label: 'Approved for publish' },
                ]}
                value={project.settings?.client_approval_status || ''}
                onChange={(e) =>
                  updateSettingsMutation.mutate({
                    client_approval_status: (e.target.value || null) as ClientApprovalStatus | null,
                  })
                }
              />
            </div>

            <div className={styles.shareBox}>
              <label>Client Review Link</label>
              <p className={styles.sectionHint}>
                Share a private preview link with clients before publishing. Works without login.
              </p>
              <div className={styles.copyRow}>
                <input readOnly value={clientReviewUrl} className={styles.copyInput} />
                <button
                  type="button"
                  className={styles.copyBtn}
                  onClick={() => copyToClipboard(clientReviewUrl, 'review')}
                >
                  {copiedField === 'review' ? <Check size={16} /> : <Copy size={16} />}
                </button>
                <a
                  href={clientReviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.copyBtn}
                  aria-label="Open client review"
                >
                  <ExternalLink size={16} />
                </a>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw size={16} />}
                loading={regeneratePreviewMutation.isPending}
                onClick={() => {
                  if (window.confirm('Regenerate the client review link? Old links and QR codes will stop working.')) {
                    regeneratePreviewMutation.mutate();
                  }
                }}
              >
                Regenerate Review Link
              </Button>
            </div>

            <div className={styles.shareBox}>
              <label>Client Feedback QR Code</label>
              <p className={styles.sectionHint}>
                Clients scan this QR code with their phone to submit feedback — approve, request changes, or comment.
                Print it for meetings, booths, or share digitally.
              </p>
              {feedbackUrl ? (
                <>
                  <div className={styles.copyRow}>
                    <input readOnly value={feedbackUrl} className={styles.copyInput} />
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => copyToClipboard(feedbackUrl, 'feedback')}
                    >
                      {copiedField === 'feedback' ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                    <a
                      href={feedbackUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.copyBtn}
                      aria-label="Open feedback form"
                    >
                      <ExternalLink size={16} />
                    </a>
                  </div>
                  <div className={styles.qrWrap}>
                    <img src={feedbackQrUrl} alt="Feedback QR code" width={200} height={200} />
                    <p className={styles.qrHint}>Scan to open the feedback form on any device</p>
                  </div>
                </>
              ) : (
                <p className={styles.sectionHint}>Save the project to generate a feedback link.</p>
              )}
            </div>

            <div className={styles.shareBox}>
              <label>QR Code (Public Timeline)</label>
              <div className={styles.qrWrap}>
                <img src={qrUrl} alt={`QR code for ${project.slug}`} width={200} height={200} />
                <p className={styles.qrHint}>Scan at events, booths, or on printed materials</p>
              </div>
            </div>

            <div className={`${styles.shareBox} ${styles.embedBox}`}>
              <label>Embed Code (Full Timeline)</label>
              <textarea readOnly value={embedCode} className={styles.embedCode} rows={4} />
              <Button
                variant="secondary"
                size="sm"
                icon={copiedField === 'embed' ? <Check size={16} /> : <Copy size={16} />}
                onClick={() => copyToClipboard(embedCode, 'embed')}
              >
                {copiedField === 'embed' ? 'Copied' : 'Copy Embed Code'}
              </Button>
            </div>

            <div className={`${styles.shareBox} ${styles.embedBox}`}>
              <label>Embed Highlights Carousel</label>
              <p className={styles.sectionHint}>Featured events carousel only — for client websites.</p>
              <textarea readOnly value={carouselEmbedCode} className={styles.embedCode} rows={3} />
              <Button
                variant="secondary"
                size="sm"
                icon={copiedField === 'embed-carousel' ? <Check size={16} /> : <Copy size={16} />}
                onClick={() => copyToClipboard(carouselEmbedCode, 'embed-carousel')}
              >
                {copiedField === 'embed-carousel' ? 'Copied' : 'Copy Carousel Embed'}
              </Button>
            </div>

            <div className={`${styles.shareBox} ${styles.embedBox}`}>
              <label>Embed Work Highlights Reel</label>
              <p className={styles.sectionHint}>Auto-playing media reel only — for portfolios and landing pages.</p>
              <textarea readOnly value={reelEmbedCode} className={styles.embedCode} rows={3} />
              <Button
                variant="secondary"
                size="sm"
                icon={copiedField === 'embed-reel' ? <Check size={16} /> : <Copy size={16} />}
                onClick={() => copyToClipboard(reelEmbedCode, 'embed-reel')}
              >
                {copiedField === 'embed-reel' ? 'Copied' : 'Copy Reel Embed'}
              </Button>
            </div>

            <div className={styles.shareBox}>
              <label>Brochure PDF</label>
              <p className={styles.sectionHint}>
                Export all events as a printable PDF for decks, handouts, and sales materials.
              </p>
              <Button
                variant="secondary"
                icon={<FileDown size={18} />}
                onClick={() => downloadBrochurePdf(project)}
              >
                Download Brochure PDF
              </Button>
            </div>

            <div className={styles.shareBox}>
              <label>Social Reel export (max 60 seconds)</label>
              <p className={styles.sectionHint}>
                Generate a branded reel from your best photos — portrait (9:16) for mobile/TikTok/Stories,
                landscape (16:9) for web/LinkedIn/YouTube. Duration stays within 60 seconds.
              </p>
              <div className={styles.analyticsActions}>
                <Button
                  variant="secondary"
                  icon={<Video size={18} />}
                  loading={reelExporting && reelOrientation === 'portrait'}
                  onClick={() => handleSocialReelExport('portrait')}
                >
                  {reelExporting && reelOrientation === 'portrait'
                    ? `Portrait ${reelProgress}%`
                    : 'Export Portrait (9:16)'}
                </Button>
                <Button
                  variant="secondary"
                  icon={<Video size={18} />}
                  loading={reelExporting && reelOrientation === 'landscape'}
                  onClick={() => handleSocialReelExport('landscape')}
                >
                  {reelExporting && reelOrientation === 'landscape'
                    ? `Landscape ${reelProgress}%`
                    : 'Export Landscape (16:9)'}
                </Button>
              </div>
            </div>
          </div>

          <h3 className={styles.sectionTitle}>Live Visitor Counter</h3>
          <p className={styles.sectionHint}>
            Show real visitor numbers on the public timeline — great for exhibitions, booths, and events.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.visitor_counter_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ visitor_counter_enabled: e.target.checked })}
              />
              Show live visitor counter on public timeline
            </label>
            <div />
            <Input
              label="Event context (English)"
              placeholder="at Gitex 2026"
              defaultValue={project.settings?.visitor_counter_context_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ visitor_counter_context_en: e.target.value || null })}
            />
            <Input
              label="Event context (Arabic)"
              placeholder="في جيتكس 2026"
              defaultValue={project.settings?.visitor_counter_context_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ visitor_counter_context_ar: e.target.value || null })}
            />
            <Input
              label="Starting offset (optional)"
              type="number"
              min={0}
              defaultValue={String(project.settings?.visitor_counter_offset ?? 0)}
              onBlur={(e) =>
                updateSettingsMutation.mutate({
                  visitor_counter_offset: Math.max(0, parseInt(e.target.value, 10) || 0),
                })
              }
            />
            <div className={styles.fieldCell}>
              <p className={styles.sectionHint}>
                <Users size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Current page views: {analytics?.page_views ?? '—'} (plus any offset you set)
              </p>
            </div>
          </div>

          <h3 className={styles.sectionTitle}>Engagement Features</h3>
          <p className={styles.sectionHint}>
            Optional wow features for exhibitions and client presentations — each toggles independently.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.impact_totals_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ impact_totals_enabled: e.target.checked })}
              />
              Impact totals banner (sums event impact stats)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.on_this_day_enabled !== false}
                onChange={(e) => updateSettingsMutation.mutate({ on_this_day_enabled: e.target.checked })}
              />
              &quot;On this day in history&quot; highlight
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.feedback_ticker_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ feedback_ticker_enabled: e.target.checked })}
              />
              Live visitor feedback ticker (approved quotes)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.sponsor_spotlight_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ sponsor_spotlight_enabled: e.target.checked })}
              />
              Sponsor spotlight card
            </label>
          </div>

          <div className={styles.shareBox} style={{ marginTop: '1rem' }}>
            <label>Boardroom presenter mode</label>
            <p className={styles.sectionHint}>
              Open this link on a tablet — speaker notes sync with the main timeline on the big screen.
              Add speaker notes per event in the Events tab.
            </p>
            <div className={styles.copyRow}>
              <input readOnly value={presenterModeUrl} className={styles.copyInput} />
              <button type="button" className={styles.copyBtn} onClick={() => copyToClipboard(presenterModeUrl, 'presenter')}>
                {copiedField === 'presenter' ? <Check size={16} /> : <Copy size={16} />}
              </button>
              <a href={presenterModeUrl} target="_blank" rel="noreferrer" className={styles.copyBtn} aria-label="Open presenter mode">
                <ExternalLink size={16} />
              </a>
            </div>
          </div>

          {project.settings?.sponsor_spotlight_enabled && (
            <div className={styles.shareBox} style={{ marginTop: '1rem' }}>
              <label>Sponsors</label>
              <p className={styles.sectionHint}>Logo URL can be /uploads/... from your media library.</p>
              {sponsors.length > 0 && (
                <ul className={styles.sponsorList}>
                  {sponsors.map((s) => (
                    <li key={s.id}>
                      <span>{s.name}</span>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => saveSponsors(sponsors.filter((x) => x.id !== s.id))}
                        aria-label={`Remove ${s.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.formGrid}>
                <Input label="Sponsor name" value={sponsorDraft.name}
                  onChange={(e) => setSponsorDraft({ ...sponsorDraft, name: e.target.value })} />
                <Input label="Logo URL" value={sponsorDraft.logo_url}
                  onChange={(e) => setSponsorDraft({ ...sponsorDraft, logo_url: e.target.value })} />
                <Input label="Tagline (English)" value={sponsorDraft.tagline_en}
                  onChange={(e) => setSponsorDraft({ ...sponsorDraft, tagline_en: e.target.value })} />
                <Input label="Tagline (Arabic)" value={sponsorDraft.tagline_ar} dir="rtl"
                  onChange={(e) => setSponsorDraft({ ...sponsorDraft, tagline_ar: e.target.value })} />
                <Input label="Website URL (optional)" value={sponsorDraft.url}
                  onChange={(e) => setSponsorDraft({ ...sponsorDraft, url: e.target.value })} />
              </div>
              <Button variant="secondary" size="sm" icon={<Plus size={16} />} onClick={addSponsor}>
                Add sponsor
              </Button>
            </div>
          )}

          <h3 className={styles.sectionTitle}>Phase 3 — Personalization & Insights</h3>
          <p className={styles.sectionHint}>
            Welcome cards, audience paths, favorites recap, in-app 60s reel, and dwell analytics.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.welcome_card_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ welcome_card_enabled: e.target.checked })}
              />
              Personalized welcome card (fullscreen after intro)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.audience_paths_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ audience_paths_enabled: e.target.checked })}
              />
              Choose-your-path personas on welcome card
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.favorites_recap_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ favorites_recap_enabled: e.target.checked })}
              />
              Favorites email recap (save hearted moments)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.in_app_reel_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ in_app_reel_enabled: e.target.checked })}
              />
              In-app 60s journey reel (portrait & landscape)
            </label>
          </div>
          <p className={styles.sectionHint} style={{ marginTop: '0.5rem' }}>
            Personalize links: <code>{publicUrl}?name=Ahmed</code> — optional audience path JSON in settings API.
          </p>

          <h3 className={styles.sectionTitle}>Premium Features</h3>
          <p className={styles.sectionHint}>
            Advanced exhibition and client-delight features — each toggles independently.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.access_password_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ access_password_enabled: e.target.checked })}
              />
              VIP access gate (password required)
            </label>
            <Input
              label="Access password"
              type="password"
              defaultValue={project.settings?.access_password || ''}
              placeholder="VIP code"
              onBlur={(e) => updateSettingsMutation.mutate({ access_password: e.target.value || null })}
            />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.anniversary_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ anniversary_enabled: e.target.checked })}
              />
              Anniversary countdown banner
            </label>
            <Input
              label="Anniversary date"
              type="date"
              defaultValue={project.settings?.anniversary_date?.slice(0, 10) || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ anniversary_date: e.target.value || null })}
            />
            <Input
              label="Anniversary label (English)"
              defaultValue={project.settings?.anniversary_label_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ anniversary_label_en: e.target.value || null })}
            />
            <Input
              label="Anniversary label (Arabic)"
              defaultValue={project.settings?.anniversary_label_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ anniversary_label_ar: e.target.value || null })}
            />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.daily_highlight_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ daily_highlight_enabled: e.target.checked })}
              />
              Highlight of the day (rotates daily)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.photo_wall_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ photo_wall_enabled: e.target.checked })}
              />
              Live visitor photo wall
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.soundscapes_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ soundscapes_enabled: e.target.checked })}
              />
              Ambient soundscape toggle
            </label>
            <Input
              label="Ambient audio URL"
              defaultValue={project.settings?.soundscape_url || ''}
              placeholder="/uploads/... or https://..."
              onBlur={(e) => updateSettingsMutation.mutate({ soundscape_url: e.target.value || null })}
            />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.sponsor_counter_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ sponsor_counter_enabled: e.target.checked })}
              />
              Show sponsor name on visitor counter
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.sponsor_interstitial_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ sponsor_interstitial_enabled: e.target.checked })}
              />
              Sponsor interstitial between events
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.finale_lead_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ finale_lead_enabled: e.target.checked })}
              />
              Finale lead CTA (second button on journey complete)
            </label>
            <Input
              label="Finale lead URL"
              defaultValue={project.settings?.finale_lead_url || ''}
              placeholder="https://..."
              onBlur={(e) => updateSettingsMutation.mutate({ finale_lead_url: e.target.value || null })}
            />
            <Input
              label="Finale lead text (English)"
              defaultValue={project.settings?.finale_lead_text_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ finale_lead_text_en: e.target.value || null })}
            />
            <Input
              label="Finale lead text (Arabic)"
              defaultValue={project.settings?.finale_lead_text_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ finale_lead_text_ar: e.target.value || null })}
            />
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.offline_cache_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ offline_cache_enabled: e.target.checked })}
              />
              Offline cache (service worker for timeline assets)
            </label>
          </div>

          <div className={styles.shareBox} style={{ marginTop: '1rem' }}>
            <label>Multi-screen display mode</label>
            <p className={styles.sectionHint}>
              Use on secondary screens — shows events only, no header or chrome. Pair with presenter mode on the main screen.
            </p>
            <div className={styles.copyRow}>
              <input readOnly value={displayModeUrl} className={styles.copyInput} />
              <button type="button" className={styles.copyBtn} onClick={() => copyToClipboard(displayModeUrl, 'display')}>
                {copiedField === 'display' ? <Check size={16} /> : <Copy size={16} />}
              </button>
              <a href={displayModeUrl} target="_blank" rel="noreferrer" className={styles.copyBtn} aria-label="Open display mode">
                <ExternalLink size={16} />
              </a>
            </div>
          </div>

          {project.settings?.photo_wall_enabled && (
            <div className={styles.shareBox} style={{ marginTop: '1rem' }}>
              <label>Visitor photo moderation</label>
              <p className={styles.sectionHint}>Approve photos before they appear on the live wall.</p>
              {visitorPhotos.length === 0 ? (
                <p className={styles.sectionHint}>No visitor photos yet.</p>
              ) : (
                <ul className={styles.sponsorList}>
                  {visitorPhotos.map((photo) => (
                    <li key={photo.id}>
                      <img
                        src={resolveMediaUrl(photo.file_url)}
                        alt=""
                        width={48}
                        height={48}
                        style={{ objectFit: 'cover', borderRadius: 6 }}
                      />
                      <span>{photo.status}</span>
                      {photo.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => updateVisitorPhotoMutation.mutate({ photoId: photo.id, status: 'approved' })}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => updateVisitorPhotoMutation.mutate({ photoId: photo.id, status: 'rejected' })}
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <h3 className={styles.sectionTitle}>CEO Welcome Video</h3>
          <p className={styles.sectionHint}>
            Plays after the splash screen (or first if splash is off). Enable the checkbox and pick a video — both are required.
          </p>
          {welcomeVideoActive ? (
            <p className={styles.uploadSuccessNote}>Active — welcome video will play on the public timeline.</p>
          ) : project.settings?.welcome_video_url ? (
            <p className={styles.sectionHint} style={{ color: 'var(--ss-warning, #e8a838)' }}>
              Video selected but not enabled — check &quot;Enable CEO / founder welcome video&quot; below.
            </p>
          ) : null}
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.welcome_video_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ welcome_video_enabled: e.target.checked })}
              />
              Enable CEO / founder welcome video
            </label>
            <div className={styles.fieldCell}>
              <Button
                variant="secondary"
                size="sm"
                icon={<Eye size={16} />}
                onClick={() => window.open(welcomeVideoPreviewUrl, '_blank')}
                disabled={!project.settings?.welcome_video_url}
              >
                Preview Welcome Video
              </Button>
            </div>
            <Select
              label="Pick uploaded video"
              options={welcomeVideoOptions}
              value={project.settings?.welcome_video_url || ''}
              onChange={(e) => {
                const url = e.target.value || null;
                updateSettingsMutation.mutate({
                  welcome_video_url: url,
                  welcome_video_enabled: Boolean(url),
                });
              }}
            />
            <Input
              key={`welcome-url-${project.settings?.welcome_video_url || 'empty'}`}
              label="Video URL"
              defaultValue={project.settings?.welcome_video_url || ''}
              placeholder="/uploads/... or https://..."
              onBlur={(e) => {
                const url = e.target.value.trim() || null;
                updateSettingsMutation.mutate({
                  welcome_video_url: url,
                  ...(url ? { welcome_video_enabled: true } : {}),
                });
              }}
            />
            <Input
              label="Welcome title (English)"
              defaultValue={project.settings?.welcome_video_title_en || ''}
              placeholder="A message from our CEO"
              onBlur={(e) => updateSettingsMutation.mutate({ welcome_video_title_en: e.target.value || null })}
            />
            <Input
              label="Welcome title (Arabic)"
              defaultValue={project.settings?.welcome_video_title_ar || ''}
              dir="rtl"
              placeholder="رسالة من الرئيس التنفيذي"
              onBlur={(e) => updateSettingsMutation.mutate({ welcome_video_title_ar: e.target.value || null })}
            />
            <Input
              label="Skip button (English)"
              defaultValue={project.settings?.welcome_video_skip_en || 'Skip'}
              onBlur={(e) => updateSettingsMutation.mutate({ welcome_video_skip_en: e.target.value || null })}
            />
            <Input
              label="Skip button (Arabic)"
              defaultValue={project.settings?.welcome_video_skip_ar || 'تخطي'}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ welcome_video_skip_ar: e.target.value || null })}
            />
          </div>

          <h3 className={styles.sectionTitle}>Intro Splash Screen</h3>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.splash_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ splash_enabled: e.target.checked })}
              />
              Enable intro splash before timeline
            </label>
            <div />
            <Input
              label="Splash Title (English)"
              defaultValue={project.settings?.splash_title_en || ''}
              placeholder={project.title_en}
              onBlur={(e) => updateSettingsMutation.mutate({ splash_title_en: e.target.value || null })}
            />
            <Input
              label="Splash Title (Arabic)"
              defaultValue={project.settings?.splash_title_ar || ''}
              dir="rtl"
              placeholder={project.title_ar}
              onBlur={(e) => updateSettingsMutation.mutate({ splash_title_ar: e.target.value || null })}
            />
            <Textarea
              label="Splash Subtitle (English)"
              defaultValue={project.settings?.splash_subtitle_en || ''}
              placeholder={project.description_en}
              onBlur={(e) => updateSettingsMutation.mutate({ splash_subtitle_en: e.target.value || null })}
            />
            <Textarea
              label="Splash Subtitle (Arabic)"
              defaultValue={project.settings?.splash_subtitle_ar || ''}
              dir="rtl"
              placeholder={project.description_ar}
              onBlur={(e) => updateSettingsMutation.mutate({ splash_subtitle_ar: e.target.value || null })}
            />
            <Input
              label="Button Text (English)"
              defaultValue={project.settings?.splash_button_en || 'Start Journey'}
              onBlur={(e) => updateSettingsMutation.mutate({ splash_button_en: e.target.value || null })}
            />
            <Input
              label="Button Text (Arabic)"
              defaultValue={project.settings?.splash_button_ar || 'ابدأ الرحلة'}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ splash_button_ar: e.target.value || null })}
            />
          </div>

          <h3 className={styles.sectionTitle}>Call-to-Action Button</h3>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.cta_enabled ?? false}
                onChange={(e) => updateSettingsMutation.mutate({ cta_enabled: e.target.checked })}
              />
              Show floating CTA on public timeline
            </label>
            <div />
            <Input
              label="CTA Text (English)"
              defaultValue={project.settings?.cta_text_en || ''}
              placeholder="Contact Us"
              onBlur={(e) => updateSettingsMutation.mutate({ cta_text_en: e.target.value || null })}
            />
            <Input
              label="CTA Text (Arabic)"
              defaultValue={project.settings?.cta_text_ar || ''}
              dir="rtl"
              placeholder="تواصل معنا"
              onBlur={(e) => updateSettingsMutation.mutate({ cta_text_ar: e.target.value || null })}
            />
            <Input
              label="CTA Link URL"
              defaultValue={project.settings?.cta_url || ''}
              placeholder="https://yourcompany.com/contact"
              onBlur={(e) => updateSettingsMutation.mutate({ cta_url: e.target.value || null })}
            />
          </div>

          <h3 className={styles.sectionTitle}>Journey Finale Screen</h3>
          <p className={styles.sectionHint}>
            Shown once when visitors reach the last event — a branded thank-you with optional CTA.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={project.settings?.finale_enabled !== false}
                onChange={(e) => updateSettingsMutation.mutate({ finale_enabled: e.target.checked })}
              />
              Show finale screen on last event
            </label>
            <div />
            <Input
              label="Finale Title (English)"
              defaultValue={project.settings?.finale_title_en || ''}
              placeholder="Thank you for exploring our journey"
              onBlur={(e) => updateSettingsMutation.mutate({ finale_title_en: e.target.value || null })}
            />
            <Input
              label="Finale Title (Arabic)"
              defaultValue={project.settings?.finale_title_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ finale_title_ar: e.target.value || null })}
            />
            <Textarea
              label="Finale Message (English)"
              defaultValue={project.settings?.finale_message_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ finale_message_en: e.target.value || null })}
            />
            <Textarea
              label="Finale Message (Arabic)"
              defaultValue={project.settings?.finale_message_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ finale_message_ar: e.target.value || null })}
            />
          </div>

          <h3 className={styles.sectionTitle}>SEO &amp; Social Preview</h3>
          <div className={styles.formGrid}>
            <Input
              label="SEO Title (English)"
              defaultValue={project.settings?.seo_title_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ seo_title_en: e.target.value || null })}
            />
            <Input
              label="SEO Title (Arabic)"
              defaultValue={project.settings?.seo_title_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ seo_title_ar: e.target.value || null })}
            />
            <Textarea
              label="SEO Description (English)"
              defaultValue={project.settings?.seo_description_en || ''}
              onBlur={(e) => updateSettingsMutation.mutate({ seo_description_en: e.target.value || null })}
            />
            <Textarea
              label="SEO Description (Arabic)"
              defaultValue={project.settings?.seo_description_ar || ''}
              dir="rtl"
              onBlur={(e) => updateSettingsMutation.mutate({ seo_description_ar: e.target.value || null })}
            />
            <Input
              label="Social Preview Image URL"
              defaultValue={project.settings?.seo_og_image_url || ''}
              placeholder="Uses project cover if empty"
              onBlur={(e) => updateSettingsMutation.mutate({ seo_og_image_url: e.target.value || null })}
            />
            {project.cover_image_url && (
              <div className={styles.fieldCell}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateSettingsMutation.mutate({ seo_og_image_url: project.cover_image_url })}
                >
                  Use Project Cover as Social Image
                </Button>
              </div>
            )}
          </div>

          <h3 className={styles.sectionTitle}>Analytics</h3>
          {analytics ? (
            <>
              <div className={styles.analyticsActions}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={16} />}
                  onClick={() =>
                    downloadAnalyticsReport(
                      project,
                      analytics,
                      topEvents.map(({ event, count }) => ({
                        title: event!.title_en,
                        count,
                      }))
                    )
                  }
                >
                  Download PDF Report
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={16} />}
                  onClick={() =>
                    downloadClientImpactReport(
                      project,
                      analytics,
                      topEvents.map(({ event, count }) => ({
                        title: event!.title_en,
                        count,
                      })),
                      (clientFeedback || [])
                        .filter((f) => f.status === 'approved')
                        .map((f) => ({ reviewer_name: f.reviewer_name, comment: f.comment }))
                    )
                  }
                >
                  Client Impact Report
                </Button>
              </div>
              <div className={styles.analyticsGrid}>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.page_views}</span>
                  <span className={styles.statLabel}>Page Views</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.splash_starts}</span>
                  <span className={styles.statLabel}>Splash Starts</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.cta_clicks}</span>
                  <span className={styles.statLabel}>CTA Clicks</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.lead_clicks ?? 0}</span>
                  <span className={styles.statLabel}>Lead Clicks</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.share_clicks ?? 0}</span>
                  <span className={styles.statLabel}>Event Shares</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.favorite_recap_count ?? 0}</span>
                  <span className={styles.statLabel}>Favorite Recaps</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.language_en}</span>
                  <span className={styles.statLabel}>EN Switches</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{analytics.language_ar}</span>
                  <span className={styles.statLabel}>AR Switches</span>
                </div>
              </div>
              {topEvents.length > 0 && (
                <div className={styles.topEvents}>
                  <h4>Most Viewed Events</h4>
                  <ul>
                    {topEvents.map(({ event, count }) => (
                      <li key={event!.id}>
                        <span>{event!.title_en}</span>
                        <span className={styles.statLabel}>{count} views</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <EventHeatmap project={project} analytics={analytics} />
            </>
          ) : (
            <p className={styles.sectionHint}>Loading analytics…</p>
          )}
        </div>
      )}

      {activeTab === 'feedbacks' && (
        <div className={styles.settingsSection}>
          <h2 className={styles.sectionTitle}>Client Feedbacks</h2>
          <p className={styles.sectionHint}>
            Feedback submitted via the Feedback QR code (Marketing tab) appears here.
            Share the QR with clients during review — they do not need an account.
          </p>

          {feedbackUrl && (
            <div className={styles.feedbackQrSummary}>
              <img src={feedbackQrUrl} alt="Feedback QR" width={120} height={120} />
              <div>
                <p className={styles.sectionHint}>
                  <strong>Feedback link</strong> — copy or re-open from Marketing tab.
                </p>
                <div className={styles.copyRow}>
                  <input readOnly value={feedbackUrl} className={styles.copyInput} />
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() => copyToClipboard(feedbackUrl, 'feedback-tab')}
                  >
                    {copiedField === 'feedback-tab' ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {clientFeedback && clientFeedback.length > 0 ? (
            <ul className={styles.feedbackList}>
              {clientFeedback.map((fb) => {
                const eventTitle = fb.event_id
                  ? project.events?.find((e) => e.id === fb.event_id)?.title_en
                  : null;
                return (
                  <li key={fb.id} className={styles.feedbackItem}>
                    <div className={styles.feedbackMeta}>
                      <strong>{fb.reviewer_name}</strong>
                      <span className={`${styles.feedbackStatus} ${styles[`fb_${fb.status}`]}`}>
                        {fb.status === 'approved'
                          ? 'Approved'
                          : fb.status === 'needs_changes'
                            ? 'Needs changes'
                            : 'Comment'}
                      </span>
                      <time>{new Date(fb.created_at).toLocaleString()}</time>
                    </div>
                    {eventTitle && <p className={styles.feedbackEvent}>Re: {eventTitle}</p>}
                    {fb.media_label && (
                      <p className={styles.feedbackEvent}>Media: {fb.media_label}</p>
                    )}
                    <p className={styles.feedbackComment}>{fb.comment}</p>
                    <button
                      type="button"
                      className={styles.feedbackDelete}
                      onClick={() => {
                        if (confirm('Delete this feedback?')) deleteFeedbackMutation.mutate(fb.id);
                      }}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={styles.emptyEvents}>
              <MessageSquare size={32} style={{ opacity: 0.4, marginBottom: '0.5rem' }} />
              <p>No feedback yet. Share the Feedback QR code from the Marketing tab with your client.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'theme' && project.theme && (
        <div className={styles.themeSection}>
          <div className={styles.formGrid}>
            {(['primary_color', 'secondary_color', 'background_color', 'text_color', 'accent_color'] as const).map((key) => (
              <div key={key} className={styles.colorField}>
                <label>{key.replace('_', ' ')}</label>
                <div className={styles.colorInput}>
                  <input type="color" value={project.theme![key]}
                    onChange={(e) => updateThemeMutation.mutate({ [key]: e.target.value })} />
                  <span>{project.theme![key]}</span>
                </div>
              </div>
            ))}
            <Input label="Font (English)" defaultValue={project.theme.font_family_en}
              onBlur={(e) => updateThemeMutation.mutate({ font_family_en: e.target.value })} />
            <Input label="Font (Arabic)" defaultValue={project.theme.font_family_ar}
              onBlur={(e) => updateThemeMutation.mutate({ font_family_ar: e.target.value })} />
            <Select label="Animation Style"
              options={[
                { value: 'smooth', label: 'Smooth' },
                { value: 'fade', label: 'Fade' },
                { value: 'slide', label: 'Slide' },
                { value: 'zoom', label: 'Zoom' },
                { value: 'none', label: 'None' },
              ]}
              value={project.theme.animation_style}
              onChange={(e) => updateThemeMutation.mutate({ animation_style: e.target.value })}
            />
          </div>
          <div className={styles.themePreview} style={{
            background: project.theme.background_color,
            color: project.theme.text_color,
            '--preview-primary': project.theme.primary_color,
            '--preview-accent': project.theme.accent_color,
          } as React.CSSProperties}>
            <h3 style={{ color: project.theme.accent_color }}>Theme Preview</h3>
            <p>This is how your timeline will look with the current theme settings.</p>
            <button style={{ background: project.theme.primary_color, color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px' }}>
              Sample Button
            </button>
          </div>
        </div>
      )}

      <Modal
        isOpen={showDeptModal}
        onClose={() => { setShowDeptModal(false); setEditingDept(null); }}
        title="Edit Department"
        size="lg"
      >
        <div className={styles.eventForm}>
          <div className={styles.formGrid}>
            <Input
              label="Department Name (English)"
              value={deptEditForm.name_en}
              onChange={(e) => setDeptEditForm({ ...deptEditForm, name_en: e.target.value })}
            />
            <Input
              label="Department Name (Arabic)"
              value={deptEditForm.name_ar}
              dir="rtl"
              onChange={(e) => setDeptEditForm({ ...deptEditForm, name_ar: e.target.value })}
            />
            <Textarea
              label="Description (English)"
              value={deptEditForm.description_en}
              onChange={(e) => setDeptEditForm({ ...deptEditForm, description_en: e.target.value })}
              placeholder="Describe what this department does and showcase its work…"
            />
            <Textarea
              label="Description (Arabic)"
              value={deptEditForm.description_ar}
              dir="rtl"
              onChange={(e) => setDeptEditForm({ ...deptEditForm, description_ar: e.target.value })}
              placeholder="وصف القسم وأعماله…"
            />
            <div className={styles.colorField}>
              <label>Department Color</label>
              <input
                type="color"
                value={deptEditForm.color}
                onChange={(e) => setDeptEditForm({ ...deptEditForm, color: e.target.value })}
              />
            </div>
          </div>

          {editingDept && (
            <div className={styles.mediaUpload}>
              <h4>Department Photos &amp; Videos</h4>
              <p className={styles.sectionHint}>
                Upload images and videos that represent this department&apos;s work. They appear on the Departments preview page.
              </p>
              <label className={styles.dropZone}>
                <Upload size={24} />
                <span>Drop files or click to upload photos &amp; videos</span>
                <span className={styles.dropHint}>Images and videos for this department</span>
                <input
                  type="file"
                  multiple
                  hidden
                  accept="image/*,video/*"
                  onChange={(e) => handleCategoryFileUpload(e, editingDept.id)}
                />
              </label>
              {editingDeptMedia.length > 0 && (
                <div className={styles.mediaGrid}>
                  {editingDeptMedia.map((m) => (
                    <div key={m.id} className={styles.mediaThumb}>
                      {m.media_type === 'image' ? (
                        <img src={resolveMediaUrl(m.thumbnail_url || m.file_url)} alt={m.original_name} loading="lazy" />
                      ) : (
                        <video
                          className={styles.videoPreview}
                          src={resolveMediaUrl(m.file_url)}
                          muted
                          playsInline
                          preload="metadata"
                        />
                      )}
                      <span className={styles.mediaName}>{m.original_name}</span>
                      <button
                        type="button"
                        className={styles.deleteMedia}
                        onClick={() => {
                          if (confirm('Remove this file?')) deleteMediaMutation.mutate(m.id);
                        }}
                        aria-label="Delete media"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <Button
            onClick={handleSaveDept}
            loading={updateCategoryMutation.isPending}
            disabled={!deptEditForm.name_en}
            icon={<Save size={18} />}
          >
            Save Department
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={showEventModal}
        onClose={() => { setShowEventModal(false); setEditingEvent(null); }}
        title={editingEvent ? 'Edit Event' : 'Add Event'}
        size="lg"
      >
        <div className={styles.eventForm}>
          <div className={styles.formGrid}>
            <Input label="Title (English)" value={eventForm.title_en}
              onChange={(e) => setEventForm({ ...eventForm, title_en: e.target.value })} />
            <Input label="Title (Arabic)" value={eventForm.title_ar} dir="rtl"
              onChange={(e) => setEventForm({ ...eventForm, title_ar: e.target.value })} />
            <Textarea label="Description (English)" value={eventForm.description_en}
              onChange={(e) => setEventForm({ ...eventForm, description_en: e.target.value })} />
            <Textarea label="Description (Arabic)" value={eventForm.description_ar} dir="rtl"
              onChange={(e) => setEventForm({ ...eventForm, description_ar: e.target.value })} />
            <Input label="Year" type="number" value={eventForm.year}
              onChange={(e) => setEventForm({ ...eventForm, year: e.target.value })} />
            <Input label="Full Date" type="date" value={eventForm.full_date}
              onChange={(e) => setEventForm({ ...eventForm, full_date: e.target.value })} />
            <Select label="Department" options={departmentOptions} value={eventForm.category_id}
              onChange={(e) => setEventForm({ ...eventForm, category_id: e.target.value })} />
            <div className={styles.colorField}>
              <label>Event Color</label>
              <input type="color" value={eventForm.event_color}
                onChange={(e) => setEventForm({ ...eventForm, event_color: e.target.value })} />
            </div>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={eventForm.is_featured}
                onChange={(e) => setEventForm({ ...eventForm, is_featured: e.target.checked })} />
              Featured Event
            </label>
            <Input label="Impact stat (e.g. 2M)" value={eventForm.stat_value}
              onChange={(e) => setEventForm({ ...eventForm, stat_value: e.target.value })}
              placeholder="2M" />
            <Input label="Stat label (English)" value={eventForm.stat_label_en}
              onChange={(e) => setEventForm({ ...eventForm, stat_label_en: e.target.value })}
              placeholder="Users worldwide" />
            <Input label="Stat label (Arabic)" value={eventForm.stat_label_ar} dir="rtl"
              onChange={(e) => setEventForm({ ...eventForm, stat_label_ar: e.target.value })}
              placeholder="مستخدم حول العالم" />
            <Textarea label="Speaker notes (English)" value={eventForm.speaker_notes_en}
              onChange={(e) => setEventForm({ ...eventForm, speaker_notes_en: e.target.value })}
              placeholder="Talking points for boardroom presenter mode..." rows={3} />
            <Textarea label="Speaker notes (Arabic)" value={eventForm.speaker_notes_ar} dir="rtl"
              onChange={(e) => setEventForm({ ...eventForm, speaker_notes_ar: e.target.value })}
              placeholder="ملاحظات للمقدم..." rows={3} />
            <Input
              label="360° virtual tour URL"
              value={eventForm.virtual_tour_url}
              onChange={(e) => setEventForm({ ...eventForm, virtual_tour_url: e.target.value })}
              placeholder="https://... or Matterport link"
            />
            <Input
              label="Audio story URL"
              value={eventForm.audio_story_url}
              onChange={(e) => setEventForm({ ...eventForm, audio_story_url: e.target.value })}
              placeholder="/uploads/...mp3 or podcast link"
            />
          </div>

          {editingEvent && (editingEvent.images?.length || 0) >= 2 && (
            <div className={styles.compareSection}>
              <h4>Before / After slider</h4>
              <p className={styles.sectionHint}>
                Optional comparison slider for this event (uses two uploaded images).
              </p>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={eventForm.compare_enabled}
                  onChange={(e) => setEventForm({ ...eventForm, compare_enabled: e.target.checked })}
                />
                Enable before/after slider
              </label>
              {eventForm.compare_enabled && (
                <div className={styles.formGrid}>
                  <Select
                    label="Before image"
                    options={[
                      { value: '', label: 'Select image' },
                      ...(editingEvent.images || []).map((img) => ({
                        value: img.id,
                        label: img.original_name || img.id.slice(0, 8),
                      })),
                    ]}
                    value={eventForm.compare_before_media_id}
                    onChange={(e) => setEventForm({ ...eventForm, compare_before_media_id: e.target.value })}
                  />
                  <Select
                    label="After image"
                    options={[
                      { value: '', label: 'Select image' },
                      ...(editingEvent.images || []).map((img) => ({
                        value: img.id,
                        label: img.original_name || img.id.slice(0, 8),
                      })),
                    ]}
                    value={eventForm.compare_after_media_id}
                    onChange={(e) => setEventForm({ ...eventForm, compare_after_media_id: e.target.value })}
                  />
                </div>
              )}
            </div>
          )}

          {editingEvent && (
            <div className={styles.mediaUpload}>
              <h4>Upload Media</h4>
              <label className={styles.dropZone}>
                <Upload size={24} />
                <span>Drop files or click to upload</span>
                <span className={styles.dropHint}>Images, Videos, PDFs, Audio</span>
                <input type="file" multiple hidden
                  accept="image/*,video/*,application/pdf,audio/*"
                  onChange={(e) => handleFileUpload(e, editingEvent.id)} />
              </label>
              <div className={styles.mediaGrid}>
                {[...(editingEvent.images || []), ...(editingEvent.videos || []), ...(editingEvent.documents || []), ...(editingEvent.audios || [])].map((m) => (
                  <div key={m.id} className={styles.mediaThumb}>
                    {m.media_type === 'image' ? (
                      <img src={resolveMediaUrl(m.thumbnail_url || m.file_url)} alt={m.original_name} loading="lazy" />
                    ) : (
                      <span className={styles.mediaType}>{m.media_type}</span>
                    )}
                    <span className={styles.mediaName}>{m.original_name}</span>
                    <label className={styles.clientDlCheck}>
                      <input
                        type="checkbox"
                        checked={Boolean(m.client_downloadable)}
                        onChange={(e) =>
                          updateMediaMutation.mutate({
                            mediaId: m.id,
                            client_downloadable: e.target.checked,
                          })
                        }
                      />
                      Client can download (preview)
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button onClick={handleSaveEvent} loading={createEventMutation.isPending || updateEventMutation.isPending}
            disabled={!eventForm.title_en} icon={<Save size={18} />}>
            {editingEvent ? 'Update Event' : 'Create Event'}
          </Button>
        </div>
      </Modal>
      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
