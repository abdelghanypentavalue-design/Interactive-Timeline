import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Plus, Search, Copy, ExternalLink, Trash2, Eye, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import type { Project, ProjectTemplateId } from '../../types';
import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newProject, setNewProject] = useState({
    title_en: '',
    company_name: '',
    title_ar: '',
    template_id: 'blank' as ProjectTemplateId,
  });
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects', debouncedSearch],
    queryFn: () => api.projects.list(debouncedSearch || undefined),
    placeholderData: keepPreviousData,
  });

  const { data: templates } = useQuery({
    queryKey: ['project-templates'],
    queryFn: () => api.projects.listTemplates(),
  });

  const createMutation = useMutation({
    mutationFn: () => api.projects.create(newProject),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowCreate(false);
      navigate(`/admin/projects/${project.id}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.projects.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => api.projects.duplicate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  const importMutation = useMutation({
    mutationFn: (bundle: { version?: number; project?: import('../../types').ProjectFull }) =>
      api.projects.import(bundle),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate(`/admin/projects/${project.id}`);
    },
  });

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = JSON.parse(text);
      importMutation.mutate(bundle);
    } catch {
      alert('Invalid export file. Please upload a JSON file exported from Shutter Studio.');
    }
    e.target.value = '';
  };

  if (isLoading && projects === undefined) return <LoadingSpinner />;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Timeline Projects</h1>
          <p>Manage interactive timelines for your clients</p>
        </div>
        <div className={styles.headerActions}>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImportFile}
          />
          <Button
            variant="secondary"
            icon={<Upload size={18} />}
            onClick={() => importInputRef.current?.click()}
            loading={importMutation.isPending}
          >
            Import Project
          </Button>
          <Button icon={<Plus size={18} />} onClick={() => setShowCreate(true)}>
            New Project
          </Button>
        </div>
      </header>

      <div className={styles.searchBar}>
        <Search size={18} className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      {projects && projects.length === 0 ? (
        <div className={styles.empty}>
          <h2>No projects yet</h2>
          <p>Create your first interactive timeline project</p>
          <Button icon={<Plus size={18} />} onClick={() => setShowCreate(true)}>
            Create Project
          </Button>
        </div>
      ) : (
        <div className={styles.grid}>
          {projects?.map((project: Project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={() => navigate(`/admin/projects/${project.id}`)}
              onDelete={() => {
                if (confirm('Delete this project? This cannot be undone.')) {
                  deleteMutation.mutate(project.id);
                }
              }}
              onDuplicate={() => duplicateMutation.mutate(project.id)}
              onPreview={() => window.open(`/timeline/${project.slug}?preview=1`, '_blank')}
            />
          ))}
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Project">
        <div className={styles.createForm}>
          <Input
            label="Project Title (English)"
            value={newProject.title_en}
            onChange={(e) => setNewProject({ ...newProject, title_en: e.target.value })}
          />
          <Input
            label="Project Title (Arabic)"
            value={newProject.title_ar}
            onChange={(e) => setNewProject({ ...newProject, title_ar: e.target.value })}
            dir="rtl"
          />
          <Input
            label="Company Name"
            value={newProject.company_name}
            onChange={(e) => setNewProject({ ...newProject, company_name: e.target.value })}
          />
          <div className={styles.templatePicker}>
            <label className={styles.templateLabel}>Project Template</label>
            <div className={styles.templateGrid}>
              {(templates || [
                { id: 'blank', name: 'Blank', description: 'Empty timeline', layout_style: 'horizontal' },
              ]).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`${styles.templateCard} ${newProject.template_id === tpl.id ? styles.templateActive : ''}`}
                  onClick={() => setNewProject({ ...newProject, template_id: tpl.id as ProjectTemplateId })}
                >
                  <strong>{tpl.name}</strong>
                  <span>{tpl.description}</span>
                  <em>{tpl.layout_style}</em>
                </button>
              ))}
            </div>
          </div>
          <Button
            onClick={() => createMutation.mutate()}
            loading={createMutation.isPending}
            disabled={!newProject.title_en || !newProject.company_name}
          >
            Create Project
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ProjectCard({
  project,
  onEdit,
  onDelete,
  onDuplicate,
  onPreview,
}: {
  project: Project;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onPreview: () => void;
}) {
  return (
    <div className={styles.card} onClick={onEdit}>
      <div className={styles.cardHeader}>
        <span className={`${styles.status} ${styles[project.status]}`}>
          {project.status}
        </span>
        <span className={styles.eventCount}>{project.event_count || 0} events</span>
      </div>
      <h3>{project.title_en}</h3>
      <p className={styles.company}>{project.company_name}</p>
      <p className={styles.slug}>/timeline/{project.slug}</p>
      <div className={styles.cardActions} onClick={(e) => e.stopPropagation()}>
        <button onClick={onPreview} title="Preview"><Eye size={16} /></button>
        <button onClick={onDuplicate} title="Duplicate"><Copy size={16} /></button>
        <button onClick={() => {
          navigator.clipboard.writeText(`${window.location.origin}/timeline/${project.slug}`);
        }} title="Copy URL"><ExternalLink size={16} /></button>
        <button onClick={onDelete} title="Delete" className={styles.deleteBtn}><Trash2 size={16} /></button>
      </div>
    </div>
  );
}
