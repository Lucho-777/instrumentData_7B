"use client";

import {
  ArrowDownUp,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Gauge,
  ImagePlus,
  LoaderCircle,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Instrument,
  InstrumentInput,
  instrumentSchema,
  instrumentTypes,
} from "@/lib/instruments";

const emptyInstrument: InstrumentInput = {
  person_name: "",
  instrument_name: "",
  instrument_type: "Altímetro",
  part_number: "",
  serial_number: "",
  photo_url: null,
};

const typeIcons: Record<string, typeof Gauge> = {
  Altímetro: Gauge,
  Motor: Settings2,
  Servo: Settings2,
  GPS: MapPin,
  Otro: CircleHelp,
};

async function responseError(response: Response) {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error ?? "Ocurrió un error inesperado. Intentá nuevamente.";
}

export function InstrumentManager() {
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");
  const [sortNewest, setSortNewest] = useState(true);
  const [editing, setEditing] = useState<Instrument | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Instrument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);

  async function requestInstruments() {
    const response = await fetch("/api/instruments", { cache: "no-store" });
    if (!response.ok) throw new Error(await responseError(response));
    return (await response.json()) as Instrument[];
  }

  async function loadInstruments() {
    setLoading(true);
    setLoadError("");
    try {
      setInstruments(await requestInstruments());
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "No se pudo cargar el inventario.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void requestInstruments()
      .then((items) => {
        if (active) setInstruments(items);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "No se pudo cargar el inventario.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !(target instanceof HTMLElement && target.closest("input, textarea, select"))
      ) {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  const filteredInstruments = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    const result = instruments.filter((instrument) => {
      const matchesType = filter === "Todos" || instrument.instrument_type === filter;
      const matchesSearch =
        !term ||
        [
          instrument.person_name,
          instrument.instrument_name,
          instrument.part_number,
          instrument.serial_number,
          instrument.instrument_type,
        ].some((value) => value.toLocaleLowerCase("es").includes(term));
      return matchesType && matchesSearch;
    });

    return sortNewest
      ? result
      : result.sort((first, second) =>
          first.instrument_name.localeCompare(second.instrument_name, "es"),
        );
  }, [filter, instruments, search, sortNewest]);

  const typesInStock = new Set(instruments.map((item) => item.instrument_type)).size;

  function openForm(instrument?: Instrument) {
    setEditing(instrument ?? null);
    setFormError("");
    setFormOpen(true);
  }

  async function saveInstrument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      const formData = new FormData(event.currentTarget);
      const photoFile = formData.get("photo");
      let photoUrl = editing?.photo_url ?? null;

      if (photoFile instanceof File && photoFile.size > 0) {
        const uploadData = new FormData();
        uploadData.set("file", photoFile);
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        if (!uploadResponse.ok) throw new Error(await responseError(uploadResponse));
        const upload = (await uploadResponse.json()) as { url: string };
        photoUrl = upload.url;
      }

      const input = instrumentSchema.safeParse({
        person_name: String(formData.get("person_name") ?? ""),
        instrument_name: String(formData.get("instrument_name") ?? ""),
        instrument_type: String(formData.get("instrument_type") ?? ""),
        part_number: String(formData.get("part_number") ?? ""),
        serial_number: String(formData.get("serial_number") ?? ""),
        photo_url: photoUrl,
      });
      if (!input.success) {
        throw new Error(input.error.issues[0]?.message ?? "Revisá los datos ingresados.");
      }

      const response = await fetch(
        editing ? `/api/instruments/${editing.id}` : "/api/instruments",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input.data),
        },
      );
      if (!response.ok) throw new Error(await responseError(response));

      setFormOpen(false);
      setEditing(null);
      setNotice(editing ? "Instrumento actualizado correctamente." : "Instrumento agregado al inventario.");
      await loadInstruments();
      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "No se pudo guardar el instrumento.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeInstrument() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/instruments/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(await responseError(response));
      setInstruments((current) =>
        current.filter((instrument) => instrument.id !== deleteTarget.id),
      );
      setNotice("Instrumento eliminado.");
      setDeleteTarget(null);
      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "No se pudo eliminar el instrumento.",
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="AeroInventario, inicio">
          <span className="brand-mark"><Gauge size={22} strokeWidth={2.2} /></span>
          <span className="brand-name">aero<span>inventario</span></span>
        </Link>
        <div className="sidebar-rule" />
        <span className="nav-caption">ESPACIO DE TRABAJO</span>
        <a className="nav-item active" href="#inventario">
          <ClipboardList size={18} />
          <span>Inventario</span>
          <span className="nav-count">{instruments.length}</span>
        </a>
        <div className="sidebar-note">
          <span className="note-icon"><ShieldCheck size={17} /></span>
          <div>
            <strong>Registro seguro</strong>
            <p>Identificá cada pieza con sus datos y fotografía.</p>
          </div>
        </div>
        <div className="sidebar-footer">
          <span className="status-dot" />
          <span>Panel de gestión</span>
        </div>
      </aside>

      <section className="main-panel" id="inventario">
        <header className="topbar">
          <div className="breadcrumb"><span>Espacio de trabajo</span><ArrowRight size={13} /><strong>Inventario</strong></div>
          <div className="topbar-right">
            <span className="live-indicator"><span className="status-dot" /> Sistema activo</span>
            <div className="user-avatar" aria-label="Usuario">AI</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> CONTROL DE EQUIPAMIENTO</div>
              <h1>Tu inventario,<br className="mobile-break" /> <span>bajo control.</span></h1>
              <p className="welcome-copy">Un registro claro y confiable para cada instrumento aeronáutico.</p>
            </div>
            <button className="primary-button add-button" onClick={() => openForm()}>
              <Plus size={18} strokeWidth={2.5} />
              Agregar instrumento
            </button>
          </section>

          <section className="stats-grid" aria-label="Resumen del inventario">
            <div className="stat-card stat-highlight">
              <div className="stat-top"><span className="stat-label">INSTRUMENTOS REGISTRADOS</span><span className="stat-icon"><ClipboardList size={17} /></span></div>
              <div className="stat-value">{instruments.length.toString().padStart(2, "0")}<span className="stat-unit"> unidades</span></div>
              <div className="stat-foot"><span className="mini-bar"><i /></span><span>En tu inventario</span></div>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span className="stat-label">TIPOS DE INSTRUMENTO</span><span className="stat-icon muted"><Settings2 size={17} /></span></div>
              <div className="stat-value">{typesInStock.toString().padStart(2, "0")}<span className="stat-unit"> categorías</span></div>
              <div className="stat-foot"><span className="foot-dot" /> Altímetros, motores, GPS y más</div>
            </div>
            <div className="stat-card stat-illustration">
              <div className="stat-top"><span className="stat-label">IDENTIFICACIÓN</span><span className="stat-icon muted"><ShieldCheck size={17} /></span></div>
              <div className="identification-copy">Cada número<br /><strong>cuenta.</strong></div>
              <span className="stat-description">Parte · serie · responsable</span>
              <div className="blueprint blueprint-one" /><div className="blueprint blueprint-two" />
            </div>
          </section>

          <section className="inventory-section">
            <div className="section-heading">
              <div>
                <div className="section-title-row"><h2>Instrumentos</h2><span className="result-count">{instruments.length}</span></div>
                <p>Todos los equipos registrados y su información.</p>
              </div>
              <button className="text-button" onClick={() => void loadInstruments()} disabled={loading}>
                <ArrowDownUp size={15} /> Actualizar
              </button>
            </div>

            <div className="toolbar">
              <label className="search-field">
                <Search size={17} />
                <input
                  ref={searchInput}
                  type="search"
                  placeholder="Buscar por nombre, serie o responsable..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <kbd>/</kbd>
              </label>
              <div className="filter-wrap">
                <Settings2 size={15} />
                <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filtrar por tipo">
                  <option>Todos</option>
                  {instrumentTypes.map((type) => <option key={type}>{type}</option>)}
                </select>
                <ChevronDown size={14} className="select-chevron" />
              </div>
              <button className="sort-button" onClick={() => setSortNewest((value) => !value)} title="Cambiar orden">
                <ArrowDownUp size={16} /><span>{sortNewest ? "Más recientes" : "Nombre A-Z"}</span>
              </button>
            </div>

            {loadError && (
              <div className="error-banner" role="alert">
                <CircleHelp size={17} />
                <div><strong>No se pudo conectar con el inventario.</strong><p>{loadError}</p></div>
                <button onClick={() => void loadInstruments()} aria-label="Reintentar"><ArrowDownUp size={16} /></button>
              </div>
            )}

            {loading ? (
              <div className="loading-state"><LoaderCircle className="spin" size={25} /><span>Cargando inventario...</span></div>
            ) : filteredInstruments.length ? (
              <div className="instrument-grid">
                {filteredInstruments.map((instrument, index) => (
                  <InstrumentCard
                    key={instrument.id}
                    instrument={instrument}
                    index={index}
                    onEdit={() => openForm(instrument)}
                    onDelete={() => setDeleteTarget(instrument)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon"><ImagePlus size={23} /></div>
                <h3>{search || filter !== "Todos" ? "No encontramos resultados" : "Tu inventario empieza acá"}</h3>
                <p>{search || filter !== "Todos" ? "Probá con otro término o cambiá el filtro." : "Agregá un instrumento para tener sus datos siempre a mano."}</p>
                {!search && filter === "Todos" && (
                  <button className="primary-button empty-button" onClick={() => openForm()}><Plus size={16} /> Agregar primer instrumento</button>
                )}
              </div>
            )}
          </section>

          <footer className="page-footer"><span>Hecho para cuidar cada detalle.</span><span className="footer-mark">AERO <i>·</i> INVENTARIO</span></footer>
        </div>
      </section>

      {notice && <div className="toast" role="status"><Check size={16} />{notice}</div>}

      {formOpen && (
        <InstrumentForm
          initial={editing}
          error={formError}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setFormOpen(false);
              setEditing(null);
            }
          }}
          onSubmit={saveInstrument}
        />
      )}

      {deleteTarget && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !deleting && setDeleteTarget(null)}>
          <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
            <button className="modal-close" onClick={() => setDeleteTarget(null)} aria-label="Cerrar"><X size={19} /></button>
            <div className="delete-icon"><Trash2 size={21} /></div>
            <h2 id="delete-title">¿Eliminar instrumento?</h2>
            <p>Se eliminará <strong>{deleteTarget.instrument_name}</strong> y ya no aparecerá en tu inventario. Esta acción no se puede deshacer.</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancelar</button>
              <button className="danger-button" onClick={() => void removeInstrument()} disabled={deleting}>
                {deleting ? <LoaderCircle className="spin" size={16} /> : <Trash2 size={16} />}
                Eliminar
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function InstrumentCard({
  instrument,
  index,
  onEdit,
  onDelete,
}: {
  instrument: Instrument;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const Icon = typeIcons[instrument.instrument_type] ?? CircleHelp;
  const date = new Date(instrument.created_at).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <article className="instrument-card" style={{ animationDelay: `${index * 45}ms` }}>
      <div className="card-image">
        {instrument.photo_url ? (
          <Image
            src={instrument.photo_url}
            alt={`Foto de ${instrument.instrument_name}`}
            fill
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
            className="instrument-photo"
            unoptimized
          />
        ) : (
          <div className="photo-placeholder"><Icon size={34} strokeWidth={1.4} /><span>Sin fotografía</span></div>
        )}
        <span className="type-badge"><Icon size={13} />{instrument.instrument_type}</span>
        <div className="card-actions">
          <button onClick={onEdit} aria-label={`Editar ${instrument.instrument_name}`} title="Editar"><Pencil size={15} /></button>
          <button onClick={onDelete} aria-label={`Eliminar ${instrument.instrument_name}`} title="Eliminar"><Trash2 size={15} /></button>
        </div>
      </div>
      <div className="card-content">
        <div className="card-title-row">
          <h3 title={instrument.instrument_name}>{instrument.instrument_name}</h3>
          <button className="more-button" onClick={onEdit} aria-label="Ver o editar instrumento"><MoreHorizontal size={19} /></button>
        </div>
        <div className="person-row"><span className="person-avatar">{instrument.person_name.trim().charAt(0).toUpperCase()}</span><span>{instrument.person_name}</span></div>
        <div className="card-divider" />
        <div className="serial-grid">
          <div><span>N.º DE PARTE</span><strong>{instrument.part_number}</strong></div>
          <div><span>N.º DE SERIE</span><strong>{instrument.serial_number}</strong></div>
        </div>
        <div className="card-footer"><span><span className="footer-status" /> Registrado</span><span>{date}</span></div>
      </div>
    </article>
  );
}

function InstrumentForm({
  initial,
  error,
  saving,
  onClose,
  onSubmit,
}: {
  initial: Instrument | null;
  error: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [photoPreview, setPhotoPreview] = useState(initial?.photo_url ?? "");
  const [selectedFile, setSelectedFile] = useState("");

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFile(file.name);
    setPhotoPreview(URL.createObjectURL(file));
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="dialog-header">
          <div><span className="dialog-kicker">{initial ? "EDITAR REGISTRO" : "NUEVO REGISTRO"}</span><h2 id="form-title">{initial ? "Actualizar instrumento" : "Agregar instrumento"}</h2><p>Completá la información para identificar el equipo.</p></div>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar" disabled={saving}><X size={19} /></button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-fields">
            <label className="field full-field">
              <span>Nombre de la persona <i>*</i></span>
              <input name="person_name" defaultValue={initial?.person_name} required maxLength={120} placeholder="Ej. María González" />
            </label>
            <label className="field">
              <span>Tipo de instrumento <i>*</i></span>
              <select name="instrument_type" defaultValue={initial?.instrument_type ?? emptyInstrument.instrument_type}>
                {instrumentTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Nombre del instrumento <i>*</i></span>
              <input name="instrument_name" defaultValue={initial?.instrument_name} required maxLength={160} placeholder="Ej. Garmin G5" />
            </label>
            <label className="field">
              <span>Número de parte <i>*</i></span>
              <input name="part_number" defaultValue={initial?.part_number} required maxLength={120} placeholder="Ej. 011-03809-00" />
            </label>
            <label className="field">
              <span>Número de serie <i>*</i></span>
              <input name="serial_number" defaultValue={initial?.serial_number} required maxLength={120} placeholder="Ej. SN-204891" />
            </label>
            <label className="field photo-field full-field">
              <span>Fotografía <small>JPG, PNG o WebP · máximo 5 MB</small></span>
              <span className={`upload-control ${photoPreview ? "has-preview" : ""}`}>
                <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} />
                {photoPreview ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoPreview} alt="Vista previa del instrumento" />
                    <span className="upload-copy"><Camera size={16} /><strong>{selectedFile || "Foto actual"}</strong><small>Elegí otra imagen para reemplazarla</small></span>
                  </>
                ) : (
                  <span className="upload-copy"><ImagePlus size={20} /><strong>Hacé clic para subir una imagen</strong><small>O arrastrá una foto del instrumento</small></span>
                )}
              </span>
            </label>
          </div>
          {error && <div className="form-error" role="alert"><CircleHelp size={16} />{error}</div>}
          <div className="dialog-actions form-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="submit" className="primary-button submit-button" disabled={saving}>
              {saving ? <LoaderCircle className="spin" size={16} /> : initial ? <Check size={16} /> : <Plus size={17} />}
              {saving ? "Guardando..." : initial ? "Guardar cambios" : "Guardar instrumento"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
