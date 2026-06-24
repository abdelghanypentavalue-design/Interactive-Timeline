import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Save, Eye, Globe, GlobeLock, Plus, Trash2, Upload,
  Settings, Palette, GripVertical, Building2, Megaphone, Copy, Check, ExternalLink,
} from 'lucide-react';
import { api } from '../../lib/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { LAYOUT_LABELS, type TimelineEvent, type LayoutStyle } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import AdminToast, { type ToastMessage } from '../../components/ui/AdminToast';
import styles from './ProjectEditorPage.module.css';

type Tab = 'events' | 'departments' | 'settings' | 'marketing' | 'theme';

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
  });
  const [deptForm, setDeptForm] = useState({ name_en: '', name_ar: '', color: '#6B3FA0' });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [previewEventId, setPreviewEventId] = useState('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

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
    mutationFn: ({ file, eventId }: { file: File; eventId?: string }) =>
      api.media.upload(id!, file, eventId),
    onSuccess: (_data, { file }) => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast(`"${file.name}" uploaded successfully! It is now visible on the preview.`);
    },
    onError: (err: Error, { file }) => {
      showToast(`Failed to upload "${file.name}": ${err.message}`, 'error');
    },
  });

  const uploadCategoryMutation = useMutation({
    mutationFn: ({ file, categoryId }: { file: File; categoryId: string }) =>
      api.media.uploadToCategory(id!, categoryId, file),
    onSuccess: (_data, { file }) => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      showToast(`"${file.name}" added to department successfully! Visible on preview.`);
    },
    onError: (err: Error, { file }) => {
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

  const reorderEventsMutation = useMutation({
    mutationFn: (items: { id: string; sort_order: number }[]) => api.events.reorder(id!, items),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const uploadProjectImageMutation = useMutation({
    mutationFn: async ({ file, field }: { file: File; field: 'cover_image_url' | 'company_logo_url' }) => {
      const media = await api.media.upload(id!, file);
      return { field, url: media.file_url, fileName: file.name };
    },
    onSuccess: ({ field, url, fileName }) => {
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
      showToast(`Failed to upload "${file.name}": ${err.message}`, 'error');
    },
  });

  const { data: analytics } = useQuery({
    queryKey: ['analytics', id],
    queryFn: () => api.projects.getAnalytics(id!),
    enabled: !!id && activeTab === 'marketing',
  });

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const resetEventForm = () => {
    setEventForm({
      title_en: '', title_ar: '', description_en: '', description_ar: '',
      year: '', full_date: '', event_color: '#6B3FA0', is_featured: false, tag_ids: [], category_id: '',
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
    });
    setShowEventModal(true);
  };

  const handleSaveEvent = () => {
    const data = {
      ...eventForm,
      year: eventForm.year ? parseInt(eventForm.year) : null,
      full_date: eventForm.full_date || null,
      category_id: eventForm.category_id || null,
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

  if (isLoading || !project) return <LoadingSpinner />;

  const openPreview = () => {
    const params = new URLSearchParams({ preview: '1' });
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
  const embedCode = `<iframe src="${publicUrl}" width="100%" height="640" style="border:0;border-radius:12px" allowfullscreen loading="lazy" title="${project.title_en}"></iframe>`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(publicUrl)}`;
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
            <Button icon={<Globe size={18} />} onClick={() => publishMutation.mutate()}>
              Publish
            </Button>
          ) : (
            <Button variant="secondary" icon={<GlobeLock size={18} />} onClick={() => unpublishMutation.mutate()}>
              Unpublish
            </Button>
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

            return (
              <div key={cat.id} className={styles.deptCard}>
                <div className={styles.deptCardHeader}>
                  <div className={styles.eventColor} style={{ background: cat.color, height: 'auto', alignSelf: 'stretch' }} />
                  <div className={styles.eventInfo}>
                    <h3>{cat.name_en}</h3>
                    {cat.name_ar && <p className={`${styles.eventAr} font-ar`} dir="rtl">{cat.name_ar}</p>}
                    <span className={styles.mediaCount}>
                      {eventCount} events · {deptMedia.length} media
                    </span>
                  </div>
                  <button
                    className={styles.deleteEvent}
                    onClick={() => { if (confirm('Delete department?')) deleteCategoryMutation.mutate(cat.id); }}
                    aria-label="Delete department"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className={styles.deptCardBody}>
                  <Textarea
                    label="Description (English)"
                    defaultValue={cat.description_en || ''}
                    onBlur={(e) => updateCategoryMutation.mutate({
                      categoryId: cat.id,
                      data: { description_en: e.target.value },
                    })}
                  />
                  <Textarea
                    label="Description (Arabic)"
                    defaultValue={cat.description_ar || ''}
                    dir="rtl"
                    onBlur={(e) => updateCategoryMutation.mutate({
                      categoryId: cat.id,
                      data: { description_ar: e.target.value },
                    })}
                  />
                </div>

                <div className={styles.deptMediaSection}>
                  <h4>Company Work — Photos &amp; Videos</h4>
                  <label className={styles.dropZone}>
                    <Upload size={24} />
                    <span>Drop files or click to upload photos &amp; videos</span>
                    <span className={styles.dropHint}>Images and videos for this department&apos;s showcase</span>
                    <input
                      type="file"
                      multiple
                      hidden
                      accept="image/*,video/*"
                      onChange={(e) => handleCategoryFileUpload(e, cat.id)}
                    />
                  </label>
                  {deptMedia.length > 0 && (
                    <div className={styles.mediaGrid}>
                      {deptMedia.map((m) => (
                        <div key={m.id} className={styles.mediaThumb}>
                          {m.media_type === 'image' ? (
                            <img src={resolveMediaUrl(m.thumbnail_url || m.file_url)} alt={m.original_name} loading="lazy" />
                          ) : (
                            <span className={styles.mediaType}>{m.media_type}</span>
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
              <label>QR Code</label>
              <div className={styles.qrWrap}>
                <img src={qrUrl} alt={`QR code for ${project.slug}`} width={200} height={200} />
                <p className={styles.qrHint}>Scan at events, booths, or on printed materials</p>
              </div>
            </div>

            <div className={`${styles.shareBox} ${styles.embedBox}`}>
              <label>Embed Code</label>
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
            </>
          ) : (
            <p className={styles.sectionHint}>Loading analytics…</p>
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
          </div>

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
