import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ImagePlus,
    MapPin,
    Pencil,
    Plus,
    RotateCcw,
    Trash2,
} from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import AdminEditSheet from "../../components/admin/AdminEditSheet";
import {
    createAdminLocation,
    deactivateAdminLocation,
    deactivateAdminLocationImage,
    getAdminLocations,
    updateAdminLocation,
    updateAdminLocationImage,
    uploadAdminLocationImage,
} from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiErrors";
import { adminQueryKeys } from "../../utils/queryKeys";

const locationFields = [
    { name: "name", label: "Nome do local" },
    { name: "province", label: "Província" },
    {
        name: "latitude",
        label: "Latitude",
        type: "number",
        step: "any",
        min: -90,
        max: 90,
    },
    {
        name: "longitude",
        label: "Longitude",
        type: "number",
        step: "any",
        min: -180,
        max: 180,
    },
];

function AdminLocationsPage() {
    const queryClient = useQueryClient();
    const { access } = useOutletContext();
    const [name, setName] = useState("");
    const [province, setProvince] = useState("");
    const [latitude, setLatitude] = useState("");
    const [longitude, setLongitude] = useState("");
    const [imageFiles, setImageFiles] = useState([]);
    const [editingLocation, setEditingLocation] = useState(null);
    const [isCreating, setIsCreating] = useState(false);

    const can = (permission) =>
        access.is_superuser || access.permissions.includes(permission);
    const canCreate = can("game.add_geolocation");
    const canEdit = can("game.change_geolocation");
    const canDelete = can("game.delete_geolocation");
    const canViewImages = can("game.view_locationimage");
    const canUploadImages = can("game.add_locationimage");
    const canEditImages = can("game.change_locationimage");
    const canDeleteImages = can("game.delete_locationimage");

    const locationsQuery = useQuery({
        queryKey: adminQueryKeys.locations(),
        queryFn: ({ signal }) => getAdminLocations(signal),
    });

    async function refreshLocations() {
        await queryClient.invalidateQueries({
            queryKey: adminQueryKeys.locations(),
        });
    }

    const updateLocationMutation = useMutation({
        mutationFn: ({ id, values }) => updateAdminLocation(id, values),
        onSuccess: async () => {
            setEditingLocation(null);
            toast.success("Localidade actualizada.");
            await refreshLocations();
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível actualizar a localidade."),
            );
        },
    });

    const deactivateLocationMutation = useMutation({
        mutationFn: deactivateAdminLocation,
        onSuccess: async () => {
            toast.success("Localidade desactivada.");
            await refreshLocations();
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível desactivar a localidade."),
            );
        },
    });

    const updateImageMutation = useMutation({
        mutationFn: ({ locationId, imageId, values }) =>
            updateAdminLocationImage(locationId, imageId, values),
        onSuccess: async () => {
            toast.success("Imagem actualizada.");
            await refreshLocations();
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível actualizar a imagem."),
            );
        },
    });

    const deactivateImageMutation = useMutation({
        mutationFn: ({ locationId, imageId }) =>
            deactivateAdminLocationImage(locationId, imageId),
        onSuccess: async () => {
            toast.success("Imagem desactivada.");
            await refreshLocations();
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível desactivar a imagem."),
            );
        },
    });

    const locations = locationsQuery.data ?? [];
    const showImageColumn = canViewImages || canUploadImages;

    async function uploadFiles(location, files) {
        const results = await Promise.allSettled(
            files.map((file) => uploadAdminLocationImage(location.id, file)),
        );
        await refreshLocations();
        const failedCount = results.filter(
            (result) => result.status === "rejected",
        ).length;
        if (failedCount) {
            toast.error(
                `${failedCount} de ${files.length} imagem(ns) não foi(ram) carregada(s).`,
            );
        } else {
            toast.success(
                files.length === 1
                    ? "Imagem adicionada."
                    : `${files.length} imagens adicionadas.`,
            );
        }
    }

    async function handleCreateLocation(event) {
        event.preventDefault();
        const form = event.currentTarget;
        setIsCreating(true);
        try {
            const location = await createAdminLocation({
                name: name.trim(),
                province: province.trim(),
                latitude: Number(latitude),
                longitude: Number(longitude),
            });
            await refreshLocations();
            if (imageFiles.length) {
                await uploadFiles(location, imageFiles);
            } else {
                toast.success("Localidade adicionada.");
            }
            setName("");
            setProvince("");
            setLatitude("");
            setLongitude("");
            setImageFiles([]);
            form.reset();
        } catch (error) {
            toast.error(
                getApiErrorMessage(error, "Não foi possível adicionar a localidade."),
            );
        } finally {
            setIsCreating(false);
        }
    }

    function handleUploadInput(location, event) {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = "";
        if (files.length) uploadFiles(location, files);
    }

    function handleReplaceImage(location, image, event) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) {
            updateImageMutation.mutate({
                locationId: location.id,
                imageId: image.id,
                values: { image: file },
            });
        }
    }

    function handleSaveLocation(values) {
        return updateLocationMutation.mutateAsync({
            id: editingLocation.id,
            values: {
                name: values.name.trim(),
                province: values.province.trim(),
                latitude: Number(values.latitude),
                longitude: Number(values.longitude),
            },
        }).catch(() => {});
    }

    function handleDeactivateLocation(location) {
        if (
            window.confirm(
                `Desactivar ${location.name}? A localidade não será apagada.`,
            )
        ) {
            deactivateLocationMutation.mutate(location.id);
        }
    }

    if (locationsQuery.isPending) {
        return <p className="admin-feedback">A carregar localidades…</p>;
    }

    if (locationsQuery.isError) {
        return (
            <section className="admin-feedback" role="alert">
                <p>{getApiErrorMessage(locationsQuery.error, "Não foi possível carregar as localidades.")}</p>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => locationsQuery.refetch()}
                >
                    Tentar novamente
                </button>
            </section>
        );
    }

    return (
        <div className="admin-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">CONTEÚDO DO JOGO</p>
                    <h2>Localidades</h2>
                    <p>Gere localidades e imagens usadas nas rondas.</p>
                </div>
                <span className="admin-count">{locations.length} localidades</span>
            </section>

            {canCreate && (
                <section className="admin-card admin-location-form">
                    <div className="admin-card__heading">
                        <div className="admin-card__icon">
                            <MapPin size={18} aria-hidden="true" />
                        </div>
                        <div>
                            <h3>Adicionar localidade</h3>
                            <p>
                                As coordenadas e imagens serão guardadas no servidor.
                            </p>
                        </div>
                    </div>
                    <form onSubmit={handleCreateLocation}>
                        <label className="admin-field">
                            <span>Nome do local</span>
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Ex.: Miradouro da Lua"
                                required
                            />
                        </label>
                        <label className="admin-field">
                            <span>Província</span>
                            <input
                                value={province}
                                onChange={(event) => setProvince(event.target.value)}
                                placeholder="Ex.: Luanda"
                                required
                            />
                        </label>
                        <label className="admin-field">
                            <span>Latitude</span>
                            <input
                                type="number"
                                min="-90"
                                max="90"
                                step="any"
                                value={latitude}
                                onChange={(event) => setLatitude(event.target.value)}
                                placeholder="-8.8383"
                                required
                            />
                        </label>
                        <label className="admin-field">
                            <span>Longitude</span>
                            <input
                                type="number"
                                min="-180"
                                max="180"
                                step="any"
                                value={longitude}
                                onChange={(event) => setLongitude(event.target.value)}
                                placeholder="13.2344"
                                required
                            />
                        </label>
                        {canUploadImages && (
                            <label className="admin-field">
                                <span>Imagens (opcional)</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(event) =>
                                        setImageFiles(
                                            Array.from(event.currentTarget.files ?? []),
                                        )
                                    }
                                />
                            </label>
                        )}
                        <button
                            className="admin-button admin-button--primary"
                            type="submit"
                            disabled={isCreating}
                        >
                            <Plus size={17} aria-hidden="true" />
                            {isCreating ? "A guardar…" : "Adicionar"}
                        </button>
                    </form>
                </section>
            )}

            <section className="admin-card admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Localidade</th>
                            <th>Província</th>
                            <th>Latitude</th>
                            <th>Longitude</th>
                            <th>Estado</th>
                            {showImageColumn && <th>Imagens</th>}
                            <th aria-label="Acções" />
                        </tr>
                    </thead>
                    <tbody>
                        {locations.map((location) => (
                            <tr key={location.id}>
                                <td className="admin-table__primary">
                                    {location.name}
                                </td>
                                <td>{location.province}</td>
                                <td>{Number(location.latitude).toFixed(6)}</td>
                                <td>{Number(location.longitude).toFixed(6)}</td>
                                <td>
                                    <span
                                        className={`admin-status${location.is_active ? " is-active" : " is-muted"}`}
                                    >
                                        {location.is_active ? "Activa" : "Inactiva"}
                                    </span>
                                </td>
                                {showImageColumn && (
                                    <td>
                                        <div className="admin-location-images">
                                            {canViewImages &&
                                                location.images.map((image) => (
                                                <div
                                                    className={`admin-location-thumb${image.is_active ? "" : " is-muted"}`}
                                                    key={image.id}
                                                >
                                                    <img src={image.image} alt="" />
                                                    {canEditImages && (
                                                        <label
                                                            className="admin-image-replace"
                                                            title="Substituir imagem"
                                                        >
                                                            <ImagePlus
                                                                size={14}
                                                                aria-hidden="true"
                                                            />
                                                            <input
                                                                className="admin-file-input"
                                                                type="file"
                                                                accept="image/*"
                                                                aria-label={`Substituir imagem ${image.id}`}
                                                                onChange={(event) =>
                                                                    handleReplaceImage(
                                                                        location,
                                                                        image,
                                                                        event,
                                                                    )
                                                                }
                                                            />
                                                        </label>
                                                    )}
                                                    {!image.is_active && canEditImages && (
                                                        <button
                                                            className="admin-image-restore"
                                                            type="button"
                                                            aria-label={`Reactivar imagem ${image.id}`}
                                                            onClick={() =>
                                                                updateImageMutation.mutate({
                                                                    locationId: location.id,
                                                                    imageId: image.id,
                                                                    values: { is_active: true },
                                                                })
                                                            }
                                                        >
                                                            <RotateCcw
                                                                size={13}
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    )}
                                                    {image.is_active && canDeleteImages && (
                                                        <button
                                                            className="admin-image-remove"
                                                            type="button"
                                                            aria-label={`Desactivar imagem ${image.id}`}
                                                            onClick={() =>
                                                                deactivateImageMutation.mutate({
                                                                    locationId: location.id,
                                                                    imageId: image.id,
                                                                })
                                                            }
                                                        >
                                                            <Trash2
                                                                size={13}
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                            {canViewImages &&
                                                !location.images.length && (
                                                <span className="admin-muted-text">
                                                    Sem imagens
                                                </span>
                                            )}
                                            {canUploadImages && (
                                                <label
                                                    className="admin-image-add"
                                                    title="Adicionar imagens"
                                                >
                                                    <Plus size={16} aria-hidden="true" />
                                                    <input
                                                        className="admin-file-input"
                                                        type="file"
                                                        accept="image/*"
                                                        multiple
                                                        aria-label={`Adicionar imagens a ${location.name}`}
                                                        onChange={(event) =>
                                                            handleUploadInput(
                                                                location,
                                                                event,
                                                            )
                                                        }
                                                    />
                                                </label>
                                            )}
                                        </div>
                                    </td>
                                )}
                                <td>
                                    <div className="admin-table__actions">
                                        {canEdit && (
                                            <button
                                                className="admin-icon-button"
                                                type="button"
                                                aria-label={`Editar ${location.name}`}
                                                title="Editar"
                                                onClick={() =>
                                                    setEditingLocation(location)
                                                }
                                            >
                                                <Pencil size={16} aria-hidden="true" />
                                            </button>
                                        )}
                                        {location.is_active && canDelete && (
                                            <button
                                                className="admin-icon-button admin-icon-button--danger"
                                                type="button"
                                                aria-label={`Desactivar ${location.name}`}
                                                title="Desactivar"
                                                onClick={() =>
                                                    handleDeactivateLocation(location)
                                                }
                                            >
                                                <Trash2 size={16} aria-hidden="true" />
                                            </button>
                                        )}
                                        {!location.is_active && canEdit && (
                                            <button
                                                className="admin-icon-button"
                                                type="button"
                                                aria-label={`Reactivar ${location.name}`}
                                                title="Reactivar"
                                                onClick={() =>
                                                    updateLocationMutation.mutate({
                                                        id: location.id,
                                                        values: { is_active: true },
                                                    })
                                                }
                                            >
                                                <RotateCcw
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {locations.length === 0 && (
                            <tr>
                                <td
                                    colSpan={showImageColumn ? 7 : 6}
                                    className="admin-table__empty"
                                >
                                    Ainda não existem localidades.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>

            {editingLocation && (
                <AdminEditSheet
                    key={editingLocation.id}
                    title="Editar localidade"
                    description="Actualiza o nome, a província e as coordenadas."
                    initialValues={{
                        name: editingLocation.name,
                        province: editingLocation.province,
                        latitude: editingLocation.latitude,
                        longitude: editingLocation.longitude,
                    }}
                    fields={locationFields}
                    onClose={() => setEditingLocation(null)}
                    onSave={handleSaveLocation}
                />
            )}
        </div>
    );
}

export default AdminLocationsPage;
