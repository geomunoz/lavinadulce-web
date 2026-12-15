import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DownloadCloud,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { DriveConfirmModal } from '../../components/admin/DriveConfirmModal';
import { GoogleSignInButton } from '../../components/admin/GoogleSignInButton';
import { useAuth } from '../../lib/auth-context';
import {
  DRIVE_FOLDER_MIME,
  DriveAuthError,
  createDriveFolder,
  deleteDriveFilePermanently,
  fetchDriveFileBlob,
  listDriveFiles,
  renameDriveFile,
  trashDriveFile,
  uploadFileToDrive,
  type DriveFileItem,
  type DriveFilterType,
} from '../../lib/google-drive';

type PendingConfirm =
  | { kind: 'create-folder'; folderName: string }
  | { kind: 'upload-file'; file: File }
  | { kind: 'backup-data'; filename: string }
  | { kind: 'rename'; item: DriveFileItem; nextName: string }
  | { kind: 'trash'; item: DriveFileItem }
  | { kind: 'delete'; item: DriveFileItem }
  | null;

function formatBytes(raw?: string): string {
  const bytes = Number(raw);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminDrivePage() {
  const {
    adminFetch,
    loading: authChecking,
    driveAccessToken,
    connectGoogleDrive,
    clearDriveToken,
  } = useAuth();

  const [connecting, setConnecting] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [filter, setFilter] = useState<DriveFilterType>('all');
  const [search, setSearch] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([
    { id: 'root', name: 'Mi unidad' },
  ]);

  const [newFolderInput, setNewFolderInput] = useState('');
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id ?? 'root';
  const currentFolderName = breadcrumbs[breadcrumbs.length - 1]?.name ?? 'Mi unidad';

  const loadFiles = useCallback(
    async (token: string) => {
      setLoadingFiles(true);
      setError(null);
      try {
        const list = await listDriveFiles(token, {
          folderId: currentFolderId,
          search,
          filter,
          pageSize: 60,
        });
        setFiles(list);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearDriveToken();
          setFiles([]);
          setError(err.message);
        } else {
          setError(
            err instanceof Error ? err.message : 'No se pudieron obtener los archivos de Drive.'
          );
        }
      } finally {
        setLoadingFiles(false);
      }
    },
    [currentFolderId, search, filter, clearDriveToken]
  );

  useEffect(() => {
    if (driveAccessToken) {
      void loadFiles(driveAccessToken);
    }
  }, [driveAccessToken, loadFiles]);

  async function handleConnectDrive() {
    setConnecting(true);
    setError(null);
    setNotice(null);
    try {
      const token = await connectGoogleDrive();
      if (token) {
        await loadFiles(token);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar la conexión con Google Drive.'
      );
    } finally {
      setConnecting(false);
    }
  }

  async function handleDownloadFile(item: DriveFileItem) {
    if (!driveAccessToken) return;
    setError(null);
    try {
      const blob = await fetchDriveFileBlob(driveAccessToken, item.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setFiles([]);
      }
      setError(err instanceof Error ? err.message : 'No se pudo descargar el archivo.');
    }
  }

  async function executeConfirmedAction() {
    if (!pendingConfirm || !driveAccessToken) return;
    setActionLoading(true);
    setError(null);
    setNotice(null);

    try {
      if (pendingConfirm.kind === 'create-folder') {
        const created = await createDriveFolder(
          driveAccessToken,
          pendingConfirm.folderName,
          currentFolderId
        );
        setShowNewFolderInput(false);
        setNewFolderInput('');
        setNotice(`Carpeta «${created.name}» creada en Google Drive.`);
      } else if (pendingConfirm.kind === 'upload-file') {
        const file = pendingConfirm.file;
        const uploaded = await uploadFileToDrive(
          driveAccessToken,
          file,
          file.name,
          file.type || 'application/octet-stream',
          currentFolderId
        );
        setNotice(`Archivo «${uploaded.name}» subido a Google Drive.`);
      } else if (pendingConfirm.kind === 'backup-data') {
        const [productsRes, categoriesRes, promotionsRes, quotesRes] = await Promise.all([
          adminFetch('/api/admin/products'),
          adminFetch('/api/admin/categories'),
          adminFetch('/api/admin/promotions'),
          adminFetch('/api/admin/quotes'),
        ]);
        if (!productsRes.ok || !categoriesRes.ok || !promotionsRes.ok || !quotesRes.ok) {
          throw new Error('No se pudieron recopilar los datos de LA VIÑA DULCE para el respaldo.');
        }
        const [products, categories, promotions, quotes] = await Promise.all([
          productsRes.json(),
          categoriesRes.json(),
          promotionsRes.json(),
          quotesRes.json(),
        ]);
        const snapshot = {
          exportedAt: new Date().toISOString(),
          bakery: 'PASTELERÍA LA VIÑA DULCE',
          categories,
          products,
          promotions,
          quotes,
        };
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
          type: 'application/json',
        });
        const uploaded = await uploadFileToDrive(
          driveAccessToken,
          blob,
          pendingConfirm.filename,
          'application/json',
          currentFolderId
        );
        setNotice(`Respaldo «${uploaded.name}» guardado en Google Drive.`);
      } else if (pendingConfirm.kind === 'rename') {
        if (!pendingConfirm.nextName.trim()) {
          throw new Error('Ingresa un nombre válido para el archivo.');
        }
        const renamed = await renameDriveFile(
          driveAccessToken,
          pendingConfirm.item.id,
          pendingConfirm.nextName
        );
        setNotice(`Renombrado a «${renamed.name}» en Google Drive.`);
      } else if (pendingConfirm.kind === 'trash') {
        await trashDriveFile(driveAccessToken, pendingConfirm.item.id);
        setNotice(`«${pendingConfirm.item.name}» movido a la papelera de Google Drive.`);
      } else if (pendingConfirm.kind === 'delete') {
        await deleteDriveFilePermanently(driveAccessToken, pendingConfirm.item.id);
        setNotice(`«${pendingConfirm.item.name}» eliminado permanentemente de Google Drive.`);
      }

      setPendingConfirm(null);
      await loadFiles(driveAccessToken);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setFiles([]);
        setPendingConfirm(null);
      }
      setError(err instanceof Error ? err.message : 'No se pudo completar la operación en Drive.');
    } finally {
      setActionLoading(false);
    }
  }

  const isCheckingAuth = authChecking;
  const needsAuth = !driveAccessToken;

  return (
    <AdminShell title="Google Drive">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl text-[#3D241C]">Google Drive</h1>
            <p className="text-sm text-[#6D5851] mt-1">
              Explora carpetas, administra fotografías y guarda respaldos del catálogo y
              cotizaciones directamente en tu unidad de Google Drive.
            </p>
          </div>
          {driveAccessToken && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const dateTag = new Date().toISOString().slice(0, 10);
                  setPendingConfirm({
                    kind: 'backup-data',
                    filename: `la-vina-dulce-respaldo-${dateTag}.json`,
                  });
                }}
                className="btn-brand-sky px-4 py-2.5 min-h-[42px] rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Guardar respaldo en Drive</span>
              </button>
              <button
                type="button"
                onClick={() => loadFiles(driveAccessToken)}
                disabled={loadingFiles}
                className="px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#F6F0EE] text-xs font-medium text-[#3D241C] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C] flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {needsAuth && (
              <GoogleSignInButton
                onClick={handleConnectDrive}
                disabled={connecting}
                label={connecting ? 'Conectando...' : 'Sign in with Google'}
              />
            )}
          </div>
        )}

        {notice && (
          <div className="p-4 rounded-xl bg-brand-wash border border-[#1DB5ED]/40 text-sm text-[#3D241C]">
            {notice}
          </div>
        )}

        {isCheckingAuth ? (
          <div className="h-64 rounded-2xl bg-white border border-[#C59B5F]/20 animate-pulse" />
        ) : needsAuth ? (
          <div className="bg-white rounded-2xl border border-[#C59B5F]/30 p-8 sm:p-12 text-center space-y-5 max-w-2xl">
            <div className="w-14 h-14 rounded-2xl bg-brand-wash border border-[#C59B5F]/25 flex items-center justify-center mx-auto">
              <HardDrive className="w-7 h-7 text-[#1DB5ED]" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-3xl text-[#3D241C]">
                Conecta tu cuenta de Google Drive
              </h2>
              <p className="text-sm text-[#59463F] leading-relaxed max-w-lg mx-auto">
                Al iniciar sesión con Google autorizas el acceso a <strong>Google Drive</strong> para
                explorar carpetas, importar fotografías de tus pasteles, crear carpetas, subir
                archivos y almacenar respaldos de LA VIÑA DULCE.
              </p>
            </div>
            <div className="pt-1 flex justify-center">
              <GoogleSignInButton
                onClick={handleConnectDrive}
                disabled={connecting}
                label={connecting ? 'Conectando con Google Drive...' : 'Sign in with Google'}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Barra de herramientas */}
            <div className="bg-white p-4 rounded-xl border border-[#C59B5F]/25 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6D5851]">
                  {breadcrumbs.map((crumb, idx) => (
                    <span key={crumb.id} className="inline-flex items-center gap-1.5">
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setBreadcrumbs((prev) => prev.slice(0, idx + 1));
                        }}
                        className={`px-2 py-1 rounded-md hover:bg-[#F6F0EE] cursor-pointer ${
                          idx === breadcrumbs.length - 1
                            ? 'font-semibold text-[#3D241C] bg-brand-wash'
                            : ''
                        }`}
                      >
                        {crumb.name}
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewFolderInput((v) => !v)}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#F6F0EE] text-xs font-medium text-[#3D241C] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4 text-[#845D24]" />
                    <span>Nueva carpeta</span>
                  </button>

                  <label className="btn-brand-rose px-3.5 py-2 min-h-[40px] rounded-lg border border-[#EC6BA9]/35 text-xs font-semibold text-[#3D241C] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>Subir a Drive</span>
                    <input
                      ref={uploadInputRef}
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          setPendingConfirm({ kind: 'upload-file', file });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {showNewFolderInput && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C59B5F]/15">
                  <input
                    value={newFolderInput}
                    onChange={(e) => setNewFolderInput(e.target.value)}
                    placeholder="Nombre de la nueva carpeta (ej. Pasteles de Matrimonio)"
                    className="flex-1 min-w-[220px] px-3.5 py-2 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
                  />
                  <button
                    type="button"
                    disabled={!newFolderInput.trim()}
                    onClick={() =>
                      setPendingConfirm({
                        kind: 'create-folder',
                        folderName: newFolderInput.trim(),
                      })
                    }
                    className="btn-brand-sky px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                  >
                    Crear carpeta
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C59B5F]/15">
                <div className="flex items-center gap-1 p-1 bg-[#F6F0EE] rounded-lg">
                  {(
                    [
                      { key: 'all', label: 'Todos' },
                      { key: 'images', label: 'Imágenes' },
                      { key: 'folders', label: 'Carpetas' },
                      { key: 'documents', label: 'Documentos' },
                    ] as Array<{ key: DriveFilterType; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        filter === tab.key
                          ? 'bg-white text-[#3D241C] shadow-xs'
                          : 'text-[#6D5851] hover:text-[#3D241C]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-[#6D5851] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar en Google Drive..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                </div>
              </div>
            </div>

            {/* Lista de archivos */}
            {loadingFiles ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl bg-white border border-[#C59B5F]/20 animate-pulse"
                  />
                ))}
              </div>
            ) : files.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-[#C59B5F]/25 text-center space-y-2">
                <HardDrive className="w-8 h-8 text-[#845D24] mx-auto" />
                <p className="font-serif text-2xl text-[#3D241C]">Carpeta vacía</p>
                <p className="text-sm text-[#6D5851]">
                  No hay archivos en «{currentFolderName}» que coincidan con tu búsqueda o filtro.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map((item) => {
                  const isFolder = item.mimeType === DRIVE_FOLDER_MIME;
                  const isImage = item.mimeType.startsWith('image/');
                  return (
                    <article
                      key={item.id}
                      className="bg-white rounded-xl border border-[#C59B5F]/25 overflow-hidden flex flex-col justify-between"
                    >
                      {isFolder ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setBreadcrumbs((prev) => [...prev, { id: item.id, name: item.name }]);
                          }}
                          className="p-4 text-left hover:bg-brand-wash/60 transition-colors flex items-start gap-3 cursor-pointer flex-1"
                        >
                          <Folder className="w-8 h-8 text-[#845D24] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-[#3D241C] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#6D5851] mt-0.5">Carpeta · Abrir</p>
                          </div>
                        </button>
                      ) : (
                        <div>
                          <div className="h-32 bg-[#F6F0EE] flex items-center justify-center overflow-hidden border-b border-[#C59B5F]/15">
                            {isImage && item.thumbnailLink ? (
                              <img
                                src={item.thumbnailLink}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : isImage ? (
                              <ImageIcon className="w-8 h-8 text-[#845D24]" />
                            ) : (
                              <FileText className="w-8 h-8 text-[#6D5851]" />
                            )}
                          </div>
                          <div className="p-3.5 space-y-1">
                            <p
                              className="font-medium text-sm text-[#3D241C] truncate"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                            <p className="text-xs text-[#6D5851] tabular-nums">
                              {formatBytes(item.size)}
                              {item.modifiedTime
                                ? ` · ${item.modifiedTime.slice(0, 10)}`
                                : ''}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="px-3.5 py-2.5 bg-[#FDFBFA] border-t border-[#C59B5F]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          {item.webViewLink && (
                            <a
                              href={item.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#3D241C] hover:underline font-medium"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Abrir
                            </a>
                          )}
                          {!isFolder && (
                            <button
                              type="button"
                              onClick={() => handleDownloadFile(item)}
                              className="inline-flex items-center gap-1 text-[#6D5851] hover:text-[#3D241C] cursor-pointer"
                            >
                              <DownloadCloud className="w-3.5 h-3.5" />
                              Descargar
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPendingConfirm({
                                kind: 'rename',
                                item,
                                nextName: item.name,
                              })
                            }
                            aria-label={`Renombrar ${item.name}`}
                            className="p-1.5 rounded hover:bg-[#F6F0EE] text-[#6D5851] hover:text-[#3D241C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingConfirm({ kind: 'trash', item })}
                            aria-label={`Mover ${item.name} a la papelera`}
                            className="p-1.5 rounded hover:bg-[#FCEAF2] text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de confirmación explícita para cualquier mutación en Drive */}
      <DriveConfirmModal
        open={pendingConfirm !== null}
        loading={actionLoading}
        destructive={pendingConfirm?.kind === 'trash' || pendingConfirm?.kind === 'delete'}
        title={
          pendingConfirm?.kind === 'create-folder'
            ? '¿Crear carpeta en Google Drive?'
            : pendingConfirm?.kind === 'upload-file'
              ? '¿Subir archivo a Google Drive?'
              : pendingConfirm?.kind === 'backup-data'
                ? '¿Guardar respaldo en Google Drive?'
                : pendingConfirm?.kind === 'rename'
                  ? '¿Renombrar elemento en Google Drive?'
                  : pendingConfirm?.kind === 'trash'
                    ? '¿Mover archivo a la papelera?'
                    : '¿Eliminar archivo permanentemente?'
        }
        description={
          pendingConfirm?.kind === 'create-folder'
            ? `Se creará la carpeta «${pendingConfirm.folderName}» dentro de «${currentFolderName}».`
            : pendingConfirm?.kind === 'upload-file'
              ? `Se subirá «${pendingConfirm.file.name}» a la carpeta «${currentFolderName}» de tu Google Drive.`
              : pendingConfirm?.kind === 'backup-data'
                ? `Se generará y guardará «${pendingConfirm.filename}» con tus productos, categorías, promociones y cotizaciones en «${currentFolderName}».`
                : pendingConfirm?.kind === 'rename'
                  ? `Actualiza el nombre de «${pendingConfirm.item.name}» en tu Google Drive:`
                  : pendingConfirm?.kind === 'trash'
                    ? `«${pendingConfirm.item.name}» se moverá a la papelera de Google Drive.`
                    : pendingConfirm?.kind === 'delete'
                      ? `«${pendingConfirm.item.name}» se eliminará definitivamente de Google Drive y no se podrá deshacer.`
                      : ''
        }
        confirmLabel={
          pendingConfirm?.kind === 'trash'
            ? 'Mover a papelera'
            : pendingConfirm?.kind === 'delete'
              ? 'Eliminar definitivamente'
              : 'Confirmar'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmedAction}
      >
        {pendingConfirm?.kind === 'rename' && (
          <input
            value={pendingConfirm.nextName}
            onChange={(e) =>
              setPendingConfirm({ ...pendingConfirm, nextName: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
          />
        )}
      </DriveConfirmModal>
    </AdminShell>
  );
}
