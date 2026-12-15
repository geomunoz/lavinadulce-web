import { useCallback, useEffect, useState } from 'react';
import { Folder, HardDrive, Image as ImageIcon, RefreshCw, Search, X } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import {
  DRIVE_FOLDER_MIME,
  DriveAuthError,
  fetchDriveFileBlob,
  listDriveFiles,
  type DriveFileItem,
} from '../../lib/google-drive';
import { uploadAdminImage, type ImageOptimizeOptions } from '../../lib/image-upload';
import { GoogleSignInButton } from './GoogleSignInButton';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function DriveImagePickerButton({
  folder,
  onImported,
  disabled = false,
  optimizeOptions,
  label = 'Elegir desde Google Drive',
}: {
  folder: 'products' | 'categories' | 'promotions' | 'brand';
  onImported: (uploadedUrl: string) => void | Promise<void>;
  disabled?: boolean;
  optimizeOptions?: ImageOptimizeOptions;
  label?: string;
}) {
  const { adminFetch, driveAccessToken, connectGoogleDrive, clearDriveToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([
    { id: 'root', name: 'Mi unidad' },
  ]);
  const [items, setItems] = useState<DriveFileItem[]>([]);

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id ?? 'root';

  const loadFiles = useCallback(
    async (token: string) => {
      setLoadingFiles(true);
      setError(null);
      try {
        const files = await listDriveFiles(token, {
          folderId: currentFolderId,
          search,
          filter: 'images',
          pageSize: 40,
        });
        setItems(files);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearDriveToken();
          setItems([]);
          setError(err.message);
        } else {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar archivos de Drive.');
        }
      } finally {
        setLoadingFiles(false);
      }
    },
    [currentFolderId, search, clearDriveToken]
  );

  useEffect(() => {
    if (open && driveAccessToken) {
      void loadFiles(driveAccessToken);
    }
  }, [open, driveAccessToken, loadFiles]);

  async function handleConnect() {
    setConnecting(true);
    setError(null);
    try {
      const token = await connectGoogleDrive();
      if (token) {
        await loadFiles(token);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo autorizar el acceso a Google Drive.'
      );
    } finally {
      setConnecting(false);
    }
  }

  async function handleSelectImage(item: DriveFileItem) {
    if (!driveAccessToken) return;
    setImportingId(item.id);
    setError(null);
    try {
      const blob = await fetchDriveFileBlob(driveAccessToken, item.id);
      const mime = ALLOWED_IMAGE_MIME.has(blob.type)
        ? blob.type
        : ALLOWED_IMAGE_MIME.has(item.mimeType)
          ? item.mimeType
          : 'image/jpeg';
      const file = new File([blob], item.name || 'drive-image.jpg', { type: mime });
      const uploadedUrl = await uploadAdminImage(adminFetch, file, folder, optimizeOptions);
      await onImported(uploadedUrl);
      setOpen(false);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setError(err.message);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo importar la fotografía desde Google Drive.'
        );
      }
    } finally {
      setImportingId(null);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#F6F0EE] text-xs font-medium text-[#3D241C] transition-colors cursor-pointer disabled:opacity-50"
      >
        <HardDrive className="w-3.5 h-3.5 text-[#1DB5ED] shrink-0" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Seleccionar imagen desde Google Drive"
          className="fixed inset-0 z-50 bg-[#3D241C]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-[#FDFBFA] rounded-2xl border border-[#C59B5F]/35 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b border-[#C59B5F]/20 bg-brand-wash flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <HardDrive className="w-5 h-5 text-[#1DB5ED]" />
                <div>
                  <h3 className="font-serif text-2xl text-[#3D241C] leading-none">
                    Importar desde Google Drive
                  </h3>
                  <p className="text-xs text-[#6D5851] mt-1">
                    La imagen seleccionada se optimizará y guardará en el servidor de tu tienda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={importingId !== null}
                className="p-2 rounded-lg text-[#6D5851] hover:bg-white/80 cursor-pointer"
                aria-label="Cerrar selector de Drive"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {error && (
                <div className="p-3.5 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-xs text-[#3D241C]">
                  {error}
                </div>
              )}

              {!driveAccessToken ? (
                <div className="py-8 px-4 text-center space-y-4 bg-white rounded-xl border border-[#C59B5F]/25">
                  <HardDrive className="w-8 h-8 text-[#1DB5ED] mx-auto" />
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <p className="font-serif text-2xl text-[#3D241C]">
                      Conecta tu Google Drive
                    </p>
                    <p className="text-xs text-[#6D5851] leading-relaxed">
                      Autoriza el acceso de lectura a Google Drive para navegar tus carpetas e
                      importar fotografías de pasteles directamente a LA VIÑA DULCE.
                    </p>
                  </div>
                  <GoogleSignInButton
                    onClick={handleConnect}
                    disabled={connecting}
                    label={connecting ? 'Conectando...' : 'Sign in with Google'}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                            className={`hover:text-[#3D241C] cursor-pointer ${
                              idx === breadcrumbs.length - 1 ? 'font-semibold text-[#3D241C]' : ''
                            }`}
                          >
                            {crumb.name}
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#6D5851] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Buscar foto o carpeta..."
                          className="pl-8 pr-3 py-1.5 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => loadFiles(driveAccessToken)}
                        disabled={loadingFiles}
                        aria-label="Actualizar lista de Drive"
                        className="p-2 rounded-lg border border-[#C59B5F]/30 bg-white hover:bg-[#F6F0EE] cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#3D241C] ${loadingFiles ? 'animate-spin' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {loadingFiles ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-28 rounded-xl bg-[#F6F0EE] border border-[#C59B5F]/15 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : items.length === 0 ? (
                    <div className="py-10 text-center bg-white rounded-xl border border-[#C59B5F]/20 text-xs text-[#6D5851]">
                      No se encontraron carpetas ni fotografías compatibles (JPG, PNG, WebP) en esta
                      ubicación.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {items.map((item) => {
                        const isFolder = item.mimeType === DRIVE_FOLDER_MIME;
                        const isImporting = importingId === item.id;
                        return isFolder ? (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearch('');
                              setBreadcrumbs((prev) => [
                                ...prev,
                                { id: item.id, name: item.name },
                              ]);
                            }}
                            className="p-3 rounded-xl bg-white border border-[#C59B5F]/25 hover:border-[#1DB5ED] text-left flex items-center gap-2.5 cursor-pointer"
                          >
                            <Folder className="w-5 h-5 text-[#845D24] shrink-0" />
                            <span className="text-xs font-medium text-[#3D241C] truncate">
                              {item.name}
                            </span>
                          </button>
                        ) : (
                          <button
                            key={item.id}
                            type="button"
                            disabled={importingId !== null}
                            onClick={() => handleSelectImage(item)}
                            className="group rounded-xl bg-white border border-[#C59B5F]/25 hover:border-[#1DB5ED] overflow-hidden text-left flex flex-col cursor-pointer disabled:opacity-60"
                          >
                            <div className="h-24 w-full bg-[#F6F0EE] flex items-center justify-center overflow-hidden">
                              {item.thumbnailLink ? (
                                <img
                                  src={item.thumbnailLink}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <ImageIcon className="w-6 h-6 text-[#6D5851]" />
                              )}
                            </div>
                            <div className="p-2.5">
                              <p className="text-xs font-medium text-[#3D241C] truncate">
                                {isImporting ? 'Importando...' : item.name}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
